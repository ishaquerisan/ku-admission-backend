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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { ReservationPolicySet } from './reservation-policy-set.model';
import { ReservationPolicyApplicability } from './reservation-policy-applicability.model';
import { ReservationPolicyPool } from './reservation-policy-pool.model';
import { ReservationConversionRule } from './reservation-conversion-rule.model';
import { AdditionalSeatRule } from './additional-seat-rule.model';
import {
  ReservationPolicyStatus,
  SeatRoundingMethod,
} from './reservation-seat-matrix.enums';

@Table({ tableName: 'reservation_policy_versions', underscored: true, timestamps: true })
export class ReservationPolicyVersion extends Model<ReservationPolicyVersion> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ReservationPolicySet)
  @Column({ field: 'reservation_policy_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationPolicySetId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Default(SeatRoundingMethod.UNCONFIGURED)
  @Column({
    field: 'rounding_method',
    type: DataType.ENUM(...Object.values(SeatRoundingMethod)),
    allowNull: false,
  })
  roundingMethod: SeatRoundingMethod;

  @Column({ field: 'rounding_config', type: DataType.JSON, allowNull: true })
  roundingConfig: Record<string, unknown> | null;

  @Column({ field: 'effective_from', type: DataType.DATEONLY, allowNull: true })
  effectiveFrom: string | null;

  @Column({ field: 'effective_to', type: DataType.DATEONLY, allowNull: true })
  effectiveTo: string | null;

  @Default(ReservationPolicyStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(ReservationPolicyStatus)),
    allowNull: false,
  })
  status: ReservationPolicyStatus;

  @Column({ field: 'source_reference', type: DataType.STRING(255), allowNull: true })
  sourceReference: string | null;

  @Column({ field: 'source_document_ref', type: DataType.STRING(255), allowNull: true })
  sourceDocumentRef: string | null;

  @Column({ field: 'policy_notes', type: DataType.TEXT, allowNull: true })
  policyNotes: string | null;

  @Column({ field: 'submitted_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  submittedBy: number | null;

  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: true })
  submittedAt: Date | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  publishedBy: number | null;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicySet)
  policySet: ReservationPolicySet;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle | null;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @HasMany(() => ReservationPolicyApplicability)
  applicabilities: ReservationPolicyApplicability[];

  @HasMany(() => ReservationPolicyPool)
  pools: ReservationPolicyPool[];

  @HasMany(() => ReservationConversionRule)
  conversionRules: ReservationConversionRule[];

  @HasMany(() => AdditionalSeatRule)
  additionalSeatRules: AdditionalSeatRule[];
}
