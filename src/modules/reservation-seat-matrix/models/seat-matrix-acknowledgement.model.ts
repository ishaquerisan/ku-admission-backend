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
import { SeatMatrixAcknowledgementAction } from './reservation-seat-matrix.enums';

@Table({ tableName: 'seat_matrix_acknowledgements', underscored: true, timestamps: true })
export class SeatMatrixAcknowledgement extends Model<SeatMatrixAcknowledgement> {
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

  @Column({
    field: 'action_type',
    type: DataType.ENUM(...Object.values(SeatMatrixAcknowledgementAction)),
    allowNull: false,
  })
  actionType: SeatMatrixAcknowledgementAction;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Column({ field: 'actor_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  actorUserId: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SeatMatrix)
  seatMatrix: SeatMatrix;
}
