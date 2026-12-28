import {
  AutoIncrement,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { Role } from './role.model';
import { Permission } from '../../permissions/models/permission.model';

@Table({
  tableName: 'role_permissions',
  underscored: true,
  timestamps: false,
})
export class RolePermission extends Model<RolePermission> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => Role)
  @Column({ field: 'role_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  roleId: number;

  @ForeignKey(() => Permission)
  @Column({ field: 'permission_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  permissionId: number;

  @Column({ field: 'assigned_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedBy: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'assigned_at', type: DataType.DATE, allowNull: false })
  assignedAt: Date;
}
