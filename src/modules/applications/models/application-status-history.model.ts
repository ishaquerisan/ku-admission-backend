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
import { Application } from './application.model';

@Table({ tableName: 'application_status_history', underscored: true, timestamps: false })
export class ApplicationStatusHistory extends Model<ApplicationStatusHistory> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @Column({ field: 'from_status', type: DataType.STRING(40), allowNull: true })
  fromStatus: string | null;

  @Column({ field: 'to_status', type: DataType.STRING(40), allowNull: false })
  toStatus: string;

  @Column({ field: 'reason_code', type: DataType.STRING(80), allowNull: true })
  reasonCode: string | null;

  @Column({ field: 'safe_note', type: DataType.STRING(500), allowNull: true })
  safeNote: string | null;

  @Column({ field: 'changed_by_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  changedByUserId: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'changed_at', type: DataType.DATE, allowNull: false })
  changedAt: Date;

  @Column({ field: 'correlation_id', type: DataType.STRING(64), allowNull: true })
  correlationId: string | null;

  @BelongsTo(() => Application)
  application: Application;
}
