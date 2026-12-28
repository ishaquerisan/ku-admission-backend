import {
  AutoIncrement,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { User } from '../../users/models/user.model';
import { Application } from './application.model';

@Table({ tableName: 'student_notifications', underscored: true, timestamps: false })
export class StudentNotification extends Model<StudentNotification> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  applicationId: number | null;

  @Column({ field: 'event_code', type: DataType.STRING(60), allowNull: false })
  eventCode: string;

  @Column({ type: DataType.STRING(180), allowNull: false })
  title: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  message: string;

  @Default(false)
  @Column({ field: 'is_read', type: DataType.BOOLEAN, allowNull: false })
  isRead: boolean;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;
}
