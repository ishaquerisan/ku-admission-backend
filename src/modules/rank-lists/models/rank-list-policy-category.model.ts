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
import { ReservationCategory } from '../../applications/models/reservation-category.model';
import { RankListType } from './rank-lists.enums';

@Table({ tableName: 'rank_list_policy_categories', underscored: true, timestamps: true })
export class RankListPolicyCategory extends Model<RankListPolicyCategory> {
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

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationCategoryId: number;

  @Column({ field: 'list_code', type: DataType.STRING(60), allowNull: false })
  listCode: string;

  @Column({ field: 'list_name', type: DataType.STRING(180), allowNull: false })
  listName: string;

  @Default(RankListType.CATEGORY)
  @Column({ field: 'list_type', type: DataType.STRING(30), allowNull: false })
  listType: RankListType;

  @Default(false)
  @Column({ field: 'require_verified_claim', type: DataType.BOOLEAN, allowNull: false })
  requireVerifiedClaim: boolean;

  @Default(1)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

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

  @BelongsTo(() => ReservationCategory)
  category: ReservationCategory;
}
