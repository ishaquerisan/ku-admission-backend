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
import { CalculationRuleSet } from './calculation-rule-set.model';
import { Course } from '../../courses/models/course.model';
import { AcademicStream } from '../../academic-streams/models/academic-stream.model';

export interface RequiredSubjectCondition {
  subjectCodes: string[];
  minimumMarks?: number;
  minimumPercentage?: number;
  label?: string;
}

export interface CategoryRelaxationItem {
  claimCode: string;
  passMinimumOnly?: boolean;
  percentageRelaxation?: number;
}

@Table({ tableName: 'programme_eligibility_rules', underscored: true, timestamps: true })
export class ProgrammeEligibilityRule extends Model<ProgrammeEligibilityRule> {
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

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @Column({ field: 'rule_code', type: DataType.STRING(60), allowNull: false })
  ruleCode: string;

  @Column({ field: 'rule_name', type: DataType.STRING(180), allowNull: false })
  ruleName: string;

  @ForeignKey(() => AcademicStream)
  @Column({ field: 'required_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  requiredStreamId: number | null;

  @Default(true)
  @Column({ field: 'pass_required', type: DataType.BOOLEAN, allowNull: false })
  passRequired: boolean;

  @Column({ field: 'minimum_total_marks', type: DataType.DECIMAL(8, 2), allowNull: true })
  minimumTotalMarks: string | null;

  @Column({ field: 'minimum_percentage', type: DataType.DECIMAL(5, 2), allowNull: true })
  minimumPercentage: string | null;

  @Column({ field: 'category_relaxation_config', type: DataType.JSON, allowNull: true })
  categoryRelaxationConfig: CategoryRelaxationItem[] | null;

  @Column({ field: 'required_subjects_config', type: DataType.JSON, allowNull: true })
  requiredSubjectsConfig: RequiredSubjectCondition[] | null;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Default('ACTIVE')
  @Column({ type: DataType.ENUM('ACTIVE', 'PENDING_CONFIRMATION', 'INACTIVE'), allowNull: false })
  status: 'ACTIVE' | 'PENDING_CONFIRMATION' | 'INACTIVE';

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => CalculationRuleSet)
  ruleSet: CalculationRuleSet;

  @BelongsTo(() => Course)
  course: Course;

  @BelongsTo(() => AcademicStream)
  requiredStream: AcademicStream | null;
}
