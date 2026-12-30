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
} from 'sequelize-typescript';
import { User } from './user.model';
import { Permission } from '../../permissions/models/permission.model';

export enum StaffPermissionEffect {
  ALLOW = 'ALLOW',
  DENY = 'DENY',
}

@Table({
  tableName: 'staff_permissions',
  underscored: true,
  timestamps: false,
})
export class StaffPermission extends Model<StaffPermission> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @ForeignKey(() => Permission)
  @Column({ field: 'permission_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  permissionId: number;

  @Default(StaffPermissionEffect.ALLOW)
  @Column({
    type: DataType.ENUM(...Object.values(StaffPermissionEffect)),
    allowNull: false,
  })
  effect: StaffPermissionEffect;

  @Column({ field: 'assigned_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedBy: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'assigned_at', type: DataType.DATE, allowNull: false })
  assignedAt: Date;

  @BelongsTo(() => User)
  user: User;

  @BelongsTo(() => Permission)
  permission: Permission;
}
