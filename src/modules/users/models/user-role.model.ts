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
import { User } from './user.model';
import { Role } from '../../roles/models/role.model';

@Table({
  tableName: 'user_roles',
  underscored: true,
  timestamps: false,
})
export class UserRole extends Model<UserRole> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @ForeignKey(() => Role)
  @Column({ field: 'role_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  roleId: number;

  @Column({ field: 'assigned_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedBy: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'assigned_at', type: DataType.DATE, allowNull: false })
  assignedAt: Date;
}
