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
import { CalculationRuleSet } from './calculation-rule-set.model';

@Table({ tableName: 'attempt_deduction_rules', underscored: true, timestamps: true })
export class AttemptDeductionRule extends Model<AttemptDeductionRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @Default('10.00')
  @Column({ field: 'deduction_per_attempt', type: DataType.DECIMAL(6, 2), allowNull: false })
  deductionPerAttempt: string;

  @Default('25.00')
  @Column({ field: 'maximum_deduction', type: DataType.DECIMAL(6, 2), allowNull: false })
  maximumDeduction: string;

  @Default(true)
  @Column({ field: 'first_attempt_free', type: DataType.BOOLEAN, allowNull: false })
  firstAttemptFree: boolean;

  @Default(true)
  @Column({ field: 'exclude_betterment', type: DataType.BOOLEAN, allowNull: false })
  excludeBetterment: boolean;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;
}
