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
} from 'sequelize-typescript';
import { User } from '../../users/models/user.model';

export enum VerificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
}

@Table({
  tableName: 'student_contact_verifications',
  underscored: true,
  timestamps: false,
})
export class StudentContactVerification extends Model<StudentContactVerification> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @Column({
    type: DataType.ENUM(...Object.values(VerificationChannel)),
    allowNull: false,
  })
  channel: VerificationChannel;

  @Column({ field: 'destination_masked', type: DataType.STRING(191), allowNull: false })
  destinationMasked: string;

  @Column({ field: 'otp_hash', type: DataType.CHAR(64), allowNull: false })
  otpHash: string;

  @Column({ field: 'expires_at', type: DataType.DATE, allowNull: false })
  expiresAt: Date;

  @Default(0)
  @Column({ field: 'attempt_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  attemptCount: number;

  @Default(0)
  @Column({ field: 'resend_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  resendCount: number;

  @Default(DataType.NOW)
  @Column({ field: 'last_sent_at', type: DataType.DATE, allowNull: false })
  lastSentAt: Date;

  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: true })
  verifiedAt: Date | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => User)
  user: User;
}
