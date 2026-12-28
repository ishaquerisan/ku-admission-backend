import {
  AutoIncrement,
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
import { CalculationRuleSet } from './calculation-rule-set.model';

@Table({ tableName: 'weightage_rules', underscored: true, timestamps: true })
export class WeightageRule extends Model<WeightageRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @Column({ field: 'claim_code', type: DataType.STRING(60), allowNull: false })
  claimCode: string;

  @Column({ type: DataType.STRING(150), allowNull: false })
  name: string;

  @Column({ field: 'bonus_marks', type: DataType.DECIMAL(6, 2), allowNull: false })
  bonusMarks: string;

  @Column({ field: 'combination_group', type: DataType.STRING(60), allowNull: true })
  combinationGroup: string | null;

  @Default(1)
  @Column({ field: 'max_in_group', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  maxInGroup: number;

  @Default(true)
  @Column({ field: 'evidence_required', type: DataType.BOOLEAN, allowNull: false })
  evidenceRequired: boolean;

  @Default('RANKING_ONLY')
  @Column({
    field: 'eligibility_effect',
    type: DataType.ENUM('RANKING_ONLY', 'ELIGIBILITY_AND_RANKING'),
    allowNull: false,
  })
  eligibilityEffect: 'RANKING_ONLY' | 'ELIGIBILITY_AND_RANKING';

  @Default(10)
  @Column({ type: DataType.INTEGER, allowNull: false })
  priority: number;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;
}
