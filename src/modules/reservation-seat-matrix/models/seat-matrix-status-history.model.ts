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
} from 'sequelize-typescript';
import { SeatMatrix } from './seat-matrix.model';

@Table({ tableName: 'seat_matrix_status_history', underscored: true, timestamps: false })
export class SeatMatrixStatusHistory extends Model<SeatMatrixStatusHistory> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => SeatMatrix)
  @Column({ field: 'seat_matrix_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  seatMatrixId: number;

  @Column({ field: 'from_status', type: DataType.STRING(60), allowNull: true })
  fromStatus: string | null;

  @Column({ field: 'to_status', type: DataType.STRING(60), allowNull: false })
  toStatus: string;

  @Column({ field: 'actor_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  actorUserId: number | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'changed_at', type: DataType.DATE, allowNull: false })
  changedAt: Date;

  @BelongsTo(() => SeatMatrix)
  seatMatrix: SeatMatrix;
}
