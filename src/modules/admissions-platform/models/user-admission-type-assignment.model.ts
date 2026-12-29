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
import { AdmissionType } from './admission-type.model';

@Table({ tableName: 'user_admission_type_assignments', underscored: true, timestamps: false })
export class UserAdmissionTypeAssignment extends Model<UserAdmissionTypeAssignment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => User)
  @Column({ field: 'user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  userId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @Default(false)
  @Column({ field: 'can_manage', type: DataType.BOOLEAN, allowNull: false })
  canManage: boolean;

  @Column({ field: 'assigned_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  assignedBy: number | null;

  @Default(DataType.NOW)
  @Column({ field: 'assigned_at', type: DataType.DATE, allowNull: false })
  assignedAt: Date;

  @BelongsTo(() => User)
  user: User;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;
}
