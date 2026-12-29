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
import { AllotmentRun } from './allotment-run.model';
import { SeatMovementEventType } from './allotment.enums';

@Table({ tableName: 'seat_pool_movements', underscored: true, timestamps: false })
export class SeatPoolMovement extends Model<SeatPoolMovement> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => AllotmentRun)
  @Column({ field: 'allotment_run_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allotmentRunId: number;

  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  iteration: number;

  @Column({ field: 'phase_code', type: DataType.STRING(60), allowNull: false })
  phaseCode: string;

  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @Column({ field: 'pool_key', type: DataType.STRING(120), allowNull: false })
  poolKey: string;

  @Column({
    field: 'event_type',
    type: DataType.ENUM(...Object.values(SeatMovementEventType)),
    allowNull: false,
  })
  eventType: SeatMovementEventType;

  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  applicationId: number | null;

  @Column({ field: 'available_before', type: DataType.INTEGER, allowNull: false })
  availableBefore: number;

  @Column({ field: 'available_after', type: DataType.INTEGER, allowNull: false })
  availableAfter: number;

  @Column({ field: 'reason_code', type: DataType.STRING(100), allowNull: true })
  reasonCode: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => AllotmentRun)
  run: AllotmentRun;
}
