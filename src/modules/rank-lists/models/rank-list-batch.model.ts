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
import { RankListPolicyVersion } from './rank-list-policy-version.model';
import { RankList } from './rank-list.model';
import { RankListExclusion } from './rank-list-exclusion.model';
import {
  RankListBatchStatus,
  RankListGenerationMode,
} from './rank-lists.enums';

@Table({ tableName: 'rank_list_batches', underscored: true, timestamps: true })
export class RankListBatch extends Model<RankListBatch> {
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

  @ForeignKey(() => RankListPolicyVersion)
  @Column({ field: 'policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  policyVersionId: number;

  @Unique
  @Column({ field: 'batch_number', type: DataType.STRING(60), allowNull: false })
  batchNumber: string;

  @Default(RankListGenerationMode.PREVIEW)
  @Column({
    field: 'generation_mode',
    type: DataType.ENUM(...Object.values(RankListGenerationMode)),
    allowNull: false,
  })
  generationMode: RankListGenerationMode;

  @Default(RankListBatchStatus.QUEUED)
  @Column({
    type: DataType.ENUM(...Object.values(RankListBatchStatus)),
    allowNull: false,
  })
  status: RankListBatchStatus;

  @Default(0)
  @Column({ field: 'total_lists_generated', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalListsGenerated: number;

  @Default(0)
  @Column({ field: 'total_entries_ranked', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalEntriesRanked: number;

  @Default(0)
  @Column({ field: 'total_exclusions', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalExclusions: number;

  @Column({ field: 'validation_report', type: DataType.JSON, allowNull: true })
  validationReport: Record<string, unknown> | null;

  @Column({ field: 'error_summary', type: DataType.TEXT, allowNull: true })
  errorSummary: string | null;

  @Column({ field: 'generated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  generatedBy: number | null;

  @Column({ field: 'generated_at', type: DataType.DATE, allowNull: true })
  generatedAt: Date | null;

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

  @BelongsTo(() => RankListPolicyVersion)
  policyVersion: RankListPolicyVersion;

  @HasMany(() => RankList)
  rankLists: RankList[];

  @HasMany(() => RankListExclusion)
  exclusions: RankListExclusion[];
}
