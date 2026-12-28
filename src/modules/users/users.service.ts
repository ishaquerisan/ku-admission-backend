import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import * as bcrypt from 'bcryptjs';
import { User, UserStatus } from './models/user.model';
import { UserRole } from './models/user-role.model';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { RefreshSession } from '../auth/models/refresh-session.model';
import {
  AssignUserRolesDto,
  CreateUserDto,
  QueryUsersDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/users.dto';
import { AuthService } from '../auth/auth.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
    @InjectModel(Role)
    private readonly roleModel: typeof Role,
    @InjectModel(UserRole)
    private readonly userRoleModel: typeof UserRole,
    @InjectModel(RefreshSession)
    private readonly refreshSessionModel: typeof RefreshSession,
    private readonly sequelize: Sequelize,
    private readonly authService: AuthService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: QueryUsersDto) {
    const where: WhereOptions = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      const pattern = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { fullName: { [Op.like]: pattern } },
        { email: { [Op.like]: pattern } },
        { mobile: { [Op.like]: pattern } },
      ];
    }

    const roleInclude = {
      model: Role,
      through: { attributes: [] },
      ...(query.role ? { where: { code: query.role }, required: true } : {}),
    };

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.userModel.findAndCountAll({
      where,
      include: [roleInclude],
      distinct: true,
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((u) => this.serializeUser(u)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string) {
    const user = await this.userModel.findOne({
      where: { publicId },
      include: [
        {
          model: Role,
          through: { attributes: [] },
          include: [{ model: Permission, through: { attributes: [] } }],
        },
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.serializeUserDetailed(user);
  }

  async create(dto: CreateUserDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const email = dto.email?.trim().toLowerCase() || null;
    const mobile = dto.mobile?.trim() || null;

    if (!email && !mobile) {
      throw new BadRequestException(
        'Either an email address or a mobile number must be provided.',
      );
    }

    const uniqueRoleCodes = Array.from(new Set(dto.roleCodes));
    this.ensureActorCanAssignRoles(actor, uniqueRoleCodes);

    const roles = await this.roleModel.findAll({
      where: { code: uniqueRoleCodes, isActive: true },
    });
    if (roles.length !== uniqueRoleCodes.length) {
      throw new BadRequestException('One or more specified roles are invalid or inactive.');
    }

    await this.assertUniqueEmailAndMobile(email, mobile);

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const createdUser = await this.sequelize.transaction(async (transaction) => {
      const user = await this.userModel.create(
        {
          fullName: dto.fullName.trim(),
          email,
          mobile,
          passwordHash,
          status: dto.status ?? UserStatus.ACTIVE,
          createdBy: actor.id,
          updatedBy: actor.id,
        } as User,
        { transaction },
      );

      await this.userRoleModel.bulkCreate(
        roles.map((role) => ({
          userId: user.id,
          roleId: role.id,
          assignedBy: actor.id,
          assignedAt: new Date(),
        })) as UserRole[],
        { transaction },
      );

      return user;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'USER_CREATE',
      module: 'users',
      resourceType: 'user',
      resourcePublicId: createdUser.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        after: {
          fullName: createdUser.fullName,
          email: createdUser.email,
          status: createdUser.status,
          roles: uniqueRoleCodes,
        },
      },
      meta,
    });

    return this.findOne(createdUser.publicId);
  }

  async update(
    publicId: string,
    dto: UpdateUserDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.userModel.findOne({
      where: { publicId },
      include: [{ model: Role, through: { attributes: [] } }],
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    this.ensureActorCanManageTargetUser(actor, user);

    const nextEmail =
      dto.email !== undefined ? dto.email.trim().toLowerCase() || null : user.email;
    const nextMobile =
      dto.mobile !== undefined ? dto.mobile.trim() || null : user.mobile;

    if (!nextEmail && !nextMobile) {
      throw new BadRequestException(
        'User must retain at least an email address or a mobile number.',
      );
    }

    await this.assertUniqueEmailAndMobile(nextEmail, nextMobile, user.id);

    const before = {
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
    };

    if (dto.fullName !== undefined) {
      user.fullName = dto.fullName.trim();
    }
    user.email = nextEmail;
    user.mobile = nextMobile;
    user.updatedBy = actor.id;
    await user.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'USER_UPDATE',
      module: 'users',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before,
        after: {
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
        },
      },
      meta,
    });

    return this.findOne(user.publicId);
  }

  async updateStatus(
    publicId: string,
    dto: UpdateUserStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.userModel.findOne({
      where: { publicId },
      include: [{ model: Role, through: { attributes: [] } }],
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    this.ensureActorCanManageTargetUser(actor, user);

    const isSuperAdmin = (user.roles || []).some(
      (r) => r.code === ROLE_CODES.SUPER_ADMIN,
    );
    if (
      isSuperAdmin &&
      user.status === UserStatus.ACTIVE &&
      dto.status !== UserStatus.ACTIVE
    ) {
      const activeSuperAdmins = await this.countActiveSuperAdmins();
      if (activeSuperAdmins <= 1) {
        throw new BadRequestException(
          'Cannot deactivate or lock the last active Super Administrator account.',
        );
      }
    }

    const previousStatus = user.status;
    user.status = dto.status;
    user.updatedBy = actor.id;
    await user.save();

    if (dto.status !== UserStatus.ACTIVE) {
      await this.refreshSessionModel.update(
        { revokedAt: new Date() },
        { where: { userId: user.id, revokedAt: null } },
      );
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action:
        dto.status === UserStatus.ACTIVE ? 'USER_ACTIVATE' : 'USER_DEACTIVATE',
      module: 'users',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before: { status: previousStatus },
        after: { status: dto.status },
      },
      meta,
    });

    return this.findOne(user.publicId);
  }

  async assignRoles(
    publicId: string,
    dto: AssignUserRolesDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.userModel.findOne({
      where: { publicId },
      include: [{ model: Role, through: { attributes: [] } }],
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    this.ensureActorCanManageTargetUser(actor, user);

    const uniqueRoleCodes = Array.from(new Set(dto.roleCodes));
    this.ensureActorCanAssignRoles(actor, uniqueRoleCodes);

    const roles = await this.roleModel.findAll({
      where: { code: uniqueRoleCodes, isActive: true },
    });
    if (roles.length !== uniqueRoleCodes.length) {
      throw new BadRequestException('One or more specified roles are invalid or inactive.');
    }

    const previousRoles = (user.roles || []).map((r) => r.code);
    const hadSuperAdmin = previousRoles.includes(ROLE_CODES.SUPER_ADMIN);
    const willKeepSuperAdmin = uniqueRoleCodes.includes(ROLE_CODES.SUPER_ADMIN);

    if (hadSuperAdmin && !willKeepSuperAdmin && user.status === UserStatus.ACTIVE) {
      const activeSuperAdmins = await this.countActiveSuperAdmins();
      if (activeSuperAdmins <= 1) {
        throw new BadRequestException(
          'Cannot remove SUPER_ADMIN role from the last active Super Administrator.',
        );
      }
    }

    await this.sequelize.transaction(async (transaction) => {
      await this.userRoleModel.destroy({
        where: { userId: user.id },
        transaction,
      });

      await this.userRoleModel.bulkCreate(
        roles.map((role) => ({
          userId: user.id,
          roleId: role.id,
          assignedBy: actor.id,
          assignedAt: new Date(),
        })) as UserRole[],
        { transaction },
      );

      user.updatedBy = actor.id;
      await user.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'USER_ASSIGN_ROLES',
      module: 'users',
      resourceType: 'user',
      resourcePublicId: user.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before: { roles: previousRoles },
        after: { roles: uniqueRoleCodes },
      },
      meta,
    });

    return this.findOne(user.publicId);
  }

  async triggerPasswordReset(
    publicId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const user = await this.userModel.findOne({
      where: { publicId },
      include: [{ model: Role, through: { attributes: [] } }],
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    this.ensureActorCanManageTargetUser(actor, user);

    await this.authService.createPasswordResetTokenForUser(user, actor.id, meta);

    return {
      triggered: true,
      userPublicId: user.publicId,
    };
  }

  private async countActiveSuperAdmins(): Promise<number> {
    return this.userModel.count({
      where: { status: UserStatus.ACTIVE },
      include: [
        {
          model: Role,
          where: { code: ROLE_CODES.SUPER_ADMIN, isActive: true },
          required: true,
        },
      ],
      distinct: true,
    });
  }

  private ensureActorCanAssignRoles(
    actor: AuthenticatedUser,
    roleCodes: string[],
  ): void {
    const actorIsSuperAdmin = actor.roles.includes(ROLE_CODES.SUPER_ADMIN);
    if (!actorIsSuperAdmin && roleCodes.includes(ROLE_CODES.SUPER_ADMIN)) {
      throw new ForbiddenException(
        'Only a Super Administrator can assign the SUPER_ADMIN role.',
      );
    }
  }

  private ensureActorCanManageTargetUser(
    actor: AuthenticatedUser,
    target: User,
  ): void {
    const actorIsSuperAdmin = actor.roles.includes(ROLE_CODES.SUPER_ADMIN);
    const targetIsSuperAdmin = (target.roles || []).some(
      (r) => r.code === ROLE_CODES.SUPER_ADMIN,
    );
    if (!actorIsSuperAdmin && targetIsSuperAdmin) {
      throw new ForbiddenException(
        'You do not have permission to modify a Super Administrator account.',
      );
    }
  }

  private async assertUniqueEmailAndMobile(
    email: string | null,
    mobile: string | null,
    excludeUserId?: number,
  ): Promise<void> {
    if (email) {
      const existingEmail = await this.userModel.findOne({
        where: {
          email,
          ...(excludeUserId ? { id: { [Op.ne]: excludeUserId } } : {}),
        },
      });
      if (existingEmail) {
        throw new ConflictException('A user with this email address already exists.');
      }
    }

    if (mobile) {
      const existingMobile = await this.userModel.findOne({
        where: {
          mobile,
          ...(excludeUserId ? { id: { [Op.ne]: excludeUserId } } : {}),
        },
      });
      if (existingMobile) {
        throw new ConflictException('A user with this mobile number already exists.');
      }
    }
  }

  private serializeUser(user: User) {
    return {
      publicId: user.publicId,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      roles: (user.roles || []).map((r) => ({
        publicId: r.publicId,
        code: r.code,
        name: r.name,
      })),
    };
  }

  private serializeUserDetailed(user: User) {
    const permissionSet = new Set<string>();
    for (const role of user.roles || []) {
      for (const perm of role.permissions || []) {
        permissionSet.add(perm.code);
      }
    }

    return {
      ...this.serializeUser(user),
      emailVerifiedAt: user.emailVerifiedAt,
      mobileVerifiedAt: user.mobileVerifiedAt,
      passwordChangedAt: user.passwordChangedAt,
      permissions: Array.from(permissionSet),
    };
  }
}
