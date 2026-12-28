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
import { Application } from './application.model';

export enum PaymentGatewayMode {
  DUMMY = 'DUMMY',
  SANDBOX = 'SANDBOX',
  LIVE = 'LIVE',
}

export enum PaymentMethodType {
  UPI = 'UPI',
  NET_BANKING = 'NET_BANKING',
  DEBIT_CARD = 'DEBIT_CARD',
  CREDIT_CARD = 'CREDIT_CARD',
}

export enum PaymentTransactionStatus {
  INITIATED = 'INITIATED',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

@Table({ tableName: 'application_payments', underscored: true, timestamps: true })
export class ApplicationPayment extends Model<ApplicationPayment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @Column({ field: 'student_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  studentUserId: number;

  @Default('SBI_EPAY')
  @Column({ field: 'gateway_provider', type: DataType.STRING(40), allowNull: false })
  gatewayProvider: string;

  @Default(PaymentGatewayMode.DUMMY)
  @Column({
    field: 'gateway_mode',
    type: DataType.ENUM(...Object.values(PaymentGatewayMode)),
    allowNull: false,
  })
  gatewayMode: PaymentGatewayMode;

  @Unique
  @Column({ field: 'merchant_order_no', type: DataType.STRING(80), allowNull: false })
  merchantOrderNo: string;

  @Column({ field: 'bank_reference_no', type: DataType.STRING(80), allowNull: true })
  bankReferenceNo: string | null;

  @Column({
    field: 'payment_method',
    type: DataType.ENUM(...Object.values(PaymentMethodType)),
    allowNull: false,
  })
  paymentMethod: PaymentMethodType;

  @Column({ field: 'payment_channel_detail', type: DataType.STRING(120), allowNull: true })
  paymentChannelDetail: string | null;

  @Default('GENERAL')
  @Column({ field: 'fee_category', type: DataType.STRING(40), allowNull: false })
  feeCategory: string;

  @Column({ field: 'amount_inr', type: DataType.DECIMAL(10, 2), allowNull: false })
  amountInr: string;

  @Default('INR')
  @Column({ type: DataType.STRING(8), allowNull: false })
  currency: string;

  @Default(PaymentTransactionStatus.INITIATED)
  @Column({
    type: DataType.ENUM(...Object.values(PaymentTransactionStatus)),
    allowNull: false,
  })
  status: PaymentTransactionStatus;

  @Column({ field: 'gateway_status_code', type: DataType.STRING(40), allowNull: true })
  gatewayStatusCode: string | null;

  @Column({ field: 'gateway_status_message', type: DataType.STRING(255), allowNull: true })
  gatewayStatusMessage: string | null;

  @Unique
  @Column({ field: 'receipt_number', type: DataType.STRING(80), allowNull: true })
  receiptNumber: string | null;

  @Column({ field: 'paid_at', type: DataType.DATE, allowNull: true })
  paidAt: Date | null;

  @Column({ field: 'gateway_payload', type: DataType.JSON, allowNull: true })
  gatewayPayload: Record<string, unknown> | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
