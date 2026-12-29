import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { CollegesModule } from '../colleges/colleges.module';
import { AdmissionConfirmationModule } from '../admission-confirmation/admission-confirmation.module';
import { College } from '../colleges/models/college.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { Application } from '../applications/models/application.model';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { SeatMatrixDetail } from '../reservation-seat-matrix/models/seat-matrix-detail.model';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListEntry } from '../rank-lists/models/rank-list-entry.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { DefectMemo } from '../admission-confirmation/models/defect-memo.model';
import { StudentTransfer } from './models/student-transfer.model';
import { TransferCertificate } from './models/transfer-certificate.model';
import { SpotAdmissionSession } from './models/spot-admission-session.model';
import { SpotAdmissionAllocation } from './models/spot-admission-allocation.model';
import { CollegeSectionConversation } from './models/college-section-conversation.model';
import { CollegeSectionMessage } from './models/college-section-message.model';
import { CollegeVacancyService } from './college-vacancy.service';
import { CollegeOperationsService } from './college-operations.service';
import { CollegeOperationsController } from './college-operations.controller';

@Module({
  imports: [
    CollegesModule,
    AdmissionConfirmationModule,
    SequelizeModule.forFeature([
      College,
      CollegeCourseOffering,
      AdmissionCycle,
      AdmissionType,
      Application,
      SeatMatrix,
      SeatMatrixDetail,
      RankList,
      RankListEntry,
      StudentAllotment,
      AdmissionConfirmation,
      DefectMemo,
      StudentTransfer,
      TransferCertificate,
      SpotAdmissionSession,
      SpotAdmissionAllocation,
      CollegeSectionConversation,
      CollegeSectionMessage,
    ]),
  ],
  controllers: [CollegeOperationsController],
  providers: [CollegeVacancyService, CollegeOperationsService],
  exports: [CollegeVacancyService, CollegeOperationsService],
})
export class CollegeOperationsModule {}
