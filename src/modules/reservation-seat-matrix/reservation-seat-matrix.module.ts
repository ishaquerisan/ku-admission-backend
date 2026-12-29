import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { ProgrammeStructure } from '../admissions-platform/models/programme-structure.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { CollegeType } from '../colleges/models/college-type.model';
import { ManagementType } from '../colleges/models/management-type.model';
import { MinorityType } from '../colleges/models/minority-type.model';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CourseIntake } from '../course-intakes/models/course-intake.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { CollegesModule } from '../colleges/colleges.module';
import { ReservationPolicySet } from './models/reservation-policy-set.model';
import { ReservationPolicyVersion } from './models/reservation-policy-version.model';
import { ReservationPolicyApplicability } from './models/reservation-policy-applicability.model';
import { ReservationPolicyPool } from './models/reservation-policy-pool.model';
import { ReservationPoolAllocation } from './models/reservation-pool-allocation.model';
import { ReservationConversionRule } from './models/reservation-conversion-rule.model';
import { AdditionalSeatRule } from './models/additional-seat-rule.model';
import { SeatMatrixBatch } from './models/seat-matrix-batch.model';
import { SeatMatrix } from './models/seat-matrix.model';
import { SeatMatrixDetail } from './models/seat-matrix-detail.model';
import { SeatMatrixAdjustment } from './models/seat-matrix-adjustment.model';
import { SeatMatrixStatusHistory } from './models/seat-matrix-status-history.model';
import { SeatMatrixAcknowledgement } from './models/seat-matrix-acknowledgement.model';
import { SeatMatrixCalculationService } from './seat-matrix-calculation.service';
import { ReservationPolicyService } from './reservation-policy.service';
import { SeatMatrixService } from './seat-matrix.service';
import { ReservationSeatMatrixController } from './reservation-seat-matrix.controller';

@Module({
  imports: [
    CollegesModule,
    SequelizeModule.forFeature([
      AdmissionType,
      AdmissionCycle,
      ProgrammeStructure,
      AcademicYear,
      CollegeType,
      ManagementType,
      MinorityType,
      Course,
      CollegeCourseOffering,
      CourseIntake,
      ReservationCategory,
      ReservationPolicySet,
      ReservationPolicyVersion,
      ReservationPolicyApplicability,
      ReservationPolicyPool,
      ReservationPoolAllocation,
      ReservationConversionRule,
      AdditionalSeatRule,
      SeatMatrixBatch,
      SeatMatrix,
      SeatMatrixDetail,
      SeatMatrixAdjustment,
      SeatMatrixStatusHistory,
      SeatMatrixAcknowledgement,
    ]),
  ],
  controllers: [ReservationSeatMatrixController],
  providers: [
    SeatMatrixCalculationService,
    ReservationPolicyService,
    SeatMatrixService,
  ],
  exports: [
    SeatMatrixCalculationService,
    ReservationPolicyService,
    SeatMatrixService,
  ],
})
export class ReservationSeatMatrixModule {}
