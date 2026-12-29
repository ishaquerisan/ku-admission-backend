import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionPaymentTransaction } from './admission-payment-transaction.model';

@Table({ tableName: 'admission_payment_receipts', underscored: true, timestamps: false })
export class AdmissionPaymentReceipt extends Model<AdmissionPaymentReceipt> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @ForeignKey(() => AdmissionPaymentTransaction)
  @Column({ field: 'payment_transaction_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  paymentTransactionId: number;

  @Unique
  @Column({ field: 'receipt_number', type: DataType.STRING(80), allowNull: false })
  receiptNumber: string;

  @Column({ field: 'amount_paid_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  amountPaidInr: string;

  @Default('INR')
  @Column({ type: DataType.STRING(8), allowNull: false })
  currency: string;

  @Default(DataType.NOW)
  @Column({ field: 'issued_at', type: DataType.DATE, allowNull: false })
  issuedAt: Date;

  @Column({ field: 'receipt_snapshot', type: DataType.JSON, allowNull: false })
  receiptSnapshot: Record<string, unknown>;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => AdmissionPaymentTransaction)
  transaction: AdmissionPaymentTransaction;
}
