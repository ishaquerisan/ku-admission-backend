import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { User, UserStatus } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { UserRole } from '../users/models/user-role.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import {
  StudentContactVerification,
  VerificationChannel,
} from './models/student-contact-verification.model';
import { StudentNotification } from '../applications/models/student-notification.model';
import {
  ApplicationWindowConfig,
  ApplicationWindowStatus,
} from '../applications/models/application-window-config.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import {
  ResendVerificationDto,
  StudentRegisterDto,
  VerifyContactDto,
} from './dto/student-registration.dto';
import { DefaultOtpDeliveryProvider } from './otp-delivery.provider';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { RequestMeta, sha256Hash } from '../../common/utils/security.util';

const OTP_EXPIRES_MINUTES = 15;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_RESENDS = 5;

@Injectable()
export class StudentRegistrationService {
  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(Role) private readonly roleModel: typeof Role,
    @InjectModel(UserRole) private readonly userRoleModel: typeof UserRole,
    @InjectModel(StudentProfile)
    private readonly studentProfileModel: typeof StudentProfile,
    @InjectModel(StudentContactVerification)
    private readonly verificationModel: typeof StudentContactVerification,
    @InjectModel(StudentNotification)
    private readonly notificationModel: typeof StudentNotification,
    @InjectModel(ApplicationWindowConfig)
    private readonly windowModel: typeof ApplicationWindowConfig,
    private readonly sequelize: Sequelize,
    private readonly otpProvider: DefaultOtpDeliveryProvider,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getRegistrationWindowStatus(windowPublicId: string) {
    const cleanId = windowPublicId?.trim();
    if (!cleanId) {
      return {
        valid: false,
        reasonCode: 'WINDOW_NOT_FOUND',
        message: 'This student registration link is invalid.',
        window: null,
      };
    }

    const window = await this.windowModel.findOne({
      where: { publicId: cleanId },
      include: [AcademicYear],
    });

    if (!window) {
      return {
        valid: false,
        reasonCode: 'WINDOW_NOT_FOUND',
        message: 'This student registration link is invalid or no longer exists.',
        window: null,
      };
    }

    const now = Date.now();
    const opensAtMs = window.opensAt.getTime();
    const closesAtMs = window.closesAt.getTime();

    const summary = {
      publicId: window.publicId,
      applicationRouteCode: window.applicationRouteCode,
      routeName: window.routeName,
      opensAt: window.opensAt,
      closesAt: window.closesAt,
      status: window.status,
      allowNewApplications: window.allowNewApplications,
      academicYear: window.academicYear
        ? {
            publicId: window.academicYear.publicId,
            code: window.academicYear.code,
            name: window.academicYear.name,
          }
        : null,
    };

    if (
      window.status === ApplicationWindowStatus.CLOSED ||
      window.status === ApplicationWindowStatus.CANCELLED
    ) {
      return {
        valid: false,
        reasonCode: 'WINDOW_CLOSED',
        message: 'This admission registration window has been closed.',
        window: summary,
      };
    }

    if (window.status === ApplicationWindowStatus.DRAFT) {
      return {
        valid: false,
        reasonCode: 'WINDOW_NOT_PUBLISHED',
        message: 'This admission registration window is not published yet.',
        window: summary,
      };
    }

    if (!window.allowNewApplications) {
      return {
        valid: false,
        reasonCode: 'REGISTRATION_DISABLED',
        message: 'New student registrations are currently disabled for this window.',
        window: summary,
      };
    }

    if (now > closesAtMs) {
      return {
        valid: false,
        reasonCode: 'WINDOW_EXPIRED',
        message:
          'This student registration link has expired because the admission window closing time has passed.',
        window: summary,
      };
    }

    if (
      window.status === ApplicationWindowStatus.SCHEDULED ||
      now < opensAtMs
    ) {
      return {
        valid: false,
        reasonCode: 'WINDOW_NOT_OPEN_YET',
        message:
          'This student registration link is not active yet. Please return when the admission window opens.',
        window: summary,
      };
    }

    return {
      valid: true,
      reasonCode: null,
      message: 'Registration window is open.',
      window: summary,
    };
  }

  async register(dto: StudentRegisterDto, meta: RequestMeta) {
    if (!dto.consentAccepted) {
      throw new BadRequestException(
        'You must accept the portal terms and privacy notice to register.',
      );
    }

    let validatedWindowPublicId: string | undefined;
    if (dto.windowPublicId && dto.windowPublicId.trim()) {
      const windowStatus = await this.getRegistrationWindowStatus(
        dto.windowPublicId.trim(),
      );
      if (!windowStatus.valid) {
        throw new BadRequestException({
          code: windowStatus.reasonCode || 'REGISTRATION_LINK_INVALID',
          message: windowStatus.message,
        });
      }
      validatedWindowPublicId = dto.windowPublicId.trim();
    }

    const email = dto.email.trim().toLowerCase();
    const mobile = dto.mobile.replace(/[\s-]/g, '').trim();

    const existing = await this.userModel.findOne({
      where: { [Op.or]: [{ email }, { mobile }] },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email address or mobile number already exists.',
      );
    }

    const studentRole = await this.roleModel.findOne({
      where: { code: ROLE_CODES.STUDENT, isActive: true },
    });
    if (!studentRole) {
      throw new BadRequestException(
        'Student role is not configured. Contact the university administrator.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const channel = dto.preferredChannel ?? VerificationChannel.EMAIL;
    const rawOtp = this.generateNumericOtp();
    const otpHash = sha256Hash(rawOtp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);
    const destination = channel === VerificationChannel.EMAIL ? email : mobile;

    const createdUser = await this.sequelize.transaction(async (transaction) => {
      const user = await this.userModel.create(
        {
          fullName: dto.fullName.trim(),
          email,
          mobile,
          passwordHash,
          status: UserStatus.PENDING,
        } as User,
        { transaction },
      );

      await this.userRoleModel.create(
        {
          userId: user.id,
          roleId: studentRole.id,
          assignedAt: new Date(),
        } as UserRole,
        { transaction },
      );

      await this.studentProfileModel.create(
        {
          userId: user.id,
          fullName: dto.fullName.trim(),
          nationality: 'Indian',
        } as StudentProfile,
        { transaction },
      );

      await this.verificationModel.create(
        {
          userId: user.id,
          channel,
          destinationMasked: this.maskDestination(destination, channel),
          otpHash,
          expiresAt,
          attemptCount: 0,
          resendCount: 0,
          lastSentAt: new Date(),
        } as StudentContactVerification,
        { transaction },
      );

      await this.notificationModel.create(
        {
          userId: user.id,
          eventCode: 'ACCOUNT_CREATED',
          title: 'Account Created — Verification Pending',
          message:
            'Your student portal account has been created. Please verify your contact code to activate sign-in.',
        } as StudentNotification,
        { transaction },
      );

      return user;
    });

    const delivery = await this.otpProvider.sendOtp({
      channel,
      destination,
      otp: rawOtp,
      userPublicId: createdUser.publicId,
    });

    await this.auditLogsService.log({
      actorUserId: createdUser.id,
      action: 'STUDENT_ACCOUNT_REGISTER',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: createdUser.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        channel,
        deliveryProvider: delivery.provider,
        ...(validatedWindowPublicId
          ? { windowPublicId: validatedWindowPublicId }
          : {}),
      },
      meta,
    });

    return {
      userPublicId: createdUser.publicId,
      status: createdUser.status,
      verificationChannel: channel,
      destinationMasked: this.maskDestination(destination, channel),
      expiresInMinutes: OTP_EXPIRES_MINUTES,
      message:
        'Account created. Enter the 6-digit verification code sent to your registered contact to activate your account.',
    };
  }

  async verifyContact(dto: VerifyContactDto, meta: RequestMeta) {
    const identifier = dto.identifier.trim().toLowerCase();
    const normalizedMobile = dto.identifier.replace(/[\s-]/g, '').trim();

    const user = await this.userModel.findOne({
      where: {
        [Op.or]: [{ email: identifier }, { mobile: normalizedMobile }],
      },
    });
    if (!user) {
      throw new BadRequestException({
        code: 'INVALID_VERIFICATION_CODE',
        message: 'Invalid or expired verification code.',
      });
    }

    const record = await this.verificationModel.findOne({
      where: { userId: user.id, verifiedAt: null },
      order: [['createdAt', 'DESC']],
    });

    if (!record) {
      throw new BadRequestException({
        code: 'INVALID_VERIFICATION_CODE',
        message: 'No pending verification found for this account.',
      });
    }

    if (record.attemptCount >= OTP_MAX_ATTEMPTS) {
      throw new BadRequestException({
        code: 'VERIFICATION_LOCKED',
        message:
          'Maximum verification attempts exceeded. Please request a new code.',
      });
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException({
        code: 'VERIFICATION_EXPIRED',
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    const incomingHash = sha256Hash(dto.otp.trim());
    if (incomingHash !== record.otpHash) {
      record.attemptCount += 1;
      await record.save();
      await this.auditLogsService.log({
        actorUserId: user.id,
        action: 'STUDENT_CONTACT_VERIFY',
        module: 'auth',
        resourceType: 'user',
        resourcePublicId: user.publicId,
        outcome: AuditOutcome.FAILURE,
        summary: { attemptCount: record.attemptCount },
        meta,
      });
      throw new BadRequestException({
        code: 'INVALID_VERIFICATION_CODE',
        message: 'Invalid verification code.',
      });
    }

    await this.sequelize.transaction(async (transaction) => {
      const now = new Date();
      record.verifiedAt = now;
      await record.save({ transaction });

      if (record.channel === VerificationChannel.EMAIL) {
        user.emailVerifiedAt = now;
      } else {
        user.mobileVerifiedAt = now;
      }
      user.status = UserStatus.ACTIVE;
      await user.save({ transaction });

      await this.notificationModel.create(
        {
          userId: user.id,
          eventCode: 'CONTACT_VERIFIED',
          title: 'Contact Verified — Account Active',
          message:
            'Your contact has been verified. You can now sign in and start your FYUGP admission application.',
        } as StudentNotification,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: user.id,
      action: 'STUDENT_CONTACT_VERIFY',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { channel: record.channel },
      meta,
    });

    return {
      verified: true,
      message: 'Contact verified successfully. You may now sign in.',
    };
  }

  async resendVerification(dto: ResendVerificationDto, meta: RequestMeta) {
    const identifier = dto.identifier.trim().toLowerCase();
    const normalizedMobile = dto.identifier.replace(/[\s-]/g, '').trim();

    const user = await this.userModel.findOne({
      where: {
        [Op.or]: [{ email: identifier }, { mobile: normalizedMobile }],
        status: UserStatus.PENDING,
      },
    });

    // Safe generic response to prevent account enumeration
    if (!user) {
      return {
        message:
          'If a pending account matches this identifier, a new verification code has been issued.',
      };
    }

    const latest = await this.verificationModel.findOne({
      where: { userId: user.id, verifiedAt: null },
      order: [['createdAt', 'DESC']],
    });

    if (latest) {
      if (latest.resendCount >= OTP_MAX_RESENDS) {
        throw new BadRequestException({
          code: 'OTP_RESEND_LIMIT_REACHED',
          message: 'Maximum resend limit reached. Please try again later.',
        });
      }
      const elapsed = Date.now() - latest.lastSentAt.getTime();
      if (elapsed < OTP_RESEND_COOLDOWN_MS) {
        throw new BadRequestException({
          code: 'OTP_RESEND_COOLDOWN',
          message: 'Please wait 60 seconds before requesting another code.',
        });
      }
    }

    const channel =
      dto.channel ?? latest?.channel ?? VerificationChannel.EMAIL;
    const destination =
      channel === VerificationChannel.EMAIL
        ? (user.email || '')
        : (user.mobile || '');
    const rawOtp = this.generateNumericOtp();

    await this.verificationModel.create({
      userId: user.id,
      channel,
      destinationMasked: this.maskDestination(destination, channel),
      otpHash: sha256Hash(rawOtp),
      expiresAt: new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000),
      attemptCount: 0,
      resendCount: (latest?.resendCount ?? 0) + 1,
      lastSentAt: new Date(),
    } as StudentContactVerification);

    await this.otpProvider.sendOtp({
      channel,
      destination,
      otp: rawOtp,
      userPublicId: user.publicId,
    });

    await this.auditLogsService.log({
      actorUserId: user.id,
      action: 'STUDENT_CONTACT_OTP_RESEND',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { channel },
      meta,
    });

    return {
      message:
        'If a pending account matches this identifier, a new verification code has been issued.',
    };
  }

  private generateNumericOtp(): string {
    return String(crypto.randomInt(100000, 1000000));
  }

  private maskDestination(dest: string, channel: VerificationChannel): string {
    if (channel === VerificationChannel.EMAIL && dest.includes('@')) {
      const [local, domain] = dest.split('@');
      return `${local.slice(0, 2)}***@${domain}`;
    }
    if (dest.length >= 4) {
      return `${'*'.repeat(Math.max(0, dest.length - 4))}${dest.slice(-4)}`;
    }
    return '***';
  }
}
