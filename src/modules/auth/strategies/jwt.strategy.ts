import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectModel } from '@nestjs/sequelize';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { User, UserStatus } from '../../users/models/user.model';
import { StaffPermission, StaffPermissionEffect } from '../../users/models/staff-permission.model';
import { Role } from '../../roles/models/role.model';
import { Permission } from '../../permissions/models/permission.model';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import {
  isSectionStaffOnlyRoles,
  SECTION_STAFF_ALLOWED_PERMISSIONS,
} from '../../../common/constants/permissions.constant';

export interface JwtPayload {
  sub: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('auth.jwtAccessSecret', ''),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.userModel.findOne({
      where: { publicId: payload.sub },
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

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Authentication required.');
    }

    const roleCodes = (user.roles || []).map((r) => r.code);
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

    if (isSectionStaffOnlyRoles(roleCodes)) {
      for (const code of Array.from(permissionSet)) {
        if (!SECTION_STAFF_ALLOWED_PERMISSIONS.has(code)) {
          permissionSet.delete(code);
        }
      }
    }

    return {
      id: user.id,
      publicId: user.publicId,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      roles: roleCodes,
      permissions: Array.from(permissionSet),
    };
  }
}
