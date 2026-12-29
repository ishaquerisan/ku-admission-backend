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
import { AdmissionConfirmation } from '../../admission-confirmation/models/admission-confirmation.model';
import { Application } from '../../applications/models/application.model';
import { College } from '../../colleges/models/college.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { TransferCertificateStatus } from './college-operations.enums';

@Table({ tableName: 'transfer_certificates', underscored: true, timestamps: true })
export class TransferCertificate extends Model<TransferCertificate> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'tc_number', type: DataType.STRING(80), allowNull: false })
  tcNumber: string;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionConfirmationId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseOfferingId: number | null;

  @Column({ field: 'issue_date', type: DataType.DATEONLY, allowNull: false })
  issueDate: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Default('KU-TC-V1')
  @Column({ field: 'template_version', type: DataType.STRING(40), allowNull: false })
  templateVersion: string;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'supersedes_tc_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  supersedesTcId: number | null;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @Default(TransferCertificateStatus.ISSUED)
  @Column({
    type: DataType.ENUM(...Object.values(TransferCertificateStatus)),
    allowNull: false,
  })
  status: TransferCertificateStatus;

  @Column({ field: 'issued_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  issuedBy: number;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Column({ field: 'student_snapshot_json', type: DataType.JSON, allowNull: true })
  studentSnapshotJson: Record<string, unknown> | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => College)
  college: College;
}
