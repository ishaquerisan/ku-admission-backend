import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User, UserStatus } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { Application } from '../applications/models/application.model';
import { CourseEligibilityRule } from '../eligibility-index/models/course-eligibility-rule.model';
import { CourseIndexRule } from '../eligibility-index/models/course-index-rule.model';
import { StreamRankingPolicy } from '../admissions-platform/models/stream-ranking-policy.model';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  mapAdmissionStreamToProgrammeLevel,
  ResolvedAdmissionContext,
} from '../../common/utils/admission-context.util';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(User)
    private readonly userModel: typeof User,
    @InjectModel(Role)
    private readonly roleModel: typeof Role,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(College)
    private readonly collegeModel: typeof College,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(Application)
    private readonly applicationModel: typeof Application,
    @InjectModel(CourseEligibilityRule)
    private readonly eligibilityRuleModel: typeof CourseEligibilityRule,
    @InjectModel(CourseIndexRule)
    private readonly indexRuleModel: typeof CourseIndexRule,
    @InjectModel(StreamRankingPolicy)
    private readonly rankingPolicyModel: typeof StreamRankingPolicy,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getSummary(ctx?: ResolvedAdmissionContext | null) {
    const mappedLevel = mapAdmissionStreamToProgrammeLevel(ctx?.admissionTypeCode);
    const courseWhere = mappedLevel ? { programmeLevel: mappedLevel } : {};
    const streamWhere = ctx ? { admissionTypeId: ctx.admissionTypeId } : {};

    const [
      totalUsers,
      activeUsers,
      configuredRoles,
      totalAcademicYears,
      totalColleges,
      currentAcademicYear,
      streamCoursesCount,
      streamOfferingsCount,
      streamApplicationsCount,
      streamEligibilityRulesCount,
      streamIndexRulesCount,
      streamRankingPoliciesCount,
    ] = await Promise.all([
      this.userModel.count(),
      this.userModel.count({ where: { status: UserStatus.ACTIVE } }),
      this.roleModel.count({ where: { isActive: true } }),
      this.academicYearModel.count(),
      this.collegeModel.count(),
      this.academicYearModel.findOne({ where: { isCurrent: true } }),
      this.courseModel.count({ where: courseWhere }),
      this.offeringModel.count({ where: streamWhere }),
      this.applicationModel.count({ where: streamWhere }),
      this.eligibilityRuleModel.count({ where: streamWhere }),
      this.indexRuleModel.count({ where: streamWhere }),
      ctx
        ? this.rankingPolicyModel.count({ where: { admissionTypeId: ctx.admissionTypeId } })
        : this.rankingPolicyModel.count(),
    ]);

    return {
      totalUsers,
      activeUsers,
      configuredRoles,
      totalAcademicYears,
      totalColleges,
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
      activeStream: ctx
        ? {
            publicId: ctx.admissionTypePublicId,
            code: ctx.admissionTypeCode,
          }
        : null,
      streamMetrics: {
        coursesCount: streamCoursesCount,
        offeringsCount: streamOfferingsCount,
        applicationsCount: streamApplicationsCount,
        eligibilityRulesCount: streamEligibilityRulesCount,
        indexRulesCount: streamIndexRulesCount,
        rankingPoliciesCount: streamRankingPoliciesCount,
      },
    };
  }

  async getRecentActivity(limit = 10) {
    return this.auditLogsService.findRecent(Math.min(Math.max(limit, 1), 25));
  }
}
