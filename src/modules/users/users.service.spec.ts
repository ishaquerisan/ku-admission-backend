import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserStatus } from './models/user.model';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('UsersService (critical guardrails)', () => {
  const superAdminActor: AuthenticatedUser = {
    id: 1,
    publicId: 'actor-super-1',
    fullName: 'Super Admin',
    email: 'super@kannuruniversity.ac.in',
    mobile: null,
    roles: [ROLE_CODES.SUPER_ADMIN],
    permissions: ['users.activate', 'users.update', 'users.create'],
  };

  const universityAdminActor: AuthenticatedUser = {
    id: 2,
    publicId: 'actor-uni-2',
    fullName: 'University Admin',
    email: 'uni@kannuruniversity.ac.in',
    mobile: null,
    roles: [ROLE_CODES.UNIVERSITY_ADMIN],
    permissions: ['users.activate', 'users.update', 'users.create'],
  };

  const meta = { ipAddress: '127.0.0.1', userAgent: 'jest', requestId: 'req-1' };

  function buildService(overrides?: {
    findOneUser?: unknown;
    activeSuperAdminCount?: number;
    findRoles?: unknown[];
  }) {
    const userModel = {
      findOne: jest.fn().mockResolvedValue(overrides?.findOneUser ?? null),
      count: jest.fn().mockResolvedValue(overrides?.activeSuperAdminCount ?? 1),
    };
    const roleModel = {
      findAll: jest.fn().mockResolvedValue(overrides?.findRoles ?? []),
    };
    const userRoleModel = {
      destroy: jest.fn(),
      bulkCreate: jest.fn(),
    };
    const staffPermissionModel = {
      destroy: jest.fn(),
      bulkCreate: jest.fn(),
    };
    const permissionModel = {
      findAll: jest.fn().mockResolvedValue([]),
    };
    const refreshSessionModel = {
      update: jest.fn(),
    };
    const sequelize = {
      transaction: jest.fn((cb: (tx: unknown) => unknown) => cb({})),
    };
    const authService = {
      createPasswordResetTokenForUser: jest.fn(),
    };
    const auditLogsService = {
      log: jest.fn(),
    };

    const service = new UsersService(
      userModel as never,
      roleModel as never,
      userRoleModel as never,
      staffPermissionModel as never,
      permissionModel as never,
      refreshSessionModel as never,
      sequelize as never,
      authService as never,
      auditLogsService as never,
    );

    return { service, userModel, roleModel };
  }

  it('prevents deactivating the last active SUPER_ADMIN', async () => {
    const targetUser = {
      id: 1,
      publicId: 'super-1',
      status: UserStatus.ACTIVE,
      roles: [{ code: ROLE_CODES.SUPER_ADMIN }],
      save: jest.fn(),
    };

    const { service } = buildService({
      findOneUser: targetUser,
      activeSuperAdminCount: 1,
    });

    await expect(
      service.updateStatus(
        'super-1',
        { status: UserStatus.INACTIVE },
        superAdminActor,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents removing SUPER_ADMIN role from the last active SUPER_ADMIN', async () => {
    const targetUser = {
      id: 1,
      publicId: 'super-1',
      status: UserStatus.ACTIVE,
      roles: [{ code: ROLE_CODES.SUPER_ADMIN }],
      save: jest.fn(),
    };

    const { service } = buildService({
      findOneUser: targetUser,
      activeSuperAdminCount: 1,
      findRoles: [{ id: 2, code: ROLE_CODES.UNIVERSITY_ADMIN }],
    });

    await expect(
      service.assignRoles(
        'super-1',
        { roleCodes: [ROLE_CODES.UNIVERSITY_ADMIN] },
        superAdminActor,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('prevents non-super-admins from assigning SUPER_ADMIN role', async () => {
    const { service } = buildService();

    await expect(
      service.create(
        {
          fullName: 'Escalated User',
          email: 'esc@kannuruniversity.ac.in',
          password: 'StrongPassword@123',
          roleCodes: [ROLE_CODES.SUPER_ADMIN],
        },
        universityAdminActor,
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
