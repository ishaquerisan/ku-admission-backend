import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [SequelizeModule.forFeature([User, Role, AcademicYear])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
