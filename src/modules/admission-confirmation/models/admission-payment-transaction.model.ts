import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasOne,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionConfirmation } from './admission-confirmation.model';
import { StudentFeeAssessment } from './student-fee-assessment.model';
import { AdmissionPaymentReceipt } from './admission-payment-receipt.model';
import { SbiTransactionInternalStatus } from './admission-confirmation.enums';

@Table({ tableName: 'admission_payment_transactions', underscored: true, timestamps: true })
export class AdmissionPaymentTransaction extends Model<AdmissionPaymentTransaction> {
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

  @ForeignKey(() => StudentFeeAssessment)
  @Column({ field: 'fee_assessment_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  feeAssessmentId: number;

  @Unique
  @Column({ field: 'merchant_order_no', type: DataType.STRING(80), allowNull: false })
  merchantOrderNo: string;

  @Column({ field: 'sbi_transaction_ref', type: DataType.STRING(100), allowNull: true })
  sbiTransactionRef: string | null;

  @Default('SANDBOX')
  @Column({ field: 'gateway_mode', type: DataType.ENUM('SANDBOX', 'PRODUCTION'), allowNull: false })
  gatewayMode: 'SANDBOX' | 'PRODUCTION';

  @Column({ field: 'requested_amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  requestedAmountInr: string;

  @Default('INR')
  @Column({ type: DataType.STRING(8), allowNull: false })
  currency: string;

  @Column({ field: 'raw_gateway_status', type: DataType.STRING(60), allowNull: true })
  rawGatewayStatus: string | null;

  @Default(SbiTransactionInternalStatus.INITIATED)
  @Column({
    field: 'internal_status',
    type: DataType.ENUM(...Object.values(SbiTransactionInternalStatus)),
    allowNull: false,
  })
  internalStatus: SbiTransactionInternalStatus;

  @Default(false)
  @Column({ field: 'signature_verified', type: DataType.BOOLEAN, allowNull: false })
  signatureVerified: boolean;

  @Default(false)
  @Column({ field: 'server_verified', type: DataType.BOOLEAN, allowNull: false })
  serverVerified: boolean;

  @Column({ field: 'callback_received_at', type: DataType.DATE, allowNull: true })
  callbackReceivedAt: Date | null;

  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: true })
  verifiedAt: Date | null;

  @Column({ field: 'failure_reason', type: DataType.STRING(255), allowNull: true })
  failureReason: string | null;

  @Column({ field: 'safe_gateway_meta', type: DataType.JSON, allowNull: true })
  safeGatewayMeta: Record<string, unknown> | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;

  @BelongsTo(() => StudentFeeAssessment)
  feeAssessment: StudentFeeAssessment;

  @HasOne(() => AdmissionPaymentReceipt)
  receipt: AdmissionPaymentReceipt | null;
}
