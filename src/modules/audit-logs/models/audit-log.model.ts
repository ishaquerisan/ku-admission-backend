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

export enum AuditOutcome {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
}

@Table({
  tableName: 'audit_logs',
  underscored: true,
  timestamps: false,
})
export class AuditLog extends Model<AuditLog> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => User)
  @Column({ field: 'actor_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  actorUserId: number | null;

  @Column({ type: DataType.STRING(100), allowNull: false })
  action: string;

  @Column({ type: DataType.STRING(64), allowNull: false })
  module: string;

  @Column({ field: 'resource_type', type: DataType.STRING(64), allowNull: false })
  resourceType: string;

  @Column({ field: 'resource_public_id', type: DataType.STRING(64), allowNull: true })
  resourcePublicId: string | null;

  @Column({
    type: DataType.ENUM(...Object.values(AuditOutcome)),
    allowNull: false,
  })
  outcome: AuditOutcome;

  @Column({ type: DataType.JSON, allowNull: true })
  summary: Record<string, unknown> | null;

  @Column({ field: 'ip_address', type: DataType.STRING(64), allowNull: true })
  ipAddress: string | null;

  @Column({ field: 'user_agent', type: DataType.STRING(512), allowNull: true })
  userAgent: string | null;

  @Column({ field: 'request_id', type: DataType.STRING(64), allowNull: true })
  requestId: string | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => User)
  actor: User | null;
}
