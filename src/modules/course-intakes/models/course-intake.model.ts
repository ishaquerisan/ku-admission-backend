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
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';

export enum CourseIntakeStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  VERIFIED = 'VERIFIED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PUBLISHED = 'PUBLISHED',
  SUPERSEDED = 'SUPERSEDED',
}

@Table({ tableName: 'course_intakes', underscored: true, timestamps: true })
export class CourseIntake extends Model<CourseIntake> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'college_course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeCourseOfferingId: number;

  @Column({ field: 'sanctioned_intake', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  sanctionedIntake: number;

  @Default(0)
  @Column({ field: 'approved_additional_intake', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  approvedAdditionalIntake: number;

  @Column({ field: 'effective_total_intake', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  effectiveTotalIntake: number;

  @Column({ field: 'approval_reference', type: DataType.STRING(150), allowNull: true })
  approvalReference: string | null;

  @Column({ field: 'approval_date', type: DataType.DATEONLY, allowNull: true })
  approvalDate: string | null;

  @Column({ field: 'additional_intake_reference', type: DataType.STRING(150), allowNull: true })
  additionalIntakeReference: string | null;

  @Default(CourseIntakeStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(CourseIntakeStatus)), allowNull: false })
  status: CourseIntakeStatus;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'supersedes_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  supersedesId: number | null;

  @Column({ field: 'submitted_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  submittedBy: number | null;

  @Column({ field: 'verified_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  verifiedBy: number | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: true })
  verifiedAt: Date | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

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

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering;
}
