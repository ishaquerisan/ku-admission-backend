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
import { ProgrammeCategory } from './programme-category.model';

export enum ProgrammeLevel {
  UG = 'UG',
  PG = 'PG',
  INTEGRATED = 'INTEGRATED',
  DIPLOMA = 'DIPLOMA',
}

export enum CourseStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ARCHIVED = 'ARCHIVED',
}

@Table({ tableName: 'courses', underscored: true, timestamps: true })
export class Course extends Model<Course> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'programme_code', type: DataType.STRING(40), allowNull: false })
  programmeCode: string;

  @Column({ field: 'programme_name', type: DataType.STRING(220), allowNull: false })
  programmeName: string;

  @Column({ field: 'short_name', type: DataType.STRING(80), allowNull: true })
  shortName: string | null;

  @Default(ProgrammeLevel.UG)
  @Column({ field: 'programme_level', type: DataType.ENUM(...Object.values(ProgrammeLevel)), allowNull: false })
  programmeLevel: ProgrammeLevel;

  @ForeignKey(() => ProgrammeCategory)
  @Column({ field: 'programme_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  programmeCategoryId: number;

  @Column({ field: 'faculty_group', type: DataType.STRING(120), allowNull: true })
  facultyGroup: string | null;

  @Default(4)
  @Column({ field: 'duration_years', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  durationYears: number;

  @Default(8)
  @Column({ field: 'duration_semesters', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  durationSemesters: number;

  @Column({ field: 'award_title', type: DataType.STRING(150), allowNull: true })
  awardTitle: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(true)
  @Column({ field: 'default_cap_participation', type: DataType.BOOLEAN, allowNull: false })
  defaultCapParticipation: boolean;

  @Default('CAP')
  @Column({ field: 'admission_route_type', type: DataType.STRING(60), allowNull: false })
  admissionRouteType: string;

  @Default(true)
  @Column({ field: 'eligibility_profile_required', type: DataType.BOOLEAN, allowNull: false })
  eligibilityProfileRequired: boolean;

  @Default(false)
  @Column({ field: 'subject_specific_index_required', type: DataType.BOOLEAN, allowNull: false })
  subjectSpecificIndexRequired: boolean;

  @Default(false)
  @Column({ field: 'is_language_programme', type: DataType.BOOLEAN, allowNull: false })
  isLanguageProgramme: boolean;

  @Default(false)
  @Column({ field: 'is_professional_programme', type: DataType.BOOLEAN, allowNull: false })
  isProfessionalProgramme: boolean;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Default(CourseStatus.ACTIVE)
  @Column({ type: DataType.ENUM(...Object.values(CourseStatus)), allowNull: false })
  status: CourseStatus;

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

  @BelongsTo(() => ProgrammeCategory)
  programmeCategory: ProgrammeCategory;
}
