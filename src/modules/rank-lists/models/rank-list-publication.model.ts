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
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { RankListBatch } from './rank-list-batch.model';

@Table({ tableName: 'rank_list_publications', underscored: true, timestamps: false })
export class RankListPublication extends Model<RankListPublication> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => RankListBatch)
  @Column({ field: 'batch_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  batchId: number;

  @Unique
  @Column({ field: 'publication_reference', type: DataType.STRING(100), allowNull: false })
  publicationReference: string;

  @Default(1)
  @Column({ field: 'publication_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  publicationVersion: number;

  @Default('PORTAL_OFFICIAL')
  @Column({ type: DataType.STRING(60), allowNull: false })
  channel: string;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  publishedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'published_at', type: DataType.DATE, allowNull: false })
  publishedAt: Date;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @BelongsTo(() => RankListBatch)
  batch: RankListBatch;
}
