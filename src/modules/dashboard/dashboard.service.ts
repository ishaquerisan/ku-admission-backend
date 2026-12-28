import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User, UserStatus } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
    @InjectModel(Role)
    private readonly roleModel: typeof Role,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getSummary() {
    const [totalUsers, activeUsers, configuredRoles, totalAcademicYears, currentAcademicYear] =
      await Promise.all([
        this.userModel.count(),
        this.userModel.count({ where: { status: UserStatus.ACTIVE } }),
        this.roleModel.count({ where: { isActive: true } }),
        this.academicYearModel.count(),
        this.academicYearModel.findOne({ where: { isCurrent: true } }),
      ]);

    return {
      totalUsers,
      activeUsers,
      configuredRoles,
      totalAcademicYears,
      currentAcademicYear: currentAcademicYear
        ? {
            publicId: currentAcademicYear.publicId,
            name: currentAcademicYear.name,
            code: currentAcademicYear.code,
            startDate: currentAcademicYear.startDate,
            endDate: currentAcademicYear.endDate,
            status: currentAcademicYear.status,
          }
        : null,
    };
  }

  async getRecentActivity(limit = 10) {
    return this.auditLogsService.findRecent(Math.min(Math.max(limit, 1), 25));
  }
}
