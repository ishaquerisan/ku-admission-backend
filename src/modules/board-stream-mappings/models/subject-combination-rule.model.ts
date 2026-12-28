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
import { BoardStream } from './board-stream.model';
import { SubjectCombinationRuleItem } from './subject-combination-rule-item.model';

export enum CombinationRuleStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

@Table({ tableName: 'subject_combination_rules', underscored: true, timestamps: true })
export class SubjectCombinationRule extends Model<SubjectCombinationRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => BoardStream)
  @Column({ field: 'board_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  boardStreamId: number;

  @Unique
  @Column({ field: 'rule_code', type: DataType.STRING(60), allowNull: false })
  ruleCode: string;

  @Column({ field: 'rule_name', type: DataType.STRING(180), allowNull: false })
  ruleName: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(1)
  @Column({ field: 'min_subject_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  minSubjectCount: number;

  @Default(6)
  @Column({ field: 'max_subject_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  maxSubjectCount: number;

  @Default(false)
  @Column({ field: 'requires_separate_application', type: DataType.BOOLEAN, allowNull: false })
  requiresSeparateApplication: boolean;

  @Column({ field: 'effective_exam_year_from', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  effectiveExamYearFrom: number | null;

  @Column({ field: 'effective_exam_year_to', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  effectiveExamYearTo: number | null;

  @Default(CombinationRuleStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(CombinationRuleStatus)), allowNull: false })
  status: CombinationRuleStatus;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => BoardStream)
  boardStream: BoardStream;

  @HasMany(() => SubjectCombinationRuleItem)
  items: SubjectCombinationRuleItem[];
}
