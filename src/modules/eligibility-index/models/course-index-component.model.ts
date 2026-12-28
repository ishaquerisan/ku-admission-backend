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
import { CourseIndexRule } from './course-index-rule.model';
import { AcademicSubject } from '../../subjects/models/academic-subject.model';
import {
  IndexComponentOperation,
  IndexComponentStatus,
  IndexComponentType,
} from './course-index.enums';

@Table({ tableName: 'course_index_components', underscored: true, timestamps: true })
export class CourseIndexComponent extends Model<CourseIndexComponent> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CourseIndexRule)
  @Column({ field: 'index_rule_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  indexRuleId: number;

  @Column({
    field: 'component_type',
    type: DataType.ENUM(...Object.values(IndexComponentType)),
    allowNull: false,
  })
  componentType: IndexComponentType;

  @ForeignKey(() => AcademicSubject)
  @Column({ field: 'subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  subjectId: number | null;

  @Default(IndexComponentOperation.ADD)
  @Column({
    type: DataType.ENUM(...Object.values(IndexComponentOperation)),
    allowNull: false,
  })
  operation: IndexComponentOperation;

  @Column({ type: DataType.DECIMAL(8, 4), allowNull: true })
  multiplier: string | null;

  @Column({ type: DataType.DECIMAL(6, 2), allowNull: true })
  percentage: string | null;

  @Column({ field: 'fixed_value', type: DataType.DECIMAL(10, 4), allowNull: true })
  fixedValue: string | null;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  sequence: number;

  @Column({ type: DataType.JSON, allowNull: true })
  configuration: Record<string, unknown> | null;

  @Default(IndexComponentStatus.ACTIVE)
  @Column({
    type: DataType.ENUM(...Object.values(IndexComponentStatus)),
    allowNull: false,
  })
  status: IndexComponentStatus;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => CourseIndexRule)
  indexRule: CourseIndexRule;

  @BelongsTo(() => AcademicSubject)
  subject: AcademicSubject | null;
}
