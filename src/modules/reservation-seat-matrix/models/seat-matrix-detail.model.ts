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
import { SeatMatrix } from './seat-matrix.model';
import { ReservationCategory } from '../../applications/models/reservation-category.model';
import { SeatType } from './reservation-seat-matrix.enums';

@Table({ tableName: 'seat_matrix_details', underscored: true, timestamps: true })
export class SeatMatrixDetail extends Model<SeatMatrixDetail> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => SeatMatrix)
  @Column({ field: 'seat_matrix_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  seatMatrixId: number;

  @Column({ field: 'pool_code', type: DataType.STRING(50), allowNull: false })
  poolCode: string;

  @Column({ field: 'pool_name', type: DataType.STRING(150), allowNull: false })
  poolName: string;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationCategoryId: number;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_subcategory_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reservationSubcategoryId: number | null;

  @Default(SeatType.REGULAR)
  @Column({ field: 'seat_type', type: DataType.ENUM(...Object.values(SeatType)), allowNull: false })
  seatType: SeatType;

  @Default(0)
  @Column({ field: 'calculation_base', type: DataType.DECIMAL(12, 4), allowNull: false })
  calculationBase: string;

  @Column({ field: 'percentage_applied', type: DataType.DECIMAL(8, 4), allowNull: true })
  percentageApplied: string | null;

  @Default(0)
  @Column({ field: 'unrounded_value', type: DataType.DECIMAL(12, 4), allowNull: false })
  unroundedValue: string;

  @Default(0)
  @Column({ field: 'allocated_seat_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  allocatedSeatCount: number;

  @Default(0)
  @Column({ field: 'rounding_adjustment', type: DataType.DECIMAL(10, 4), allowNull: false })
  roundingAdjustment: string;

  @Default(1)
  @Column({ field: 'allocation_sequence', type: DataType.INTEGER, allowNull: false })
  allocationSequence: number;

  @Column({ field: 'policy_rule_reference', type: DataType.STRING(255), allowNull: true })
  policyRuleReference: string | null;

  @Column({ type: DataType.STRING(500), allowNull: true })
  explanation: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SeatMatrix)
  seatMatrix: SeatMatrix;

  @BelongsTo(() => ReservationCategory, 'reservationCategoryId')
  category: ReservationCategory;

  @BelongsTo(() => ReservationCategory, 'reservationSubcategoryId')
  subcategory: ReservationCategory | null;
}
