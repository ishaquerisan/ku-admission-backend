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
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { Course } from '../../courses/models/course.model';
import { CalculationRuleSet } from './calculation-rule-set.model';
import { User } from '../../users/models/user.model';

export enum CalculationBatchStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  PARTIAL_FAILURE = 'PARTIAL_FAILURE',
  FAILED = 'FAILED',
}

@Table({ tableName: 'calculation_batches', underscored: true, timestamps: false })
export class CalculationBatch extends Model<CalculationBatch> {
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

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @Default(CalculationBatchStatus.QUEUED)
  @Column({ type: DataType.ENUM(...Object.values(CalculationBatchStatus)), allowNull: false })
  status: CalculationBatchStatus;

  @Default(0)
  @Column({ field: 'total_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalCount: number;

  @Default(0)
  @Column({ field: 'processed_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  processedCount: number;

  @Default(0)
  @Column({ field: 'success_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  successCount: number;

  @Default(0)
  @Column({ field: 'failed_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  failedCount: number;

  @Default(0)
  @Column({ field: 'review_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  reviewCount: number;

  @ForeignKey(() => User)
  @Column({ field: 'started_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  startedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'started_at', type: DataType.DATE, allowNull: false })
  startedAt: Date;

  @Column({ field: 'completed_at', type: DataType.DATE, allowNull: true })
  completedAt: Date | null;

  @Column({ field: 'failure_summary', type: DataType.TEXT, allowNull: true })
  failureSummary: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @BelongsTo(() => Course)
  course: Course;

  @BelongsTo(() => CalculationRuleSet)
  ruleSet: CalculationRuleSet;

  @BelongsTo(() => User)
  starter: User;
}
