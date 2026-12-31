import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import * as bcrypt from 'bcryptjs';
import { User, UserStatus } from '../users/models/user.model';
import { StaffPermission, StaffPermissionEffect } from '../users/models/staff-permission.model';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { RefreshSession } from './models/refresh-session.model';
import { PasswordResetToken } from './models/password-reset-token.model';
import { LoginDto } from './dto/login.dto';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto/password.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import {
  generateSecureToken,
  RequestMeta,
  sha256Hash,
} from '../../common/utils/security.util';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  isSectionStaffOnlyRoles,
  SECTION_STAFF_ALLOWED_PERMISSIONS,
} from '../../common/constants/permissions.constant';

export interface AuthTokenResult {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: {
    publicId: string;
    fullName: string;
    email: string | null;
    mobile: string | null;
    status: UserStatus;
    roles: Array<{ publicId: string; code: string; name: string }>;
    permissions: string[];
    lastLoginAt: Date | null;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
    @InjectModel(RefreshSession)
    private readonly refreshSessionModel: typeof RefreshSession,
    @InjectModel(PasswordResetToken)
    private readonly passwordResetTokenModel: typeof PasswordResetToken,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async login(dto: LoginDto, meta: RequestMeta): Promise<AuthTokenResult> {
    const normalizedIdentifier = dto.identifier.trim().toLowerCase();

    const user = await this.findUserWithAccessByIdentifier(normalizedIdentifier);
    if (!user) {
      await this.auditLogsService.log({
        actorUserId: null,
        action: 'AUTH_LOGIN',
        module: 'auth',
        resourceType: 'session',
        outcome: AuditOutcome.FAILURE,
        summary: { reason: 'invalid_credentials' },
        meta,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      await this.auditLogsService.log({
        actorUserId: user.id,
        action: 'AUTH_LOGIN',
        module: 'auth',
        resourceType: 'session',
        resourcePublicId: user.publicId,
        outcome: AuditOutcome.FAILURE,
        summary: { reason: 'invalid_credentials' },
        meta,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (user.status !== UserStatus.ACTIVE) {
      await this.auditLogsService.log({
        actorUserId: user.id,
        action: 'AUTH_LOGIN',
        module: 'auth',
        resourceType: 'session',
        resourcePublicId: user.publicId,
        outcome: AuditOutcome.FAILURE,
        summary: { reason: 'account_not_active', status: user.status },
        meta,
      });
      throw new UnauthorizedException(
        'Your account is not active. Please contact the administrator.',
      );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const tokens = await this.issueSessionTokens(user, meta);

    await this.auditLogsService.log({
      actorUserId: user.id,
      action: 'AUTH_LOGIN',
      module: 'auth',
      resourceType: 'session',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { roles: tokens.user.roles.map((r) => r.code) },
      meta,
    });

    return tokens;
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: RequestMeta,
  ): Promise<AuthTokenResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh session is missing.');
    }

    const tokenHash = sha256Hash(rawRefreshToken);
    const session = await this.refreshSessionModel.findOne({
      where: { tokenHash },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh session.');
    }

    if (session.revokedAt) {
      // Potential token reuse detected: revoke all active sessions for this user
      await this.refreshSessionModel.update(
        { revokedAt: new Date() },
        { where: { userId: session.userId, revokedAt: null } },
      );
      await this.auditLogsService.log({
        actorUserId: session.userId,
        action: 'AUTH_REFRESH_REUSE_DETECTED',
        module: 'auth',
        resourceType: 'session',
        resourcePublicId: session.publicId,
        outcome: AuditOutcome.FAILURE,
        summary: { revokedAllSessions: true },
        meta,
      });
      throw new UnauthorizedException('Session has been revoked.');
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh session has expired.');
    }

    const user = await this.findUserWithAccessById(session.userId);
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('User account is not active.');
    }

    session.revokedAt = new Date();
    session.lastUsedAt = new Date();
    await session.save();

    return this.issueSessionTokens(user, meta);
  }

  async logout(
    rawRefreshToken: string | undefined,
    actor: AuthenticatedUser | undefined,
    meta: RequestMeta,
  ): Promise<void> {
    if (rawRefreshToken) {
      const tokenHash = sha256Hash(rawRefreshToken);
      await this.refreshSessionModel.update(
        { revokedAt: new Date() },
        { where: { tokenHash, revokedAt: null } },
      );
    }

    if (actor) {
      await this.auditLogsService.log({
        actorUserId: actor.id,
        action: 'AUTH_LOGOUT',
        module: 'auth',
        resourceType: 'session',
        resourcePublicId: actor.publicId,
        outcome: AuditOutcome.SUCCESS,
        meta,
      });
    }
  }

  async logoutAll(actor: AuthenticatedUser, meta: RequestMeta): Promise<void> {
    await this.refreshSessionModel.update(
      { revokedAt: new Date() },
      { where: { userId: actor.id, revokedAt: null } },
    );

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'AUTH_LOGOUT_ALL',
      module: 'auth',
      resourceType: 'session',
      resourcePublicId: actor.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });
  }

  async getMe(actor: AuthenticatedUser) {
    const user = await this.findUserWithAccessById(actor.id);
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }
    return this.formatUserAuthPayload(user);
  }

  async changePassword(
    actor: AuthenticatedUser,
    dto: ChangePasswordDto,
    meta: RequestMeta,
  ): Promise<void> {
    const user = await this.userModel.findByPk(actor.id);
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      await this.auditLogsService.log({
        actorUserId: actor.id,
        action: 'AUTH_CHANGE_PASSWORD',
        module: 'auth',
        resourceType: 'user',
        resourcePublicId: actor.publicId,
        outcome: AuditOutcome.FAILURE,
        summary: { reason: 'incorrect_current_password' },
        meta,
      });
      throw new BadRequestException('Current password is incorrect.');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    user.passwordChangedAt = new Date();
    user.updatedBy = actor.id;
    await user.save();

    await this.refreshSessionModel.update(
      { revokedAt: new Date() },
      { where: { userId: user.id, revokedAt: null } },
    );

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'AUTH_CHANGE_PASSWORD',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: actor.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
    meta: RequestMeta,
  ): Promise<{ message: string }> {
    const identifier = dto.identifier.trim().toLowerCase();
    const user = await this.userModel.findOne({
      where: {
        [Op.or]: [{ email: identifier }, { mobile: dto.identifier.trim() }],
        status: UserStatus.ACTIVE,
      },
    });

    if (user) {
      await this.createPasswordResetTokenForUser(user, user.id, meta);
    }

    return {
      message:
        'If an active account matches the provided identifier, password reset instructions have been issued.',
    };
  }

  async createPasswordResetTokenForUser(
    user: User,
    actorUserId: number | null,
    meta: RequestMeta,
  ): Promise<void> {
    const rawToken = generateSecureToken(32);
    const tokenHash = sha256Hash(rawToken);
    const expiresMinutes = this.configService.get<number>(
      'auth.passwordResetExpiresMinutes',
      30,
    );
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    await this.passwordResetTokenModel.create({
      userId: user.id,
      tokenHash,
      expiresAt,
    } as PasswordResetToken);

    await this.auditLogsService.log({
      actorUserId,
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { expiresMinutes },
      meta,
    });

    const devLog = this.configService.get<boolean>(
      'auth.devLogResetTokens',
      false,
    );
    const nodeEnv = this.configService.get<string>('nodeEnv', 'development');
    if (devLog && nodeEnv !== 'production') {
      const resetBaseUrl = this.configService.get<string>(
        'auth.frontendResetPasswordUrl',
        'http://localhost:5173/reset-password',
      );
      this.logger.warn(
        `[DEV-ONLY MAIL ADAPTER] Password reset link for user ${user.publicId}: ${resetBaseUrl}?token=${rawToken}`,
      );
    }
  }

  async resetPassword(dto: ResetPasswordDto, meta: RequestMeta): Promise<void> {
    const tokenHash = sha256Hash(dto.token.trim());
    const resetRecord = await this.passwordResetTokenModel.findOne({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { [Op.gt]: new Date() },
      },
    });

    if (!resetRecord) {
      await this.auditLogsService.log({
        actorUserId: null,
        action: 'AUTH_PASSWORD_RESET_COMPLETED',
        module: 'auth',
        resourceType: 'password_reset_token',
        outcome: AuditOutcome.FAILURE,
        summary: { reason: 'invalid_or_expired_token' },
        meta,
      });
      throw new BadRequestException(
        'The password reset token is invalid or has expired.',
      );
    }

    const user = await this.userModel.findByPk(resetRecord.userId);
    if (!user) {
      throw new BadRequestException('Associated user account not found.');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    user.passwordChangedAt = new Date();
    await user.save();

    resetRecord.usedAt = new Date();
    await resetRecord.save();

    await this.refreshSessionModel.update(
      { revokedAt: new Date() },
      { where: { userId: user.id, revokedAt: null } },
    );

    await this.auditLogsService.log({
      actorUserId: user.id,
      action: 'AUTH_PASSWORD_RESET_COMPLETED',
      module: 'auth',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });
  }

  private async issueSessionTokens(
    user: User,
    meta: RequestMeta,
  ): Promise<AuthTokenResult> {
    const accessToken = await this.jwtService.signAsync({
      sub: user.publicId,
    });

    const refreshToken = generateSecureToken(48);
    const refreshDays = this.configService.get<number>(
      'auth.jwtRefreshExpiresDays',
      7,
    );
    const refreshExpiresAt = new Date(
      Date.now() + refreshDays * 24 * 60 * 60 * 1000,
    );

    await this.refreshSessionModel.create({
      userId: user.id,
      tokenHash: sha256Hash(refreshToken),
      expiresAt: refreshExpiresAt,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    } as RefreshSession);

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt,
      user: this.formatUserAuthPayload(user),
    };
  }

  private async findUserWithAccessByIdentifier(identifier: string) {
    return this.userModel.findOne({
      where: {
        [Op.or]: [{ email: identifier }, { mobile: identifier }],
      },
      include: [
        {
          model: Role,
          where: { isActive: true },
          required: false,
          include: [{ model: Permission, required: false }],
        },
        {
          model: StaffPermission,
          required: false,
          include: [{ model: Permission, required: false }],
        },
      ],
    });
  }

  private async findUserWithAccessById(id: number) {
    return this.userModel.findByPk(id, {
      include: [
        {
          model: Role,
          where: { isActive: true },
          required: false,
          include: [{ model: Permission, required: false }],
        },
        {
          model: StaffPermission,
          required: false,
          include: [{ model: Permission, required: false }],
        },
      ],
    });
  }

  private formatUserAuthPayload(user: User) {
    const roles = (user.roles || []).map((role) => ({
      publicId: role.publicId,
      code: role.code,
      name: role.name,
    }));
    const permissionSet = new Set<string>();
    for (const role of user.roles || []) {
      for (const perm of role.permissions || []) {
        permissionSet.add(perm.code);
      }
    }
    for (const sp of user.staffPermissions || []) {
      const code = sp.permission?.code;
      if (!code) continue;
      if (sp.effect === StaffPermissionEffect.ALLOW) {
        permissionSet.add(code);
      } else if (sp.effect === StaffPermissionEffect.DENY) {
        permissionSet.delete(code);
      }
    }

    const roleCodes = (user.roles || []).map((r) => r.code);
    if (isSectionStaffOnlyRoles(roleCodes)) {
      for (const code of Array.from(permissionSet)) {
        if (!SECTION_STAFF_ALLOWED_PERMISSIONS.has(code)) {
          permissionSet.delete(code);
        }
      }
    }

    return {
      publicId: user.publicId,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      status: user.status,
      roles,
      permissions: Array.from(permissionSet),
      lastLoginAt: user.lastLoginAt,
    };
  }
}
