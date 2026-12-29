import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { User } from '../users/models/user.model';
import { ApplicationCourseEvaluation } from '../eligibility-index/models/application-course-evaluation.model';
import { AdmissionType } from './models/admission-type.model';
import { ProgrammeStructure } from './models/programme-structure.model';
import { AdmissionCycle } from './models/admission-cycle.model';
import { UserAdmissionTypeAssignment } from './models/user-admission-type-assignment.model';
import { QualificationType } from './models/qualification-type.model';
import { StreamFormConfiguration } from './models/stream-form-configuration.model';
import { StreamRankingPolicy } from './models/stream-ranking-policy.model';
import { AdmissionsPlatformService } from './admissions-platform.service';
import { AdmissionsPlatformController } from './admissions-platform.controller';

@Module({
  imports: [
    SequelizeModule.forFeature([
      AdmissionType,
      ProgrammeStructure,
      AdmissionCycle,
      UserAdmissionTypeAssignment,
      QualificationType,
      StreamFormConfiguration,
      StreamRankingPolicy,
      AcademicYear,
      User,
      ApplicationCourseEvaluation,
    ]),
    AuditLogsModule,
  ],
  controllers: [AdmissionsPlatformController],
  providers: [AdmissionsPlatformService],
  exports: [AdmissionsPlatformService],
})
export class AdmissionsPlatformModule {}
