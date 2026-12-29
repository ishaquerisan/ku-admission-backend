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
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionConfirmation } from './admission-confirmation.model';
import { JoiningEventType } from './admission-confirmation.enums';

@Table({ tableName: 'student_joining_events', underscored: true, timestamps: false })
export class StudentJoiningEvent extends Model<StudentJoiningEvent> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionConfirmationId: number;

  @Column({
    field: 'joining_type',
    type: DataType.ENUM(...Object.values(JoiningEventType)),
    allowNull: false,
  })
  joiningType: JoiningEventType;

  @Column({ field: 'pending_conditions', type: DataType.TEXT, allowNull: true })
  pendingConditions: string | null;

  @Column({ field: 'provisional_deadline', type: DataType.DATE, allowNull: true })
  provisionalDeadline: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Column({ field: 'checklist_snapshot', type: DataType.JSON, allowNull: true })
  checklistSnapshot: Record<string, unknown> | null;

  @Column({ field: 'recorded_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  recordedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'recorded_at', type: DataType.DATE, allowNull: false })
  recordedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;
}
