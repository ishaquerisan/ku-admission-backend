import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AllotmentRound } from './allotment-round.model';
import { AllotmentRun } from './allotment-run.model';
import { Application } from '../../applications/models/application.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { StudentAllotmentStatus } from './allotment.enums';

@Table({ tableName: 'student_allotments', underscored: true, timestamps: true })
export class StudentAllotment extends Model<StudentAllotment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AllotmentRound)
  @Column({ field: 'allotment_round_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allotmentRoundId: number;

  @ForeignKey(() => AllotmentRun)
  @Column({ field: 'allotment_run_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allotmentRunId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @Column({ field: 'pool_code', type: DataType.STRING(60), allowNull: false })
  poolCode: string;

  @Column({ field: 'category_code', type: DataType.STRING(60), allowNull: false })
  categoryCode: string;

  @Default('REGULAR')
  @Column({ field: 'seat_type', type: DataType.STRING(30), allowNull: false })
  seatType: string;

  @Column({ field: 'allotted_priority', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  allottedPriority: number;

  @Column({ field: 'rank_used', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  rankUsed: number;

  @Default(StudentAllotmentStatus.ACTIVE)
  @Column({
    type: DataType.ENUM(...Object.values(StudentAllotmentStatus)),
    allowNull: false,
  })
  status: StudentAllotmentStatus;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @Default(DataType.NOW)
  @Column({ field: 'allotted_at', type: DataType.DATE, allowNull: false })
  allottedAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AllotmentRound)
  round: AllotmentRound;

  @BelongsTo(() => AllotmentRun)
  run: AllotmentRun;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering;
}
