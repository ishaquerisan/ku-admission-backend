import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  HasOne,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { ProgrammeEligibilityRule } from './programme-eligibility-rule.model';
import { BoardCalculationRule } from './board-calculation-rule.model';
import { ProgrammeIndexRule } from './programme-index-rule.model';
import { WeightageRule } from './weightage-rule.model';
import { AttemptDeductionRule } from './attempt-deduction-rule.model';
import { RoundingMode, RuleSetStatus } from './eligibility-index.enums';

export { RoundingMode, RuleSetStatus };

@Table({ tableName: 'calculation_rule_sets', underscored: true, timestamps: true })
export class CalculationRuleSet extends Model<CalculationRuleSet> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Column({ field: 'rule_set_code', type: DataType.STRING(60), allowNull: false })
  ruleSetCode: string;

  @Column({ type: DataType.STRING(180), allowNull: false })
  name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Default(RuleSetStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(RuleSetStatus)), allowNull: false })
  status: RuleSetStatus;

  @Column({ field: 'effective_from', type: DataType.DATEONLY, allowNull: true })
  effectiveFrom: string | null;

  @Column({ field: 'effective_to', type: DataType.DATEONLY, allowNull: true })
  effectiveTo: string | null;

  @Default(4)
  @Column({ field: 'precision_scale', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  precisionScale: number;

  @Default(RoundingMode.HALF_UP)
  @Column({ field: 'rounding_mode', type: DataType.ENUM(...Object.values(RoundingMode)), allowNull: false })
  roundingMode: RoundingMode;

  @Default(true)
  @Column({ field: 'allow_student_preview', type: DataType.BOOLEAN, allowNull: false })
  allowStudentPreview: boolean;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  publishedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @HasMany(() => ProgrammeEligibilityRule)
  eligibilityRules: ProgrammeEligibilityRule[];

  @HasMany(() => BoardCalculationRule)
  boardRules: BoardCalculationRule[];

  @HasMany(() => ProgrammeIndexRule)
  indexRules: ProgrammeIndexRule[];

  @HasMany(() => WeightageRule)
  weightageRules: WeightageRule[];

  @HasOne(() => AttemptDeductionRule)
  attemptDeductionRule: AttemptDeductionRule | null;
}
