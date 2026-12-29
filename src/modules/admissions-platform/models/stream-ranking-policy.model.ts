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
import { AdmissionType } from './admission-type.model';
import { AdmissionCycle } from './admission-cycle.model';
import {
  RankingGrouping,
  RankingPolicyStatus,
  RankingScoreSource,
} from './admissions-platform.enums';
import { RoundingMode } from '../../eligibility-index/models/eligibility-index.enums';

@Table({ tableName: 'stream_ranking_policies', underscored: true, timestamps: true })
export class StreamRankingPolicy extends Model<StreamRankingPolicy> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @Column({ field: 'policy_code', type: DataType.STRING(60), allowNull: false })
  policyCode: string;

  @Column({ type: DataType.STRING(180), allowNull: false })
  name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  version: number;

  @Default(RankingPolicyStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(RankingPolicyStatus)), allowNull: false })
  status: RankingPolicyStatus;

  @Default(RankingScoreSource.FINAL_INDEX_MARK)
  @Column({
    field: 'ranking_score_source',
    type: DataType.ENUM(...Object.values(RankingScoreSource)),
    allowNull: false,
  })
  rankingScoreSource: RankingScoreSource;

  @Default(RankingGrouping.COLLEGE_COURSE_WISE)
  @Column({
    field: 'ranking_grouping',
    type: DataType.ENUM(...Object.values(RankingGrouping)),
    allowNull: false,
  })
  rankingGrouping: RankingGrouping;

  @Default(true)
  @Column({ field: 'apply_weightage', type: DataType.BOOLEAN, allowNull: false })
  applyWeightage: boolean;

  @Default(true)
  @Column({ field: 'apply_attempt_deduction', type: DataType.BOOLEAN, allowNull: false })
  applyAttemptDeduction: boolean;

  @Default(4)
  @Column({ field: 'precision_scale', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  precisionScale: number;

  @Default(RoundingMode.HALF_UP)
  @Column({ field: 'rounding_mode', type: DataType.ENUM(...Object.values(RoundingMode)), allowNull: false })
  roundingMode: RoundingMode;

  @Column({ field: 'tie_break_sequence', type: DataType.JSON, allowNull: true })
  tieBreakSequence: string[] | null;

  @Column({ field: 'policy_config', type: DataType.JSON, allowNull: true })
  policyConfig: Record<string, unknown> | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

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

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle | null;
}
