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
import { Role } from '../../roles/models/role.model';
import { RolePermission } from '../../roles/models/role-permission.model';

@Table({
  tableName: 'permissions',
  underscored: true,
  timestamps: true,
})
export class Permission extends Model<Permission> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ type: DataType.STRING(120), allowNull: false })
  name: string;

  @Unique
  @Column({ type: DataType.STRING(100), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(64), allowNull: false })
  module: string;

  @Column({ type: DataType.STRING(64), allowNull: false })
  action: string;

  @Column({ type: DataType.STRING(500), allowNull: true })
  description: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsToMany(() => Role, () => RolePermission)
  roles: Role[];
}
