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
import { CourseEligibilityRule } from './course-eligibility-rule.model';
import { AcademicSubject } from '../../subjects/models/academic-subject.model';
import {
  ConditionStatus,
  EligibilityConditionOperator,
  EligibilityConditionType,
} from './course-eligibility.enums';

@Table({ tableName: 'course_eligibility_conditions', underscored: true, timestamps: true })
export class CourseEligibilityCondition extends Model<CourseEligibilityCondition> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CourseEligibilityRule)
  @Column({ field: 'eligibility_rule_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  eligibilityRuleId: number;

  @Default(1)
  @Column({ field: 'condition_group', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  conditionGroup: number;

  @Column({
    field: 'condition_type',
    type: DataType.ENUM(...Object.values(EligibilityConditionType)),
    allowNull: false,
  })
  conditionType: EligibilityConditionType;

  @Default(EligibilityConditionOperator.EQUALS)
  @Column({
    type: DataType.ENUM(...Object.values(EligibilityConditionOperator)),
    allowNull: false,
  })
  operator: EligibilityConditionOperator;

  @ForeignKey(() => AcademicSubject)
  @Column({ field: 'subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  subjectId: number | null;

  @Column({ field: 'expected_value', type: DataType.STRING(255), allowNull: true })
  expectedValue: string | null;

  @Default('AND')
  @Column({ field: 'logical_operator', type: DataType.ENUM('AND'), allowNull: false })
  logicalOperator: 'AND';

  @Column({ type: DataType.JSON, allowNull: true })
  configuration: Record<string, unknown> | null;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  sequence: number;

  @Default(ConditionStatus.ACTIVE)
  @Column({ type: DataType.ENUM(...Object.values(ConditionStatus)), allowNull: false })
  status: ConditionStatus;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => CourseEligibilityRule)
  rule: CourseEligibilityRule;

  @BelongsTo(() => AcademicSubject)
  subject: AcademicSubject | null;
}
