import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  HasOne,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { StudentProfile } from '../../student-profiles/models/student-profile.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { ApplicationAcademicRecord } from './application-academic-record.model';
import { ApplicationClaim } from './application-claim.model';
import { ApplicationDocument } from './application-document.model';
import { ApplicationStatusHistory } from './application-status-history.model';
import { ApplicationOptionPreference } from './application-option-preference.model';
import { ApplicationPayment } from './application-payment.model';

export enum ApplicationStatus {
  DRAFT = 'DRAFT',
  READY_FOR_SUBMISSION = 'READY_FOR_SUBMISSION',
  SUBMITTED = 'SUBMITTED',
  AWAITING_PAYMENT = 'AWAITING_PAYMENT',
  COMPLETED = 'COMPLETED',
  WITHDRAWN = 'WITHDRAWN',
  CANCELLED = 'CANCELLED',
}

export enum ApplicationPaymentStatus {
  NOT_REQUIRED = 'NOT_REQUIRED',
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

@Table({ tableName: 'applications', underscored: true, timestamps: true })
export class Application extends Model<Application> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'application_number', type: DataType.STRING(40), allowNull: false })
  applicationNumber: string;

  @ForeignKey(() => StudentProfile)
  @Column({ field: 'student_profile_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  studentProfileId: number;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionTypeId: number | null;

  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @Column({ field: 'application_route_code', type: DataType.STRING(60), allowNull: false })
  applicationRouteCode: string;

  @Default('PRIMARY')
  @Column({ field: 'application_variant_code', type: DataType.STRING(40), allowNull: false })
  applicationVariantCode: string;

  @Default(ApplicationStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(ApplicationStatus)),
    allowNull: false,
  })
  status: ApplicationStatus;

  @Default(ApplicationPaymentStatus.PENDING)
  @Column({
    field: 'payment_status',
    type: DataType.ENUM(...Object.values(ApplicationPaymentStatus)),
    allowNull: false,
  })
  paymentStatus: ApplicationPaymentStatus;

  @Default('personal')
  @Column({ field: 'current_step', type: DataType.STRING(40), allowNull: false })
  currentStep: string;

  @Default(0)
  @Column({ field: 'completion_percentage', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  completionPercentage: number;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  version: number;

  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: true })
  submittedAt: Date | null;

  @Column({ field: 'locked_at', type: DataType.DATE, allowNull: true })
  lockedAt: Date | null;

  @Column({ field: 'declaration_accepted_at', type: DataType.DATE, allowNull: true })
  declarationAcceptedAt: Date | null;

  @Column({ field: 'declaration_version', type: DataType.STRING(32), allowNull: true })
  declarationVersion: string | null;

  @Column({ field: 'submitted_snapshot_version', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  submittedSnapshotVersion: number | null;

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

  @BelongsTo(() => StudentProfile)
  studentProfile: StudentProfile;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @HasOne(() => ApplicationAcademicRecord)
  academicRecord: ApplicationAcademicRecord | null;

  @HasMany(() => ApplicationClaim)
  claims: ApplicationClaim[];

  @HasMany(() => ApplicationOptionPreference)
  optionPreferences: ApplicationOptionPreference[];

  @HasMany(() => ApplicationPayment)
  payments: ApplicationPayment[];

  @HasMany(() => ApplicationDocument)
  documents: ApplicationDocument[];

  @HasMany(() => ApplicationStatusHistory)
  statusHistory: ApplicationStatusHistory[];
}
