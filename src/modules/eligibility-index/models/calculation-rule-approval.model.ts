import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { CalculationRuleSet } from './calculation-rule-set.model';
import { User } from '../../users/models/user.model';

@Table({ tableName: 'calculation_rule_approvals', underscored: true, timestamps: false })
export class CalculationRuleApproval extends Model<CalculationRuleApproval> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @Column({ type: DataType.STRING(40), allowNull: false })
  action: string;

  @ForeignKey(() => User)
  @Column({ field: 'actor_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  actorUserId: number;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @BelongsTo(() => CalculationRuleSet)
  ruleSet: CalculationRuleSet;

  @BelongsTo(() => User)
  actor: User;
}
