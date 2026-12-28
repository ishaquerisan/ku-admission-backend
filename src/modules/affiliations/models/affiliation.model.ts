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
import { College } from '../../colleges/models/college.model';
import { Course } from '../../courses/models/course.model';

export enum AffiliationVerificationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
}

@Table({ tableName: 'affiliations', underscored: true, timestamps: true })
export class Affiliation extends Model<Affiliation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseId: number | null;

  @Column({ type: DataType.STRING(150), allowNull: false })
  authority: string;

  @Column({ field: 'reference_number', type: DataType.STRING(120), allowNull: false })
  referenceNumber: string;

  @Column({ field: 'approval_date', type: DataType.DATEONLY, allowNull: false })
  approvalDate: string;

  @Column({ field: 'valid_from', type: DataType.DATEONLY, allowNull: false })
  validFrom: string;

  @Column({ field: 'valid_to', type: DataType.DATEONLY, allowNull: false })
  validTo: string;

  @Column({ field: 'document_reference', type: DataType.STRING(255), allowNull: true })
  documentReference: string | null;

  @Default(AffiliationVerificationStatus.PENDING)
  @Column({
    field: 'verification_status',
    type: DataType.ENUM(...Object.values(AffiliationVerificationStatus)),
    allowNull: false,
  })
  verificationStatus: AffiliationVerificationStatus;

  @Column({ field: 'verified_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  verifiedBy: number | null;

  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: true })
  verifiedAt: Date | null;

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

  @BelongsTo(() => College)
  college: College;

  @BelongsTo(() => Course)
  course: Course | null;
}
