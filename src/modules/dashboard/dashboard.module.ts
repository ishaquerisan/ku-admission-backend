import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { User } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { Application } from '../applications/models/application.model';
import { CourseEligibilityRule } from '../eligibility-index/models/course-eligibility-rule.model';
import { CourseIndexRule } from '../eligibility-index/models/course-index-rule.model';
import { StreamRankingPolicy } from '../admissions-platform/models/stream-ranking-policy.model';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      User,
      Role,
      AcademicYear,
      College,
      Course,
      CollegeCourseOffering,
      Application,
      CourseEligibilityRule,
      CourseIndexRule,
      StreamRankingPolicy,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
