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
import { AdmissionPaymentTransaction } from '../../admission-confirmation/models/admission-payment-transaction.model';
import { AdmissionConfirmation } from '../../admission-confirmation/models/admission-confirmation.model';
import { Application } from '../../applications/models/application.model';
import { ApplicationPayment } from '../../applications/models/application-payment.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { RefundProcessingMode, RefundRequestStatus } from './section-admin.enums';

@Table({ tableName: 'admission_refund_requests', underscored: true, timestamps: true })
export class AdmissionRefundRequest extends Model<AdmissionRefundRequest> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'refund_reference', type: DataType.STRING(80), allowNull: false })
  refundReference: string;

  @ForeignKey(() => AdmissionPaymentTransaction)
  @Column({ field: 'payment_transaction_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  paymentTransactionId: number | null;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionConfirmationId: number | null;

  @Default('UNIVERSITY_ADMISSION_FEE')
  @Column({ field: 'payment_source_type', type: DataType.STRING(40), allowNull: false })
  paymentSourceType: string;

  @ForeignKey(() => ApplicationPayment)
  @Column({ field: 'application_payment_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  applicationPaymentId: number | null;

  @Column({ field: 'payment_label', type: DataType.STRING(180), allowNull: true })
  paymentLabel: string | null;

  @Column({ field: 'bank_account_holder', type: DataType.STRING(150), allowNull: true })
  bankAccountHolder: string | null;

  @Column({ field: 'bank_name', type: DataType.STRING(150), allowNull: true })
  bankName: string | null;

  @Column({ field: 'bank_account_number', type: DataType.STRING(60), allowNull: true })
  bankAccountNumber: string | null;

  @Column({ field: 'bank_ifsc_code', type: DataType.STRING(20), allowNull: true })
  bankIfscCode: string | null;

  @Column({ field: 'bank_branch', type: DataType.STRING(150), allowNull: true })
  bankBranch: string | null;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @Column({ field: 'paid_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  paidAmountInr: string;

  @Column({ field: 'requested_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  requestedAmountInr: string;

  @Column({ field: 'approved_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: true })
  approvedAmountInr: string | null;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Column({ field: 'policy_reference', type: DataType.STRING(120), allowNull: true })
  policyReference: string | null;

  @Default(RefundProcessingMode.MANUAL_FINANCE)
  @Column({
    field: 'processing_mode',
    type: DataType.ENUM(...Object.values(RefundProcessingMode)),
    allowNull: false,
  })
  processingMode: RefundProcessingMode;

  @Column({ field: 'finance_or_gateway_reference', type: DataType.STRING(120), allowNull: true })
  financeOrGatewayReference: string | null;

  @Default(RefundRequestStatus.REQUESTED)
  @Column({
    type: DataType.ENUM(...Object.values(RefundRequestStatus)),
    allowNull: false,
  })
  status: RefundRequestStatus;

  @Column({ field: 'requested_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  requestedBy: number;

  @Column({ field: 'reviewed_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reviewedBy: number | null;

  @Column({ field: 'reviewed_at', type: DataType.DATE, allowNull: true })
  reviewedAt: Date | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'reconciled_at', type: DataType.DATE, allowNull: true })
  reconciledAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionPaymentTransaction)
  paymentTransaction: AdmissionPaymentTransaction;

  @BelongsTo(() => ApplicationPayment)
  applicationPayment: ApplicationPayment;

  @BelongsTo(() => Application)
  application: Application;
}
