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
import { EducationBoard } from '../../education-boards/models/education-board.model';
import { CourseIndexComponent } from './course-index-component.model';
import { CourseIndexRuleStatus } from './course-index.enums';
import { RoundingMode } from './eligibility-index.enums';

@Table({ tableName: 'course_index_rules', underscored: true, timestamps: true })
export class CourseIndexRule extends Model<CourseIndexRule> {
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

  @ForeignKey(() => EducationBoard)
  @Column({ field: 'board_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  boardId: number | null;

  @Column({ field: 'qualification_name', type: DataType.STRING(150), allowNull: true })
  qualificationName: string | null;

  @Column({ field: 'rule_name', type: DataType.STRING(180), allowNull: false })
  ruleName: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  version: number;

  @Default(CourseIndexRuleStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(CourseIndexRuleStatus)),
    allowNull: false,
  })
  status: CourseIndexRuleStatus;

  @Default(4)
  @Column({ field: 'precision_scale', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  precisionScale: number;

  @Default(RoundingMode.HALF_UP)
  @Column({
    field: 'rounding_mode',
    type: DataType.ENUM(...Object.values(RoundingMode)),
    allowNull: false,
  })
  roundingMode: RoundingMode;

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

  @BelongsTo(() => EducationBoard)
  board: EducationBoard | null;

  @HasMany(() => CourseIndexComponent)
  components: CourseIndexComponent[];
}
