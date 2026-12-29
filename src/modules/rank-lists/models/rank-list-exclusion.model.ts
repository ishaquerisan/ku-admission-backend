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
import { RankListBatch } from './rank-list-batch.model';
import { Application } from '../../applications/models/application.model';
import { Course } from '../../courses/models/course.model';

@Table({ tableName: 'rank_list_exclusions', underscored: true, timestamps: false })
export class RankListExclusion extends Model<RankListExclusion> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => RankListBatch)
  @Column({ field: 'batch_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  batchId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseId: number | null;

  @Column({ field: 'reason_code', type: DataType.STRING(60), allowNull: false })
  reasonCode: string;

  @Column({ field: 'reason_message', type: DataType.STRING(500), allowNull: false })
  reasonMessage: string;

  @Column({ field: 'source_status', type: DataType.STRING(60), allowNull: true })
  sourceStatus: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => RankListBatch)
  batch: RankListBatch;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => Course)
  course: Course | null;
}
