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
import { User } from '../../users/models/user.model';
import { College } from './college.model';

@Table({ tableName: 'user_college_assignments', underscored: true, timestamps: false })
export class UserCollegeAssignment extends Model<UserCollegeAssignment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @Default(false)
  @Column({ field: 'is_primary', type: DataType.BOOLEAN, allowNull: false })
  isPrimary: boolean;

  @Column({ field: 'assigned_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedBy: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'assigned_at', type: DataType.DATE, allowNull: false })
  assignedAt: Date;

  @Column({ field: 'revoked_at', type: DataType.DATE, allowNull: true })
  revokedAt: Date | null;

  @BelongsTo(() => User)
  user: User;

  @BelongsTo(() => College)
  college: College;
}
