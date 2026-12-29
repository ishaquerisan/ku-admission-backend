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
import { AdmissionConfirmation } from './admission-confirmation.model';
import { AdmissionFeeSchedule } from './admission-fee-schedule.model';

@Table({ tableName: 'student_fee_assessments', underscored: true, timestamps: true })
export class StudentFeeAssessment extends Model<StudentFeeAssessment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionConfirmationId: number;

  @ForeignKey(() => AdmissionFeeSchedule)
  @Column({ field: 'fee_schedule_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  feeScheduleId: number | null;

  @Default(1)
  @Column({ field: 'assessment_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  assessmentVersion: number;

  @Column({ field: 'gross_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  grossAmountInr: string;

  @Default('0.00')
  @Column({ field: 'waiver_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  waiverAmountInr: string;

  @Column({ field: 'net_payable_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  netPayableInr: string;

  @Column({ field: 'waiver_reason', type: DataType.STRING(255), allowNull: true })
  waiverReason: string | null;

  @Default('INR')
  @Column({ type: DataType.STRING(8), allowNull: false })
  currency: string;

  @Column({ field: 'due_date', type: DataType.DATE, allowNull: true })
  dueDate: Date | null;

  @Column({ field: 'component_breakdown', type: DataType.JSON, allowNull: false })
  componentBreakdown: Array<Record<string, unknown>>;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;

  @BelongsTo(() => AdmissionFeeSchedule)
  feeSchedule: AdmissionFeeSchedule | null;
}
