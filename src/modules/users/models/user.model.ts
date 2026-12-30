import {
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  Default,
  HasMany,
  Model,
  PrimaryKey,
  AutoIncrement,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { Role } from '../../roles/models/role.model';
import { UserRole } from './user-role.model';
import { StaffPermission } from './staff-permission.model';
import { RefreshSession } from '../../auth/models/refresh-session.model';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  LOCKED = 'LOCKED',
  PENDING = 'PENDING',
}

@Table({
  tableName: 'users',
  underscored: true,
  timestamps: true,
})
export class User extends Model<User> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ field: 'full_name', type: DataType.STRING(150), allowNull: false })
  fullName: string;

  @Unique
  @Column({ type: DataType.STRING(191), allowNull: true })
  email: string | null;

  @Unique
  @Column({ type: DataType.STRING(20), allowNull: true })
  mobile: string | null;

  @Column({ field: 'password_hash', type: DataType.STRING(255), allowNull: false })
  passwordHash: string;

  @Default(UserStatus.ACTIVE)
  @Column({
    type: DataType.ENUM(...Object.values(UserStatus)),
    allowNull: false,
  })
  status: UserStatus;

  @Column({ field: 'email_verified_at', type: DataType.DATE, allowNull: true })
  emailVerifiedAt: Date | null;

  @Column({ field: 'mobile_verified_at', type: DataType.DATE, allowNull: true })
  mobileVerifiedAt: Date | null;

  @Column({ field: 'last_login_at', type: DataType.DATE, allowNull: true })
  lastLoginAt: Date | null;

  @Column({ field: 'password_changed_at', type: DataType.DATE, allowNull: true })
  passwordChangedAt: Date | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsToMany(() => Role, () => UserRole)
  roles: Role[];

  @HasMany(() => StaffPermission)
  staffPermissions: StaffPermission[];

  @HasMany(() => RefreshSession)
  refreshSessions: RefreshSession[];
}
