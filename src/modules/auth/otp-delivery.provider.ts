import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VerificationChannel } from './models/student-contact-verification.model';

export interface OtpDeliveryPayload {
  channel: VerificationChannel;
  destination: string;
  otp: string;
  userPublicId: string;
}

export interface OtpDeliveryResult {
  delivered: boolean;
  provider: string;
}

export interface OtpDeliveryProvider {
  sendOtp(payload: OtpDeliveryPayload): Promise<OtpDeliveryResult>;
}

@Injectable()
export class DefaultOtpDeliveryProvider implements OtpDeliveryProvider {
  private readonly logger = new Logger(DefaultOtpDeliveryProvider.name);

  constructor(private readonly configService: ConfigService) {}

  async sendOtp(payload: OtpDeliveryPayload): Promise<OtpDeliveryResult> {
    const nodeEnv = this.configService.get<string>('nodeEnv', 'development');
    const devLogOtp =
      nodeEnv !== 'production' && process.env.DEV_LOG_OTP === 'true';

    if (devLogOtp) {
      this.logger.warn(
        `[DEV-ONLY OTP ADAPTER] Channel=${payload.channel} User=${payload.userPublicId} OTP = ${payload.otp}`,
      );
      return { delivered: true, provider: 'dev-log-adapter' };
    }

    // External SMS/Email provider integration hook (configure SMTP/SMS gateway in production)
    this.logger.log(
      `OTP queued for channel=${payload.channel} user=${payload.userPublicId} (external provider not configured).`,
    );
    return { delivered: false, provider: 'unconfigured-adapter' };
  }
}
