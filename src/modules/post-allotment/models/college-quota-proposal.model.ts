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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { College } from '../../colleges/models/college.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { Application } from '../../applications/models/application.model';
import { SeatMatrix } from '../../reservation-seat-matrix/models/seat-matrix.model';
import { QuotaProposalStatus } from './post-allotment.enums';

@Table({ tableName: 'college_quota_proposals', underscored: true, timestamps: true })
export class CollegeQuotaProposal extends Model<CollegeQuotaProposal> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'proposal_reference', type: DataType.STRING(80), allowNull: false })
  proposalReference: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => SeatMatrix)
  @Column({ field: 'seat_matrix_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  seatMatrixId: number | null;

  @Column({ field: 'pool_code', type: DataType.STRING(60), allowNull: false })
  poolCode: string;

  @Column({ field: 'category_code', type: DataType.STRING(60), allowNull: false })
  categoryCode: string;

  @Default('REGULAR')
  @Column({ field: 'seat_type', type: DataType.STRING(30), allowNull: false })
  seatType: string;

  @Column({ field: 'policy_order_reference', type: DataType.STRING(120), allowNull: false })
  policyOrderReference: string;

  @Default(false)
  @Column({ field: 'student_consent_recorded', type: DataType.BOOLEAN, allowNull: false })
  studentConsentRecorded: boolean;

  @Column({ field: 'evidence_reference', type: DataType.STRING(255), allowNull: true })
  evidenceReference: string | null;

  @Default(QuotaProposalStatus.SUBMITTED)
  @Column({
    type: DataType.ENUM(...Object.values(QuotaProposalStatus)),
    allowNull: false,
  })
  status: QuotaProposalStatus;

  @Column({ field: 'proposed_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  proposedBy: number;

  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: true })
  submittedAt: Date | null;

  @Column({ field: 'decided_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  decidedBy: number | null;

  @Column({ field: 'decided_at', type: DataType.DATE, allowNull: true })
  decidedAt: Date | null;

  @Column({ field: 'decision_remarks', type: DataType.TEXT, allowNull: true })
  decisionRemarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => College)
  college: College;

  @BelongsTo(() => CollegeCourseOffering)
  courseOffering: CollegeCourseOffering;

  @BelongsTo(() => Application)
  application: Application;
}
