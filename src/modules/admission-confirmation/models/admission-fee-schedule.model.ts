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
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionFeeComponent } from './admission-fee-component.model';
import { FeeScheduleStatus } from './admission-confirmation.enums';

@Table({ tableName: 'admission_fee_schedules', underscored: true, timestamps: true })
export class AdmissionFeeSchedule extends Model<AdmissionFeeSchedule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @Unique
  @Column({ field: 'schedule_code', type: DataType.STRING(60), allowNull: false })
  scheduleCode: string;

  @Column({ field: 'schedule_name', type: DataType.STRING(200), allowNull: false })
  scheduleName: string;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'category_scope', type: DataType.STRING(60), allowNull: true })
  categoryScope: string | null;

  @Default('INR')
  @Column({ type: DataType.STRING(8), allowNull: false })
  currency: string;

  @Column({ field: 'payment_deadline', type: DataType.DATE, allowNull: true })
  paymentDeadline: Date | null;

  @Default(FeeScheduleStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(FeeScheduleStatus)),
    allowNull: false,
  })
  status: FeeScheduleStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @HasMany(() => AdmissionFeeComponent)
  components: AdmissionFeeComponent[];
}
