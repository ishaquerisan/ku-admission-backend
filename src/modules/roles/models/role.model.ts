import {
  AutoIncrement,
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { User } from '../../users/models/user.model';
import { UserRole } from '../../users/models/user-role.model';
import { Permission } from '../../permissions/models/permission.model';
import { RolePermission } from './role-permission.model';

@Table({
  tableName: 'roles',
  underscored: true,
  timestamps: true,
})
export class Role extends Model<Role> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  name: string;

  @Unique
  @Column({ type: DataType.STRING(64), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(500), allowNull: true })
  description: string | null;

  @Default(false)
  @Column({ field: 'is_system_role', type: DataType.BOOLEAN, allowNull: false })
  isSystemRole: boolean;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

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

  @BelongsToMany(() => User, () => UserRole)
  users: User[];

  @BelongsToMany(() => Permission, () => RolePermission)
  permissions: Permission[];
}
