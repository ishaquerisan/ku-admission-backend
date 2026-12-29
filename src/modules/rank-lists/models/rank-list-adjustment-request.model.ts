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
import { RankListEntry } from './rank-list-entry.model';
import { RankListAdjustmentStatus } from './rank-lists.enums';

@Table({ tableName: 'rank_list_adjustment_requests', underscored: true, timestamps: true })
export class RankListAdjustmentRequest extends Model<RankListAdjustmentRequest> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => RankListEntry)
  @Column({ field: 'rank_list_entry_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  rankListEntryId: number;

  @Column({ field: 'request_type', type: DataType.STRING(60), allowNull: false })
  requestType: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Column({ field: 'supporting_reference', type: DataType.STRING(200), allowNull: true })
  supportingReference: string | null;

  @Default(RankListAdjustmentStatus.PENDING)
  @Column({
    type: DataType.ENUM(...Object.values(RankListAdjustmentStatus)),
    allowNull: false,
  })
  status: RankListAdjustmentStatus;

  @Column({ field: 'requested_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  requestedBy: number;

  @Column({ field: 'reviewed_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reviewedBy: number | null;

  @Column({ field: 'reviewed_at', type: DataType.DATE, allowNull: true })
  reviewedAt: Date | null;

  @Column({ field: 'decision_note', type: DataType.TEXT, allowNull: true })
  decisionNote: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => RankListEntry)
  entry: RankListEntry;
}
