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
import { Application } from '../../applications/models/application.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { CorrectionRequestStatus } from './section-admin.enums';

@Table({ tableName: 'student_correction_requests', underscored: true, timestamps: true })
export class StudentCorrectionRequest extends Model<StudentCorrectionRequest> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'request_number', type: DataType.STRING(80), allowNull: false })
  requestNumber: string;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @Column({ field: 'field_name', type: DataType.STRING(100), allowNull: false })
  fieldName: string;

  @Column({ field: 'existing_value', type: DataType.TEXT, allowNull: true })
  existingValue: string | null;

  @Column({ field: 'requested_value', type: DataType.TEXT, allowNull: false })
  requestedValue: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  explanation: string;

  @Column({ field: 'evidence_reference', type: DataType.STRING(255), allowNull: true })
  evidenceReference: string | null;

  @Default(false)
  @Column({ field: 'affects_eligibility_or_index', type: DataType.BOOLEAN, allowNull: false })
  affectsEligibilityOrIndex: boolean;

  @Default(false)
  @Column({ field: 'recalculation_triggered', type: DataType.BOOLEAN, allowNull: false })
  recalculationTriggered: boolean;

  @Default(CorrectionRequestStatus.SUBMITTED)
  @Column({
    type: DataType.ENUM(...Object.values(CorrectionRequestStatus)),
    allowNull: false,
  })
  status: CorrectionRequestStatus;

  @Column({ field: 'requested_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  requestedBy: number;

  @Column({ field: 'assigned_staff_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedStaffId: number | null;

  @Column({ field: 'decided_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  decidedBy: number | null;

  @Column({ field: 'decided_at', type: DataType.DATE, allowNull: true })
  decidedAt: Date | null;

  @Column({ field: 'decision_remarks', type: DataType.TEXT, allowNull: true })
  decisionRemarks: string | null;

  @Column({ field: 'applied_at', type: DataType.DATE, allowNull: true })
  appliedAt: Date | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
