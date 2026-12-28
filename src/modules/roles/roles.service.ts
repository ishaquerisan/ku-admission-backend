import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Role } from './models/role.model';
import { RolePermission } from './models/role-permission.model';
import { Permission } from '../permissions/models/permission.model';
import { UserRole } from '../users/models/user-role.model';
import {
  AssignRolePermissionsDto,
  CreateRoleDto,
  UpdateRoleDto,
} from './dto/roles.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  PERMISSIONS,
  ROLE_CODES,
} from '../../common/constants/permissions.constant';
import { RequestMeta } from '../../common/utils/security.util';

const PROTECTED_SUPER_ADMIN_PERMISSIONS: string[] = [
  PERMISSIONS.USERS_READ,
  PERMISSIONS.USERS_UPDATE,
  PERMISSIONS.USERS_ACTIVATE,
  PERMISSIONS.ROLES_READ,
  PERMISSIONS.ROLES_UPDATE,
  PERMISSIONS.PERMISSIONS_READ,
  PERMISSIONS.ROLES_ASSIGN_PERMISSIONS,
  PERMISSIONS.AUDIT_LOGS_READ,
];

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role)
    private readonly roleModel: typeof Role,
    @InjectModel(Permission)
    private readonly permissionModel: typeof Permission,
    @InjectModel(RolePermission)
    private readonly rolePermissionModel: typeof RolePermission,
    @InjectModel(UserRole)
    private readonly userRoleModel: typeof UserRole,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll() {
    const roles = await this.roleModel.findAll({
      include: [{ model: Permission, through: { attributes: [] } }],
      order: [
        ['isSystemRole', 'DESC'],
        ['name', 'ASC'],
      ],
    });

    const userCounts = await Promise.all(
      roles.map(async (role) => ({
        roleId: role.id,
        count: await this.userRoleModel.count({ where: { roleId: role.id } }),
      })),
    );
    const countMap = new Map(userCounts.map((c) => [c.roleId, c.count]));

    return roles.map((role) => ({
      publicId: role.publicId,
      name: role.name,
      code: role.code,
      description: role.description,
      isSystemRole: role.isSystemRole,
      isActive: role.isActive,
      permissionCount: (role.permissions || []).length,
      userCount: countMap.get(role.id) ?? 0,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    }));
  }

  async findOne(publicId: string) {
    const role = await this.roleModel.findOne({
      where: { publicId },
      include: [{ model: Permission, through: { attributes: [] } }],
    });

    if (!role) {
      throw new NotFoundException('Role not found.');
    }

    const userCount = await this.userRoleModel.count({
      where: { roleId: role.id },
    });

    return {
      publicId: role.publicId,
      name: role.name,
      code: role.code,
      description: role.description,
      isSystemRole: role.isSystemRole,
      isActive: role.isActive,
      userCount,
      permissions: (role.permissions || []).map((p) => ({
        publicId: p.publicId,
        code: p.code,
        name: p.name,
        module: p.module,
        action: p.action,
        description: p.description,
      })),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  async create(dto: CreateRoleDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.roleModel.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException(`Role with code '${code}' already exists.`);
    }

    const role = await this.roleModel.create({
      name: dto.name.trim(),
      code,
      description: dto.description?.trim() || null,
      isSystemRole: false,
      isActive: true,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as Role);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ROLE_CREATE',
      module: 'roles',
      resourceType: 'role',
      resourcePublicId: role.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        after: { name: role.name, code: role.code },
      },
      meta,
    });

    return this.findOne(role.publicId);
  }

  async update(
    publicId: string,
    dto: UpdateRoleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const role = await this.roleModel.findOne({ where: { publicId } });
    if (!role) {
      throw new NotFoundException('Role not found.');
    }

    if (
      role.code === ROLE_CODES.SUPER_ADMIN &&
      !actor.roles.includes(ROLE_CODES.SUPER_ADMIN)
    ) {
      throw new ForbiddenException(
        'Only a Super Administrator can update the SUPER_ADMIN role.',
      );
    }

    if (role.code === ROLE_CODES.SUPER_ADMIN && dto.isActive === false) {
      throw new BadRequestException(
        'The SUPER_ADMIN system role cannot be deactivated.',
      );
    }

    const before = {
      name: role.name,
      description: role.description,
      isActive: role.isActive,
    };

    if (dto.name !== undefined) {
      role.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      role.description = dto.description.trim() || null;
    }
    if (dto.isActive !== undefined) {
      role.isActive = dto.isActive;
    }
    role.updatedBy = actor.id;
    await role.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ROLE_UPDATE',
      module: 'roles',
      resourceType: 'role',
      resourcePublicId: role.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before,
        after: {
          name: role.name,
          description: role.description,
          isActive: role.isActive,
        },
      },
      meta,
    });

    return this.findOne(role.publicId);
  }

  async assignPermissions(
    publicId: string,
    dto: AssignRolePermissionsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const role = await this.roleModel.findOne({
      where: { publicId },
      include: [{ model: Permission, through: { attributes: [] } }],
    });
    if (!role) {
      throw new NotFoundException('Role not found.');
    }

    const actorIsSuperAdmin = actor.roles.includes(ROLE_CODES.SUPER_ADMIN);
    if (role.code === ROLE_CODES.SUPER_ADMIN && !actorIsSuperAdmin) {
      throw new ForbiddenException(
        'Only a Super Administrator can modify permissions of the SUPER_ADMIN role.',
      );
    }

    const uniqueCodes = Array.from(new Set(dto.permissionCodes));

    if (role.code === ROLE_CODES.SUPER_ADMIN) {
      const missingCore = PROTECTED_SUPER_ADMIN_PERMISSIONS.filter(
        (code) => !uniqueCodes.includes(code),
      );
      if (missingCore.length > 0) {
        throw new BadRequestException(
          `Cannot remove essential administrative permissions from SUPER_ADMIN: ${missingCore.join(', ')}`,
        );
      }
    }

    const permissions =
      uniqueCodes.length > 0
        ? await this.permissionModel.findAll({ where: { code: uniqueCodes } })
        : [];

    if (permissions.length !== uniqueCodes.length) {
      throw new BadRequestException('One or more permission codes are invalid.');
    }

    // Non-super-admins cannot grant permissions they do not possess
    if (!actorIsSuperAdmin) {
      const actorPermSet = new Set(actor.permissions);
      const unauthorized = uniqueCodes.filter((code) => !actorPermSet.has(code));
      if (unauthorized.length > 0) {
        throw new ForbiddenException(
          'You cannot assign permissions beyond your own authority.',
        );
      }
    }

    const previousCodes = (role.permissions || []).map((p) => p.code);

    await this.sequelize.transaction(async (transaction) => {
      await this.rolePermissionModel.destroy({
        where: { roleId: role.id },
        transaction,
      });

      if (permissions.length > 0) {
        await this.rolePermissionModel.bulkCreate(
          permissions.map((perm) => ({
            roleId: role.id,
            permissionId: perm.id,
            assignedBy: actor.id,
            assignedAt: new Date(),
          })) as RolePermission[],
          { transaction },
        );
      }

      role.updatedBy = actor.id;
      await role.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ROLE_ASSIGN_PERMISSIONS',
      module: 'roles',
      resourceType: 'role',
      resourcePublicId: role.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        roleCode: role.code,
        beforeCount: previousCodes.length,
        afterCount: uniqueCodes.length,
        added: uniqueCodes.filter((c) => !previousCodes.includes(c)),
        removed: previousCodes.filter((c) => !uniqueCodes.includes(c)),
      },
      meta,
    });

    return this.findOne(role.publicId);
  }
}
