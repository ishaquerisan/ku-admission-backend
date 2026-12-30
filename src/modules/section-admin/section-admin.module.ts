import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { Application } from '../applications/models/application.model';
import { ApplicationPayment } from '../applications/models/application-payment.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { AdmissionPaymentTransaction } from '../admission-confirmation/models/admission-payment-transaction.model';
import { SpotAdmissionSession } from '../college-operations/models/spot-admission-session.model';
import { CollegeSectionConversation } from '../college-operations/models/college-section-conversation.model';
import { SectionProfileVerification } from './models/section-profile-verification.model';
import { StudentCorrectionRequest } from './models/student-correction-request.model';
import { AdmissionRefundRequest } from './models/admission-refund-request.model';
import { TrialRegistration } from './models/trial-registration.model';
import { SectionAdmissionMemo } from './models/section-admission-memo.model';
import { SpecialAdmissionRoute } from './models/special-admission-route.model';
import { SpecialRouteApplication } from './models/special-route-application.model';
import { SectionAdminService } from './section-admin.service';
import { SectionAdminController } from './section-admin.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      AdmissionCycle,
      AdmissionType,
      Application,
      ApplicationPayment,
      StudentProfile,
      College,
      Course,
      StudentAllotment,
      AllotmentRound,
      AdmissionConfirmation,
      AdmissionPaymentTransaction,
      SpotAdmissionSession,
      CollegeSectionConversation,
      SectionProfileVerification,
      StudentCorrectionRequest,
      AdmissionRefundRequest,
      TrialRegistration,
      SectionAdmissionMemo,
      SpecialAdmissionRoute,
      SpecialRouteApplication,
    ]),
  ],
  controllers: [SectionAdminController],
  providers: [SectionAdminService],
  exports: [SectionAdminService],
})
export class SectionAdminModule {}
