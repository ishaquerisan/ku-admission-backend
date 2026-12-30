import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { Application } from '../applications/models/application.model';
import { StudentNotification } from '../applications/models/student-notification.model';
import { SectionAdmissionMemo } from '../section-admin/models/section-admission-memo.model';
import { CollegesModule } from '../colleges/colleges.module';
import { AdmissionFeeSchedule } from './models/admission-fee-schedule.model';
import { AdmissionFeeComponent } from './models/admission-fee-component.model';
import { AdmissionConfirmation } from './models/admission-confirmation.model';
import { StudentFeeAssessment } from './models/student-fee-assessment.model';
import { AdmissionPaymentTransaction } from './models/admission-payment-transaction.model';
import { AdmissionPaymentReceipt } from './models/admission-payment-receipt.model';
import { StudentDocumentVerification } from './models/student-document-verification.model';
import { DefectMemo } from './models/defect-memo.model';
import { DefectMemoResponse } from './models/defect-memo-response.model';
import { StudentJoiningEvent } from './models/student-joining-event.model';
import { AdmissionStatusHistory } from './models/admission-status-history.model';
import { AdmissionStatusService } from './admission-status.service';
import { SbiEpayGatewayService } from './sbi-epay-gateway.service';
import { AdmissionConfirmationService } from './admission-confirmation.service';
import { AdmissionConfirmationController } from './admission-confirmation.controller';

@Module({
  imports: [
    CollegesModule,
    SequelizeModule.forFeature([
      AdmissionCycle,
      StudentAllotment,
      Application,
      StudentNotification,
      SectionAdmissionMemo,
      AdmissionFeeSchedule,
      AdmissionFeeComponent,
      AdmissionConfirmation,
      StudentFeeAssessment,
      AdmissionPaymentTransaction,
      AdmissionPaymentReceipt,
      StudentDocumentVerification,
      DefectMemo,
      DefectMemoResponse,
      StudentJoiningEvent,
      AdmissionStatusHistory,
    ]),
  ],
  controllers: [AdmissionConfirmationController],
  providers: [
    AdmissionStatusService,
    SbiEpayGatewayService,
    AdmissionConfirmationService,
  ],
  exports: [
    AdmissionStatusService,
    SbiEpayGatewayService,
    AdmissionConfirmationService,
  ],
})
export class AdmissionConfirmationModule {}
