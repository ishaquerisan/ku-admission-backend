import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from './models/user.model';
import { UserRole } from './models/user-role.model';
import { StaffPermission } from './models/staff-permission.model';
import { Role } from '../roles/models/role.model';
import { Permission } from '../permissions/models/permission.model';
import { RefreshSession } from '../auth/models/refresh-session.model';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    SequelizeModule.forFeature([
      User,
      UserRole,
      StaffPermission,
      Role,
      Permission,
      RefreshSession,
    ]),
    AuthModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
