import { ServiceUnavailableException } from '@nestjs/common';
import { AdmissionStatusService } from './admission-status.service';
import { SbiEpayGatewayService } from './sbi-epay-gateway.service';
import {
  AdmissionPaymentStatus,
  AllotmentResponseStatus,
  CollegeReportingStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
  SbiTransactionInternalStatus,
} from './models/admission-confirmation.enums';

describe('Level 9 — AdmissionStatusService & SbiEpayGatewayService', () => {
  const statusService = new AdmissionStatusService();
  const sbiService = new SbiEpayGatewayService();

  it('derives overall admission status independently from the 5 workflow dimensions', () => {
    expect(
      statusService.deriveOverallStatus({
        responseStatus: AllotmentResponseStatus.ACCEPTED,
        paymentStatus: AdmissionPaymentStatus.SUCCESS,
        reportingStatus: CollegeReportingStatus.NOT_REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.NOT_STARTED,
        joiningStatus: JoiningStatus.NOT_JOINED,
      }),
    ).toBe('AWAITING_COLLEGE_REPORTING');

    expect(
      statusService.deriveOverallStatus({
        responseStatus: AllotmentResponseStatus.ACCEPTED,
        paymentStatus: AdmissionPaymentStatus.SUCCESS,
        reportingStatus: CollegeReportingStatus.REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.DEFECT_ISSUED,
        joiningStatus: JoiningStatus.NOT_JOINED,
      }),
    ).toBe('DEFECT_MEMO_ISSUED');

    expect(
      statusService.deriveOverallStatus({
        responseStatus: AllotmentResponseStatus.ACCEPTED,
        paymentStatus: AdmissionPaymentStatus.SUCCESS,
        reportingStatus: CollegeReportingStatus.REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.VERIFIED,
        joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
      }),
    ).toBe('ADMISSION_CONFIRMED');
  });

  it('blocks permanent joining when payment is unverified or blocking defect memos remain open', () => {
    const errors = statusService.validatePermanentJoiningEligibility(
      {
        responseStatus: AllotmentResponseStatus.ACCEPTED,
        paymentStatus: AdmissionPaymentStatus.PENDING,
        reportingStatus: CollegeReportingStatus.REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.VERIFIED,
        joiningStatus: JoiningStatus.NOT_JOINED,
      },
      1,
    );
    expect(errors.length).toBe(2);
    expect(errors[0]).toContain('not verified');
    expect(errors[1]).toContain('blocking defect memo');
  });

  it('verifies valid SBI e-Pay HMAC callback and rejects tampered amount or signature', () => {
    const cfg = sbiService.getConfig();
    const validSig = sbiService.computeSignature({
      merchantId: cfg.merchantId,
      merchantOrderNo: 'KUSBI-1-1000',
      sbiTransactionRef: 'SBIREF999',
      amountInr: '1500.00',
      currency: 'INR',
      gatewayStatus: 'SUCCESS',
    });

    const ok = sbiService.verifyCallback(
      {
        merchantId: cfg.merchantId,
        merchantOrderNo: 'KUSBI-1-1000',
        sbiTransactionRef: 'SBIREF999',
        amountInr: '1500.00',
        currency: 'INR',
        gatewayStatus: 'SUCCESS',
        signature: validSig,
      },
      'KUSBI-1-1000',
      '1500.00',
      'INR',
    );
    expect(ok.valid).toBe(true);
    expect(sbiService.mapGatewayStatus('SUCCESS')).toBe(SbiTransactionInternalStatus.SUCCESS);

    // Tampered amount rejected
    const badAmount = sbiService.verifyCallback(
      {
        merchantId: cfg.merchantId,
        merchantOrderNo: 'KUSBI-1-1000',
        sbiTransactionRef: 'SBIREF999',
        amountInr: '100.00',
        currency: 'INR',
        gatewayStatus: 'SUCCESS',
        signature: validSig,
      },
      'KUSBI-1-1000',
      '1500.00',
      'INR',
    );
    expect(badAmount.valid).toBe(false);
    expect(badAmount.reason).toBe('AMOUNT_MISMATCH');

    // Tampered signature rejected
    const badSig = sbiService.verifyCallback(
      {
        merchantId: cfg.merchantId,
        merchantOrderNo: 'KUSBI-1-1000',
        sbiTransactionRef: 'SBIREF999',
        amountInr: '1500.00',
        currency: 'INR',
        gatewayStatus: 'SUCCESS',
        signature: 'deadbeef',
      },
      'KUSBI-1-1000',
      '1500.00',
      'INR',
    );
    expect(badSig.valid).toBe(false);
    expect(badSig.reason).toBe('INVALID_CALLBACK_SIGNATURE');
  });

  it('blocks PRODUCTION SBI e-Pay initiation when official spec is not confirmed', () => {
    const prevMode = process.env.SBI_EPAY_MODE;
    const prevConfirmed = process.env.SBI_EPAY_OFFICIAL_SPEC_CONFIRMED;
    process.env.SBI_EPAY_MODE = 'PRODUCTION';
    process.env.SBI_EPAY_OFFICIAL_SPEC_CONFIRMED = 'false';

    expect(() => sbiService.assertGatewayReadyForInitiation()).toThrow(
      ServiceUnavailableException,
    );

    if (prevMode === undefined) delete process.env.SBI_EPAY_MODE;
    else process.env.SBI_EPAY_MODE = prevMode;
    if (prevConfirmed === undefined) delete process.env.SBI_EPAY_OFFICIAL_SPEC_CONFIRMED;
    else process.env.SBI_EPAY_OFFICIAL_SPEC_CONFIRMED = prevConfirmed;
  });
});
