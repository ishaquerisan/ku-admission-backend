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
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { SeatMatrix } from './seat-matrix.model';
import {
  SeatMatrixBatchStatus,
  SeatMatrixGenerationMode,
} from './reservation-seat-matrix.enums';

@Table({ tableName: 'seat_matrix_batches', underscored: true, timestamps: true })
export class SeatMatrixBatch extends Model<SeatMatrixBatch> {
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

  @Unique
  @Column({ field: 'batch_number', type: DataType.STRING(60), allowNull: false })
  batchNumber: string;

  @Default(SeatMatrixGenerationMode.PREVIEW)
  @Column({
    field: 'generation_mode',
    type: DataType.ENUM(...Object.values(SeatMatrixGenerationMode)),
    allowNull: false,
  })
  generationMode: SeatMatrixGenerationMode;

  @Default(SeatMatrixBatchStatus.QUEUED)
  @Column({
    type: DataType.ENUM(...Object.values(SeatMatrixBatchStatus)),
    allowNull: false,
  })
  status: SeatMatrixBatchStatus;

  @Default(0)
  @Column({ field: 'total_offerings', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalOfferings: number;

  @Default(0)
  @Column({ field: 'generated_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  generatedCount: number;

  @Default(0)
  @Column({ field: 'needs_review_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  needsReviewCount: number;

  @Default(0)
  @Column({ field: 'failed_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  failedCount: number;

  @Column({ field: 'policy_snapshot', type: DataType.JSON, allowNull: true })
  policySnapshot: Record<string, unknown> | null;

  @Column({ field: 'started_at', type: DataType.DATE, allowNull: true })
  startedAt: Date | null;

  @Column({ field: 'completed_at', type: DataType.DATE, allowNull: true })
  completedAt: Date | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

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

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @HasMany(() => SeatMatrix)
  matrices: SeatMatrix[];
}
