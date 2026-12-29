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
import { Course } from '../../courses/models/course.model';
import { CourseEligibilityCondition } from './course-eligibility-condition.model';
import { CourseEligibilityRuleStatus } from './course-eligibility.enums';

@Table({ tableName: 'course_eligibility_rules', underscored: true, timestamps: true })
export class CourseEligibilityRule extends Model<CourseEligibilityRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionTypeId: number | null;

  @Column({ field: 'rule_name', type: DataType.STRING(180), allowNull: false })
  ruleName: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  version: number;

  @Default(CourseEligibilityRuleStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(CourseEligibilityRuleStatus)),
    allowNull: false,
  })
  status: CourseEligibilityRuleStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Course)
  course: Course;

  @HasMany(() => CourseEligibilityCondition)
  conditions: CourseEligibilityCondition[];
}
