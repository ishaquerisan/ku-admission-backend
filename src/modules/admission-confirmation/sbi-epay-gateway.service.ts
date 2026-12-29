import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import * as crypto from 'crypto';
import { SbiTransactionInternalStatus } from './models/admission-confirmation.enums';

export interface SbiGatewayConfig {
  mode: 'SANDBOX' | 'PRODUCTION';
  merchantId: string;
  signingSecret: string;
  initiateUrl: string;
  statusEnquiryUrl: string;
  callbackUrl: string;
  officialSpecConfirmed: boolean;
}

export interface SbiCallbackPayload {
  merchantId: string;
  merchantOrderNo: string;
  sbiTransactionRef: string;
  amountInr: string;
  currency: string;
  gatewayStatus: string;
  signature: string;
}

/**
 * SBI e-Pay Gateway Adapter Boundary.
 * - Never invents production SBI endpoints, encryption formats, or status codes.
 * - Blocks PRODUCTION initiation unless official university SBI e-Pay configuration
 *   is explicitly confirmed via environment (`SBI_EPAY_OFFICIAL_SPEC_CONFIRMED=true`).
 * - Provides deterministic HMAC-SHA256 signing & verification for SANDBOX testing
 *   and server-side callback validation.
 */
@Injectable()
export class SbiEpayGatewayService {
  getConfig(): SbiGatewayConfig {
    const mode =
      (process.env.SBI_EPAY_MODE || 'SANDBOX').toUpperCase() === 'PRODUCTION'
        ? 'PRODUCTION'
        : 'SANDBOX';
    return {
      mode,
      merchantId: process.env.SBI_EPAY_MERCHANT_ID || 'KU_SBI_SANDBOX_MERCHANT',
      signingSecret:
        process.env.SBI_EPAY_ENCRYPTION_KEY || 'sandbox-only-hmac-key-replace-with-official-sbi-key',
      initiateUrl:
        process.env.SBI_EPAY_INITIATE_URL || '/api/v1/payments/sbi-epay/sandbox-checkout',
      statusEnquiryUrl: process.env.SBI_EPAY_STATUS_URL || '',
      callbackUrl: process.env.SBI_EPAY_CALLBACK_URL || '/api/v1/payments/sbi-epay/callback',
      officialSpecConfirmed: process.env.SBI_EPAY_OFFICIAL_SPEC_CONFIRMED === 'true',
    };
  }

  assertGatewayReadyForInitiation(): SbiGatewayConfig {
    const cfg = this.getConfig();
    if (cfg.mode === 'PRODUCTION') {
      if (
        !cfg.officialSpecConfirmed ||
        !process.env.SBI_EPAY_MERCHANT_ID ||
        !process.env.SBI_EPAY_ENCRYPTION_KEY ||
        !process.env.SBI_EPAY_INITIATE_URL
      ) {
        throw new ServiceUnavailableException({
          code: 'SBI_EPAY_PRODUCTION_NOT_CONFIGURED',
          message:
            'SBI e-Pay production activation is blocked until official university merchant credentials, endpoints, and specification confirmation are configured.',
        });
      }
    }
    return cfg;
  }

  computeSignature(fields: {
    merchantId: string;
    merchantOrderNo: string;
    sbiTransactionRef: string;
    amountInr: string;
    currency: string;
    gatewayStatus: string;
  }): string {
    const cfg = this.getConfig();
    const canonical = [
      fields.merchantId,
      fields.merchantOrderNo,
      fields.sbiTransactionRef,
      Number(fields.amountInr).toFixed(2),
      fields.currency.toUpperCase(),
      fields.gatewayStatus.toUpperCase(),
    ].join('|');
    return crypto.createHmac('sha256', cfg.signingSecret).update(canonical).digest('hex');
  }

  verifyCallback(
    payload: SbiCallbackPayload,
    expectedOrderNo: string,
    expectedAmountInr: string,
    expectedCurrency: string,
  ): { valid: boolean; reason: string | null } {
    const cfg = this.getConfig();

    if (payload.merchantId !== cfg.merchantId) {
      return { valid: false, reason: 'MERCHANT_ID_MISMATCH' };
    }
    if (payload.merchantOrderNo !== expectedOrderNo) {
      return { valid: false, reason: 'ORDER_REFERENCE_MISMATCH' };
    }
    if (Number(payload.amountInr).toFixed(2) !== Number(expectedAmountInr).toFixed(2)) {
      return { valid: false, reason: 'AMOUNT_MISMATCH' };
    }
    if (payload.currency.toUpperCase() !== expectedCurrency.toUpperCase()) {
      return { valid: false, reason: 'CURRENCY_MISMATCH' };
    }

    const expectedSig = this.computeSignature({
      merchantId: payload.merchantId,
      merchantOrderNo: payload.merchantOrderNo,
      sbiTransactionRef: payload.sbiTransactionRef,
      amountInr: payload.amountInr,
      currency: payload.currency,
      gatewayStatus: payload.gatewayStatus,
    });

    const sigA = Buffer.from(payload.signature || '', 'utf8');
    const sigB = Buffer.from(expectedSig, 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      return { valid: false, reason: 'INVALID_CALLBACK_SIGNATURE' };
    }

    return { valid: true, reason: null };
  }

  mapGatewayStatus(rawStatus: string): SbiTransactionInternalStatus {
    const normalized = (rawStatus || '').trim().toUpperCase();
    if (normalized === 'SUCCESS' || normalized === 'PAID' || normalized === 'S') {
      return SbiTransactionInternalStatus.SUCCESS;
    }
    if (normalized === 'FAIL' || normalized === 'FAILED' || normalized === 'F') {
      return SbiTransactionInternalStatus.FAILED;
    }
    if (normalized === 'CANCELLED' || normalized === 'ABORTED') {
      return SbiTransactionInternalStatus.CANCELLED;
    }
    if (normalized === 'PENDING' || normalized === 'IN_PROGRESS' || normalized === 'P') {
      return SbiTransactionInternalStatus.PENDING;
    }
    if (normalized === 'EXPIRED') {
      return SbiTransactionInternalStatus.EXPIRED;
    }
    return SbiTransactionInternalStatus.UNKNOWN;
  }

  buildInitiationRequest(params: {
    merchantOrderNo: string;
    amountInr: string;
    currency: string;
  }) {
    const cfg = this.assertGatewayReadyForInitiation();
    const formattedAmount = Number(params.amountInr).toFixed(2);
    if (Number(formattedAmount) <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero.');
    }
    const requestToken = this.computeSignature({
      merchantId: cfg.merchantId,
      merchantOrderNo: params.merchantOrderNo,
      sbiTransactionRef: 'INIT',
      amountInr: formattedAmount,
      currency: params.currency,
      gatewayStatus: 'INITIATED',
    });

    return {
      gatewayMode: cfg.mode,
      merchantId: cfg.merchantId,
      merchantOrderNo: params.merchantOrderNo,
      amountInr: formattedAmount,
      currency: params.currency,
      initiateUrl: cfg.initiateUrl,
      callbackUrl: cfg.callbackUrl,
      requestToken,
    };
  }
}
