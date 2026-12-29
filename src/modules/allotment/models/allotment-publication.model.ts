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
import { AllotmentRun } from './allotment-run.model';

@Table({ tableName: 'allotment_publications', underscored: true, timestamps: false })
export class AllotmentPublication extends Model<AllotmentPublication> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AllotmentRun)
  @Column({ field: 'allotment_run_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allotmentRunId: number;

  @Unique
  @Column({ field: 'publication_reference', type: DataType.STRING(100), allowNull: false })
  publicationReference: string;

  @Default(1)
  @Column({ field: 'publication_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  publicationVersion: number;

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

  @BelongsTo(() => AllotmentRun)
  run: AllotmentRun;
}
