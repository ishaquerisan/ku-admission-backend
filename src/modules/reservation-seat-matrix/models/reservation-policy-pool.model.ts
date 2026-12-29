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
import { ReservationPolicyVersion } from './reservation-policy-version.model';
import { ReservationPoolAllocation } from './reservation-pool-allocation.model';
import {
  PoolCalculationBase,
  PoolSeatScope,
  PoolType,
} from './reservation-seat-matrix.enums';

@Table({ tableName: 'reservation_policy_pools', underscored: true, timestamps: true })
export class ReservationPolicyPool extends Model<ReservationPolicyPool> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ReservationPolicyVersion)
  @Column({ field: 'reservation_policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationPolicyVersionId: number;

  @Column({ field: 'pool_code', type: DataType.STRING(50), allowNull: false })
  poolCode: string;

  @Column({ field: 'pool_name', type: DataType.STRING(150), allowNull: false })
  poolName: string;

  @Column({ field: 'pool_type', type: DataType.ENUM(...Object.values(PoolType)), allowNull: false })
  poolType: PoolType;

  @Default(PoolSeatScope.WITHIN_SANCTIONED)
  @Column({ field: 'seat_scope', type: DataType.ENUM(...Object.values(PoolSeatScope)), allowNull: false })
  seatScope: PoolSeatScope;

  @Default(PoolCalculationBase.SANCTIONED_INTAKE)
  @Column({
    field: 'base_calculation_scope',
    type: DataType.ENUM(...Object.values(PoolCalculationBase)),
    allowNull: false,
  })
  baseCalculationScope: PoolCalculationBase;

  @Column({ field: 'base_percentage', type: DataType.DECIMAL(8, 4), allowNull: true })
  basePercentage: string | null;

  @Column({ field: 'fixed_seat_count', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  fixedSeatCount: number | null;

  @Default(1)
  @Column({ type: DataType.INTEGER, allowNull: false })
  sequence: number;

  @Default(false)
  @Column({ field: 'is_additional', type: DataType.BOOLEAN, allowNull: false })
  isAdditional: boolean;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicyVersion)
  policyVersion: ReservationPolicyVersion;

  @HasMany(() => ReservationPoolAllocation)
  allocations: ReservationPoolAllocation[];
}
