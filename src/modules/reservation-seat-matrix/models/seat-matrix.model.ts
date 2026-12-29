import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { SeatMatrixBatch } from './seat-matrix-batch.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { CourseIntake } from '../../course-intakes/models/course-intake.model';
import { ReservationPolicyVersion } from './reservation-policy-version.model';
import { SeatMatrixDetail } from './seat-matrix-detail.model';
import { SeatMatrixAdjustment } from './seat-matrix-adjustment.model';
import { SeatMatrixStatusHistory } from './seat-matrix-status-history.model';
import { SeatMatrixAcknowledgement } from './seat-matrix-acknowledgement.model';
import { SeatMatrixStatus } from './reservation-seat-matrix.enums';

@Table({ tableName: 'seat_matrices', underscored: true, timestamps: true })
export class SeatMatrix extends Model<SeatMatrix> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => SeatMatrixBatch)
  @Column({ field: 'seat_matrix_batch_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  seatMatrixBatchId: number | null;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @ForeignKey(() => CourseIntake)
  @Column({ field: 'course_intake_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseIntakeId: number | null;

  @Column({ field: 'intake_version', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  intakeVersion: number | null;

  @ForeignKey(() => ReservationPolicyVersion)
  @Column({ field: 'policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  policyVersionId: number | null;

  @Default(0)
  @Column({ field: 'sanctioned_intake', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  sanctionedIntake: number;

  @Default(0)
  @Column({ field: 'regular_seat_total', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  regularSeatTotal: number;

  @Default(0)
  @Column({ field: 'additional_seat_total', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  additionalSeatTotal: number;

  @Default(0)
  @Column({ field: 'grand_total', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  grandTotal: number;

  @Default(1)
  @Column({ field: 'matrix_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  matrixVersion: number;

  @Column({ field: 'supersedes_matrix_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  supersedesMatrixId: number | null;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @Default(SeatMatrixStatus.PREVIEW)
  @Column({
    type: DataType.ENUM(...Object.values(SeatMatrixStatus)),
    allowNull: false,
  })
  status: SeatMatrixStatus;

  @Column({ field: 'validation_issues', type: DataType.JSON, allowNull: true })
  validationIssues: string[] | null;

  @Column({ field: 'calculation_snapshot', type: DataType.JSON, allowNull: true })
  calculationSnapshot: Record<string, unknown> | null;

  @Default(DataType.NOW)
  @Column({ field: 'generated_at', type: DataType.DATE, allowNull: false })
  generatedAt: Date;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  publishedBy: number | null;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SeatMatrixBatch)
  batch: SeatMatrixBatch | null;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering;

  @BelongsTo(() => CourseIntake)
  courseIntake: CourseIntake | null;

  @BelongsTo(() => ReservationPolicyVersion)
  policyVersion: ReservationPolicyVersion | null;

  @HasMany(() => SeatMatrixDetail)
  details: SeatMatrixDetail[];

  @HasMany(() => SeatMatrixAdjustment)
  adjustments: SeatMatrixAdjustment[];

  @HasMany(() => SeatMatrixStatusHistory)
  statusHistory: SeatMatrixStatusHistory[];

  @HasMany(() => SeatMatrixAcknowledgement)
  acknowledgements: SeatMatrixAcknowledgement[];
}
