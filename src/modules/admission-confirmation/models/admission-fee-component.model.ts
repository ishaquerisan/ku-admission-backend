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
import { AdmissionFeeSchedule } from './admission-fee-schedule.model';
import { FeeCollectorType } from './admission-confirmation.enums';

@Table({ tableName: 'admission_fee_components', underscored: true, timestamps: true })
export class AdmissionFeeComponent extends Model<AdmissionFeeComponent> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionFeeSchedule)
  @Column({ field: 'fee_schedule_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  feeScheduleId: number;

  @Column({ field: 'component_code', type: DataType.STRING(60), allowNull: false })
  componentCode: string;

  @Column({ field: 'component_name', type: DataType.STRING(180), allowNull: false })
  componentName: string;

  @Default(FeeCollectorType.UNIVERSITY)
  @Column({
    field: 'collected_by',
    type: DataType.ENUM(...Object.values(FeeCollectorType)),
    allowNull: false,
  })
  collectedBy: FeeCollectorType;

  @Column({ field: 'amount_inr', type: DataType.DECIMAL(12, 2), allowNull: false })
  amountInr: string;

  @Default(false)
  @Column({ field: 'is_refundable', type: DataType.BOOLEAN, allowNull: false })
  isRefundable: boolean;

  @Default(true)
  @Column({ field: 'is_mandatory', type: DataType.BOOLEAN, allowNull: false })
  isMandatory: boolean;

  @Default(1)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionFeeSchedule)
  feeSchedule: AdmissionFeeSchedule;
}
