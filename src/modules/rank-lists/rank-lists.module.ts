import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { Course } from '../courses/models/course.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { ApplicationOptionPreference } from '../applications/models/application-option-preference.model';
import { ApplicationCourseEvaluation } from '../eligibility-index/models/application-course-evaluation.model';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { RankListPolicySet } from './models/rank-list-policy-set.model';
import { RankListPolicyVersion } from './models/rank-list-policy-version.model';
import { RankListPolicyCategory } from './models/rank-list-policy-category.model';
import { RankListTieBreakRule } from './models/rank-list-tie-break-rule.model';
import { RankListBatch } from './models/rank-list-batch.model';
import { RankList } from './models/rank-list.model';
import { RankListEntry } from './models/rank-list-entry.model';
import { RankListExclusion } from './models/rank-list-exclusion.model';
import { RankListPublication } from './models/rank-list-publication.model';
import { RankListAdjustmentRequest } from './models/rank-list-adjustment-request.model';
import { RankListStatusHistory } from './models/rank-list-status-history.model';
import { RankListSortingService } from './rank-list-sorting.service';
import { RankListPolicyService } from './rank-list-policy.service';
import { RankListsService } from './rank-lists.service';
import { RankListsController } from './rank-lists.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      AdmissionType,
      AdmissionCycle,
      AcademicYear,
      Course,
      College,
      CollegeCourse,
      ReservationCategory,
      ApplicationOptionPreference,
      ApplicationCourseEvaluation,
      SeatMatrix,
      RankListPolicySet,
      RankListPolicyVersion,
      RankListPolicyCategory,
      RankListTieBreakRule,
      RankListBatch,
      RankList,
      RankListEntry,
      RankListExclusion,
      RankListPublication,
      RankListAdjustmentRequest,
      RankListStatusHistory,
    ]),
  ],
  controllers: [RankListsController],
  providers: [
    RankListSortingService,
    RankListPolicyService,
    RankListsService,
  ],
  exports: [
    RankListSortingService,
    RankListPolicyService,
    RankListsService,
  ],
})
export class RankListsModule {}
