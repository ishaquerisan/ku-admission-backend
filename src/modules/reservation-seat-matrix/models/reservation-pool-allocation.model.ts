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
import { ReservationPolicyPool } from './reservation-policy-pool.model';
import { ReservationCategory } from '../../applications/models/reservation-category.model';
import {
  AllocationMethod,
  AllocationPercentageBase,
} from './reservation-seat-matrix.enums';

@Table({ tableName: 'reservation_pool_allocations', underscored: true, timestamps: true })
export class ReservationPoolAllocation extends Model<ReservationPoolAllocation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ReservationPolicyPool)
  @Column({ field: 'reservation_policy_pool_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationPolicyPoolId: number;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationCategoryId: number;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_subcategory_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reservationSubcategoryId: number | null;

  @Default(AllocationMethod.PERCENTAGE)
  @Column({
    field: 'allocation_method',
    type: DataType.ENUM(...Object.values(AllocationMethod)),
    allowNull: false,
  })
  allocationMethod: AllocationMethod;

  @Column({ field: 'allocation_value', type: DataType.DECIMAL(10, 4), allowNull: true })
  allocationValue: string | null;

  @Default(AllocationPercentageBase.SANCTIONED_INTAKE)
  @Column({
    field: 'percentage_base',
    type: DataType.ENUM(...Object.values(AllocationPercentageBase)),
    allowNull: false,
  })
  percentageBase: AllocationPercentageBase;

  @Default(1)
  @Column({ field: 'priority_order', type: DataType.INTEGER, allowNull: false })
  priorityOrder: number;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicyPool)
  pool: ReservationPolicyPool;

  @BelongsTo(() => ReservationCategory, 'reservationCategoryId')
  category: ReservationCategory;

  @BelongsTo(() => ReservationCategory, 'reservationSubcategoryId')
  subcategory: ReservationCategory | null;
}
