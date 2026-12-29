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
import { AdmissionConfirmation } from './admission-confirmation.model';

@Table({ tableName: 'admission_status_history', underscored: true, timestamps: false })
export class AdmissionStatusHistory extends Model<AdmissionStatusHistory> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionConfirmationId: number;

  @Column({ type: DataType.STRING(60), allowNull: false })
  dimension: string;

  @Column({ field: 'from_status', type: DataType.STRING(60), allowNull: true })
  fromStatus: string | null;

  @Column({ field: 'to_status', type: DataType.STRING(60), allowNull: false })
  toStatus: string;

  @Column({ field: 'overall_status_after', type: DataType.STRING(60), allowNull: false })
  overallStatusAfter: string;

  @Column({ field: 'actor_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  actorUserId: number | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'changed_at', type: DataType.DATE, allowNull: false })
  changedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;
}
