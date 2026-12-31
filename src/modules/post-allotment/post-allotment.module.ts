import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CollegesModule } from '../colleges/colleges.module';
import { CollegeOperationsModule } from '../college-operations/college-operations.module';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { Application } from '../applications/models/application.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { SpotAdmissionAllocation } from '../college-operations/models/spot-admission-allocation.model';
import { SpecialAdmissionRoute } from '../section-admin/models/special-admission-route.model';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListEntry } from '../rank-lists/models/rank-list-entry.model';
import { PostAllotmentCloseout } from './models/post-allotment-closeout.model';
import { CollegeQuotaProposal } from './models/college-quota-proposal.model';
import { FinalCollegeSubmission } from './models/final-college-submission.model';
import { FinalAdmissionDataset } from './models/final-admission-dataset.model';
import { FinalJoinedStudentRecord } from './models/final-joined-student-record.model';
import { PostLockAmendment } from './models/post-lock-amendment.model';
import { ExamHandoffBatch } from './models/exam-handoff-batch.model';
import { PostAllotmentService } from './post-allotment.service';
import { PostAllotmentController } from './post-allotment.controller';

@Module({
  imports: [
    CollegesModule,
    CollegeOperationsModule,
    SequelizeModule.forFeature([
      AdmissionCycle,
      AdmissionType,
      AllotmentRound,
      StudentAllotment,
      AdmissionConfirmation,
      Application,
      College,
      CollegeCourseOffering,
      SpotAdmissionAllocation,
      SpecialAdmissionRoute,
      RankList,
      RankListEntry,
      PostAllotmentCloseout,
      CollegeQuotaProposal,
      FinalCollegeSubmission,
      FinalAdmissionDataset,
      FinalJoinedStudentRecord,
      PostLockAmendment,
      ExamHandoffBatch,
    ]),
  ],
  controllers: [PostAllotmentController],
  providers: [PostAllotmentService],
  exports: [PostAllotmentService],
})
export class PostAllotmentModule {}
