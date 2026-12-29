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
import { SeatMatrixDetail } from './seat-matrix-detail.model';
import { SeatMatrixAdjustmentStatus } from './reservation-seat-matrix.enums';

@Table({ tableName: 'seat_matrix_adjustments', underscored: true, timestamps: true })
export class SeatMatrixAdjustment extends Model<SeatMatrixAdjustment> {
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

  @ForeignKey(() => SeatMatrixDetail)
  @Column({ field: 'seat_matrix_detail_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  seatMatrixDetailId: number;

  @Column({ field: 'previous_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  previousCount: number;

  @Column({ field: 'new_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  newCount: number;

  @Column({ field: 'adjustment_reason', type: DataType.TEXT, allowNull: false })
  adjustmentReason: string;

  @Column({ field: 'supporting_order_reference', type: DataType.STRING(200), allowNull: false })
  supportingOrderReference: string;

  @Default(SeatMatrixAdjustmentStatus.PENDING)
  @Column({
    type: DataType.ENUM(...Object.values(SeatMatrixAdjustmentStatus)),
    allowNull: false,
  })
  status: SeatMatrixAdjustmentStatus;

  @Column({ field: 'requested_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  requestedBy: number;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'decision_remarks', type: DataType.TEXT, allowNull: true })
  decisionRemarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SeatMatrix)
  seatMatrix: SeatMatrix;

  @BelongsTo(() => SeatMatrixDetail)
  detail: SeatMatrixDetail;
}
