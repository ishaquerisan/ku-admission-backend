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
import { Course } from './course.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';

export enum EligibilityProfileStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

@Table({ tableName: 'course_eligibility_profiles', underscored: true, timestamps: true })
export class CourseEligibilityProfile extends Model<CourseEligibilityProfile> {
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

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  academicYearId: number | null;

  @Default('Plus Two / Equivalent')
  @Column({ field: 'qualifying_exam_group', type: DataType.STRING(200), allowNull: false })
  qualifyingExamGroup: string;

  @Column({ field: 'accepted_board_group', type: DataType.STRING(255), allowNull: true })
  acceptedBoardGroup: string | null;

  @Column({ field: 'accepted_stream_group', type: DataType.STRING(255), allowNull: true })
  acceptedStreamGroup: string | null;

  @Default(false)
  @Column({ field: 'mandatory_subjects_enabled', type: DataType.BOOLEAN, allowNull: false })
  mandatorySubjectsEnabled: boolean;

  @Default(false)
  @Column({ field: 'minimum_aggregate_enabled', type: DataType.BOOLEAN, allowNull: false })
  minimumAggregateEnabled: boolean;

  @Column({ field: 'minimum_aggregate_value', type: DataType.DECIMAL(5, 2), allowNull: true })
  minimumAggregateValue: string | null;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Default(EligibilityProfileStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(EligibilityProfileStatus)), allowNull: false })
  status: EligibilityProfileStatus;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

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
}
