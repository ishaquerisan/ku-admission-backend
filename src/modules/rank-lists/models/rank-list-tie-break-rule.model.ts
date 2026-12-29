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
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { RankListPolicyVersion } from './rank-list-policy-version.model';
import {
  NullHandling,
  SortDirection,
  TieBreakFieldCode,
} from './rank-lists.enums';

@Table({ tableName: 'rank_list_tie_break_rules', underscored: true, timestamps: true })
export class RankListTieBreakRule extends Model<RankListTieBreakRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => RankListPolicyVersion)
  @Column({ field: 'rank_list_policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  rankListPolicyVersionId: number;

  @Default(1)
  @Column({ type: DataType.INTEGER, allowNull: false })
  sequence: number;

  @Column({
    field: 'field_code',
    type: DataType.ENUM(...Object.values(TieBreakFieldCode)),
    allowNull: false,
  })
  fieldCode: TieBreakFieldCode;

  @Default(SortDirection.DESC)
  @Column({
    field: 'sort_direction',
    type: DataType.ENUM(...Object.values(SortDirection)),
    allowNull: false,
  })
  sortDirection: SortDirection;

  @Default(NullHandling.NULLS_LAST)
  @Column({
    field: 'null_handling',
    type: DataType.ENUM(...Object.values(NullHandling)),
    allowNull: false,
  })
  nullHandling: NullHandling;

  @Column({ field: 'source_reference', type: DataType.STRING(255), allowNull: true })
  sourceReference: string | null;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => RankListPolicyVersion)
  policyVersion: RankListPolicyVersion;
}
