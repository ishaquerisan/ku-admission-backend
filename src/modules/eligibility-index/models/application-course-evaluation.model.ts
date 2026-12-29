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
import { Application } from '../../applications/models/application.model';
import { Course } from '../../courses/models/course.model';
import { CalculationRuleSet } from './calculation-rule-set.model';
import { User } from '../../users/models/user.model';

export enum EvaluationMode {
  PREVIEW = 'PREVIEW',
  OFFICIAL = 'OFFICIAL',
  RECALCULATION = 'RECALCULATION',
}

export enum EligibilityStatus {
  ELIGIBLE = 'ELIGIBLE',
  NOT_ELIGIBLE = 'NOT_ELIGIBLE',
  CONDITIONALLY_ELIGIBLE = 'CONDITIONALLY_ELIGIBLE',
  REQUIRES_REVIEW = 'REQUIRES_REVIEW',
  NOT_EVALUATED = 'NOT_EVALUATED',
}

export enum CalculationStatus {
  CALCULATED = 'CALCULATED',
  NOT_ELIGIBLE = 'NOT_ELIGIBLE',
  PENDING_DATA = 'PENDING_DATA',
  REQUIRES_REVIEW = 'REQUIRES_REVIEW',
  RULE_NOT_CONFIGURED = 'RULE_NOT_CONFIGURED',
  CALCULATION_ERROR = 'CALCULATION_ERROR',
  SUPERSEDED = 'SUPERSEDED',
}

@Table({ tableName: 'application_course_evaluations', underscored: true, timestamps: true })
export class ApplicationCourseEvaluation extends Model<ApplicationCourseEvaluation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionTypeId: number | null;

  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @Column({ field: 'rule_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  ruleVersion: number;

  @Default(EvaluationMode.OFFICIAL)
  @Column({ field: 'evaluation_mode', type: DataType.ENUM(...Object.values(EvaluationMode)), allowNull: false })
  evaluationMode: EvaluationMode;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @Column({ field: 'eligibility_status', type: DataType.ENUM(...Object.values(EligibilityStatus)), allowNull: false })
  eligibilityStatus: EligibilityStatus;

  @Column({ field: 'calculation_status', type: DataType.ENUM(...Object.values(CalculationStatus)), allowNull: false })
  calculationStatus: CalculationStatus;

  @Column({ field: 'base_index_mark', type: DataType.DECIMAL(12, 4), allowNull: true })
  baseIndexMark: number | null;

  @Default(0)
  @Column({ field: 'total_weightage', type: DataType.DECIMAL(10, 4), allowNull: false })
  totalWeightage: number;

  @Default(0)
  @Column({ field: 'attempt_deduction', type: DataType.DECIMAL(10, 4), allowNull: false })
  attemptDeduction: number;

  @Default(0)
  @Column({ field: 'other_adjustments', type: DataType.DECIMAL(10, 4), allowNull: false })
  otherAdjustments: number;

  @Column({ field: 'final_ranking_mark', type: DataType.DECIMAL(12, 4), allowNull: true })
  finalRankingMark: number | null;

  @Column({ field: 'supersedes_evaluation_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  supersedesEvaluationId: number | null;

  @ForeignKey(() => User)
  @Column({ field: 'calculated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  calculatedBy: number | null;

  @Column({ field: 'input_snapshot', type: DataType.JSON, allowNull: true })
  inputSnapshot: Record<string, unknown> | null;

  @Column({ field: 'result_snapshot', type: DataType.JSON, allowNull: true })
  resultSnapshot: Record<string, unknown> | null;

  @Column({ field: 'error_code', type: DataType.STRING(60), allowNull: true })
  errorCode: string | null;

  @Column({ field: 'error_message_safe', type: DataType.STRING(500), allowNull: true })
  errorMessageSafe: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'calculation_completed_at', type: DataType.DATE, allowNull: false })
  calculationCompletedAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => Course)
  course: Course;

  @BelongsTo(() => CalculationRuleSet)
  ruleSet: CalculationRuleSet;

  @BelongsTo(() => User)
  calculator: User | null;
}
