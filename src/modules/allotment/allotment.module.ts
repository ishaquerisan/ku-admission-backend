import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { Application } from '../applications/models/application.model';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { ReservationConversionRule } from '../reservation-seat-matrix/models/reservation-conversion-rule.model';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListBatch } from '../rank-lists/models/rank-list-batch.model';
import { SectionAdmissionMemo } from '../section-admin/models/section-admission-memo.model';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { PreferenceListVersion } from './models/preference-list-version.model';
import { StudentPreferenceEntry } from './models/student-preference-entry.model';
import { AllotmentPolicyVersion } from './models/allotment-policy-version.model';
import { AllotmentRound } from './models/allotment-round.model';
import { AllotmentRun } from './models/allotment-run.model';
import { AllotmentRunPhase } from './models/allotment-run-phase.model';
import { AllotmentResult } from './models/allotment-result.model';
import { StudentAllotment } from './models/student-allotment.model';
import { SeatPoolMovement } from './models/seat-pool-movement.model';
import { AllotmentPublication } from './models/allotment-publication.model';
import { IgcvrAllotmentEngineService } from './igcvr-allotment-engine.service';
import { PreferenceManagementService } from './preference-management.service';
import { AllotmentService } from './allotment.service';
import { AllotmentController } from './allotment.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      AdmissionCycle,
      CollegeCourseOffering,
      Application,
      SeatMatrix,
      ReservationConversionRule,
      RankList,
      RankListBatch,
      SectionAdmissionMemo,
      AdmissionConfirmation,
      PreferenceListVersion,
      StudentPreferenceEntry,
      AllotmentPolicyVersion,
      AllotmentRound,
      AllotmentRun,
      AllotmentRunPhase,
      AllotmentResult,
      StudentAllotment,
      SeatPoolMovement,
      AllotmentPublication,
    ]),
  ],
  controllers: [AllotmentController],
  providers: [
    IgcvrAllotmentEngineService,
    PreferenceManagementService,
    AllotmentService,
  ],
  exports: [
    IgcvrAllotmentEngineService,
    PreferenceManagementService,
    AllotmentService,
  ],
})
export class AllotmentModule {}
