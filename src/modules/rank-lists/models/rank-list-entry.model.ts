import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { RankList } from './rank-list.model';
import { Application } from '../../applications/models/application.model';
import { ApplicationCourseEvaluation } from '../../eligibility-index/models/application-course-evaluation.model';
import { RankListAdjustmentRequest } from './rank-list-adjustment-request.model';
import { RankListEntryStatus } from './rank-lists.enums';

@Table({ tableName: 'rank_list_entries', underscored: true, timestamps: false })
export class RankListEntry extends Model<RankListEntry> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => RankList)
  @Column({ field: 'rank_list_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  rankListId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => ApplicationCourseEvaluation)
  @Column({ field: 'evaluation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  evaluationId: number;

  @Column({ field: 'rank_position', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  rankPosition: number;

  @Column({ field: 'final_index_snapshot', type: DataType.DECIMAL(12, 4), allowNull: false })
  finalIndexSnapshot: string;

  @Column({ field: 'tie_break_snapshot', type: DataType.JSON, allowNull: true })
  tieBreakSnapshot: Record<string, unknown> | null;

  @Column({ field: 'eligibility_snapshot', type: DataType.STRING(60), allowNull: false })
  eligibilitySnapshot: string;

  @Column({ field: 'category_claim_snapshot', type: DataType.JSON, allowNull: true })
  categoryClaimSnapshot: Record<string, unknown> | null;

  @Default(false)
  @Column({ field: 'is_tie', type: DataType.BOOLEAN, allowNull: false })
  isTie: boolean;

  @Column({ field: 'tie_group_number', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  tieGroupNumber: number | null;

  @Default(RankListEntryStatus.ACTIVE)
  @Column({
    field: 'entry_status',
    type: DataType.ENUM(...Object.values(RankListEntryStatus)),
    allowNull: false,
  })
  entryStatus: RankListEntryStatus;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => RankList)
  rankList: RankList;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => ApplicationCourseEvaluation)
  evaluation: ApplicationCourseEvaluation;

  @HasMany(() => RankListAdjustmentRequest)
  adjustmentRequests: RankListAdjustmentRequest[];
}
