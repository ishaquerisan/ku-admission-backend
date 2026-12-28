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
import { User } from '../../users/models/user.model';

@Table({
  tableName: 'password_reset_tokens',
  underscored: true,
  timestamps: false,
})
export class PasswordResetToken extends Model<PasswordResetToken> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @Unique
  @Column({ field: 'token_hash', type: DataType.CHAR(64), allowNull: false })
  tokenHash: string;

  @Column({ field: 'expires_at', type: DataType.DATE, allowNull: false })
  expiresAt: Date;

  @Column({ field: 'used_at', type: DataType.DATE, allowNull: true })
  usedAt: Date | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => User)
  user: User;
}
