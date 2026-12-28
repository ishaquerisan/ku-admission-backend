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
import { CollegeCourse } from './college-course.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { Affiliation } from '../../affiliations/models/affiliation.model';

export enum OfferingStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DISCONTINUED = 'DISCONTINUED',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
}

export enum OfferingApprovalStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Table({ tableName: 'college_course_offerings', underscored: true, timestamps: true })
export class CollegeCourseOffering extends Model<CollegeCourseOffering> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CollegeCourse)
  @Column({ field: 'college_course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeCourseId: number;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Default(OfferingStatus.DRAFT)
  @Column({ field: 'offering_status', type: DataType.ENUM(...Object.values(OfferingStatus)), allowNull: false })
  offeringStatus: OfferingStatus;

  @Default(true)
  @Column({ field: 'cap_participation', type: DataType.BOOLEAN, allowNull: false })
  capParticipation: boolean;

  @Default(true)
  @Column({ field: 'affiliation_required', type: DataType.BOOLEAN, allowNull: false })
  affiliationRequired: boolean;

  @ForeignKey(() => Affiliation)
  @Column({ field: 'affiliation_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  affiliationId: number | null;

  @Default(OfferingApprovalStatus.PENDING)
  @Column({ field: 'approval_status', type: DataType.ENUM(...Object.values(OfferingApprovalStatus)), allowNull: false })
  approvalStatus: OfferingApprovalStatus;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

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

  @BelongsTo(() => CollegeCourse)
  collegeCourse: CollegeCourse;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @BelongsTo(() => Affiliation)
  affiliation: Affiliation | null;
}
