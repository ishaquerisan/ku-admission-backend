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
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { User } from '../../users/models/user.model';

@Table({
  tableName: 'refresh_sessions',
  underscored: true,
  timestamps: false,
})
export class RefreshSession extends Model<RefreshSession> {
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

  @Unique
  @Column({ field: 'token_hash', type: DataType.CHAR(64), allowNull: false })
  tokenHash: string;

  @Column({ field: 'expires_at', type: DataType.DATE, allowNull: false })
  expiresAt: Date;

  @Column({ field: 'revoked_at', type: DataType.DATE, allowNull: true })
  revokedAt: Date | null;

  @Column({ field: 'last_used_at', type: DataType.DATE, allowNull: true })
  lastUsedAt: Date | null;

  @Column({ field: 'ip_address', type: DataType.STRING(64), allowNull: true })
  ipAddress: string | null;

  @Column({ field: 'user_agent', type: DataType.STRING(512), allowNull: true })
  userAgent: string | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => User)
  user: User;
}
