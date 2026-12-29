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

@Table({ tableName: 'allotment_run_phases', underscored: true, timestamps: false })
export class AllotmentRunPhase extends Model<AllotmentRunPhase> {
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

  @Default(0)
  @Column({ field: 'allocations_made', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  allocationsMade: number;

  @Default(0)
  @Column({ field: 'upgrades_made', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  upgradesMade: number;

  @Default(0)
  @Column({ field: 'seats_released', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  seatsReleased: number;

  @Column({ type: DataType.JSON, allowNull: true })
  diagnostics: Record<string, unknown> | null;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => AllotmentRun)
  run: AllotmentRun;
}
