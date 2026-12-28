import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Role } from './models/role.model';
import { RolePermission } from './models/role-permission.model';
import { Permission } from '../permissions/models/permission.model';
import { UserRole } from '../users/models/user-role.model';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([Role, RolePermission, Permission, UserRole]),
  ],
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
