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
import { StudentAllotment } from '../../allotment/models/student-allotment.model';
import { Application } from '../../applications/models/application.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { College } from '../../colleges/models/college.model';
import { StudentFeeAssessment } from './student-fee-assessment.model';
import { AdmissionPaymentTransaction } from './admission-payment-transaction.model';
import { StudentDocumentVerification } from './student-document-verification.model';
import { DefectMemo } from './defect-memo.model';
import { StudentJoiningEvent } from './student-joining-event.model';
import { AdmissionStatusHistory } from './admission-status-history.model';
import {
  AdmissionPaymentStatus,
  AllotmentResponseStatus,
  CollegeReportingStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
} from './admission-confirmation.enums';

@Table({ tableName: 'admission_confirmations', underscored: true, timestamps: true })
export class AdmissionConfirmation extends Model<AdmissionConfirmation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @ForeignKey(() => StudentAllotment)
  @Column({ field: 'student_allotment_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  studentAllotmentId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @Unique
  @Column({ field: 'acceptance_reference', type: DataType.STRING(80), allowNull: true })
  acceptanceReference: string | null;

  @Default(AllotmentResponseStatus.PENDING)
  @Column({
    field: 'response_status',
    type: DataType.ENUM(...Object.values(AllotmentResponseStatus)),
    allowNull: false,
  })
  responseStatus: AllotmentResponseStatus;

  @Column({ field: 'responded_at', type: DataType.DATE, allowNull: true })
  respondedAt: Date | null;

  @Column({ field: 'response_remarks', type: DataType.TEXT, allowNull: true })
  responseRemarks: string | null;

  @Default(AdmissionPaymentStatus.NOT_STARTED)
  @Column({
    field: 'payment_status',
    type: DataType.ENUM(...Object.values(AdmissionPaymentStatus)),
    allowNull: false,
  })
  paymentStatus: AdmissionPaymentStatus;

  @Default(CollegeReportingStatus.NOT_REPORTED)
  @Column({
    field: 'reporting_status',
    type: DataType.ENUM(...Object.values(CollegeReportingStatus)),
    allowNull: false,
  })
  reportingStatus: CollegeReportingStatus;

  @Column({ field: 'reported_at', type: DataType.DATE, allowNull: true })
  reportedAt: Date | null;

  @Column({ field: 'reported_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reportedBy: number | null;

  @Column({ field: 'reporting_method', type: DataType.STRING(60), allowNull: true })
  reportingMethod: string | null;

  @Column({ field: 'reporting_remarks', type: DataType.TEXT, allowNull: true })
  reportingRemarks: string | null;

  @Default(OverallDocumentVerificationStatus.NOT_STARTED)
  @Column({
    field: 'document_verification_status',
    type: DataType.ENUM(...Object.values(OverallDocumentVerificationStatus)),
    allowNull: false,
  })
  documentVerificationStatus: OverallDocumentVerificationStatus;

  @Default(JoiningStatus.NOT_JOINED)
  @Column({
    field: 'joining_status',
    type: DataType.ENUM(...Object.values(JoiningStatus)),
    allowNull: false,
  })
  joiningStatus: JoiningStatus;

  @Default('AWAITING_STUDENT_ACCEPTANCE')
  @Column({ field: 'overall_status', type: DataType.STRING(60), allowNull: false })
  overallStatus: string;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => StudentAllotment)
  studentAllotment: StudentAllotment;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => College)
  college: College;

  @HasMany(() => StudentFeeAssessment)
  feeAssessments: StudentFeeAssessment[];

  @HasMany(() => AdmissionPaymentTransaction)
  transactions: AdmissionPaymentTransaction[];

  @HasMany(() => StudentDocumentVerification)
  documentVerifications: StudentDocumentVerification[];

  @HasMany(() => DefectMemo)
  defectMemos: DefectMemo[];

  @HasMany(() => StudentJoiningEvent)
  joiningEvents: StudentJoiningEvent[];

  @HasMany(() => AdmissionStatusHistory)
  statusHistory: AdmissionStatusHistory[];
}
