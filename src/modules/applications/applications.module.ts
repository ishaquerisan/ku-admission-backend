import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Application } from './models/application.model';
import { ApplicationWindowConfig } from './models/application-window-config.model';
import { ApplicationAcademicRecord } from './models/application-academic-record.model';
import { ApplicationSubjectMark } from './models/application-subject-mark.model';
import { ApplicationClaim } from './models/application-claim.model';
import { ApplicationDocument } from './models/application-document.model';
import { ApplicationDeclaration } from './models/application-declaration.model';
import { ApplicationStatusHistory } from './models/application-status-history.model';
import { StudentNotification } from './models/student-notification.model';
import { ReservationCategory } from './models/reservation-category.model';
import { ApplicationOptionPreference } from './models/application-option-preference.model';
import { ApplicationPayment } from './models/application-payment.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { ExaminationScheme } from '../education-boards/models/examination-scheme.model';
import { BoardStream } from '../board-stream-mappings/models/board-stream.model';
import { BoardStreamSubject } from '../board-stream-mappings/models/board-stream-subject.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { ApplicationCourseEvaluation } from '../eligibility-index/models/application-course-evaluation.model';
import { StudentProfilesModule } from '../student-profiles/student-profiles.module';
import { UploadsModule } from '../uploads/uploads.module';
import { EligibilityIndexModule } from '../eligibility-index/eligibility-index.module';
import { ApplicationsCompletenessService } from './applications-completeness.service';
import { ApplicationsService } from './applications.service';
import { ApplicationsController } from './applications.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Application,
      ApplicationWindowConfig,
      ApplicationAcademicRecord,
      ApplicationSubjectMark,
      ApplicationClaim,
      ApplicationDocument,
      ApplicationDeclaration,
      ApplicationStatusHistory,
      StudentNotification,
      ReservationCategory,
      ApplicationOptionPreference,
      ApplicationPayment,
      StudentProfile,
      AcademicYear,
      EducationBoard,
      ExaminationScheme,
      BoardStream,
      BoardStreamSubject,
      AcademicStream,
      CollegeCourse,
      College,
      Course,
      ApplicationCourseEvaluation,
    ]),
    StudentProfilesModule,
    UploadsModule,
    EligibilityIndexModule,
  ],
  controllers: [ApplicationsController],
  providers: [ApplicationsCompletenessService, ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
