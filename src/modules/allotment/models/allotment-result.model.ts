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
import { Application } from '../../applications/models/application.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { AllotmentResultStatus } from './allotment.enums';

@Table({ tableName: 'allotment_results', underscored: true, timestamps: false })
export class AllotmentResult extends Model<AllotmentResult> {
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

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseOfferingId: number | null;

  @Column({ field: 'pool_code', type: DataType.STRING(60), allowNull: true })
  poolCode: string | null;

  @Column({ field: 'category_code', type: DataType.STRING(60), allowNull: true })
  categoryCode: string | null;

  @Column({ field: 'seat_type', type: DataType.STRING(30), allowNull: true })
  seatType: string | null;

  @Column({ field: 'allotted_priority', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  allottedPriority: number | null;

  @Column({ field: 'rank_used', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  rankUsed: number | null;

  @Column({ field: 'rank_list_type_used', type: DataType.STRING(40), allowNull: true })
  rankListTypeUsed: string | null;

  @Column({ field: 'allotment_phase', type: DataType.STRING(60), allowNull: true })
  allotmentPhase: string | null;

  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: true })
  iteration: number | null;

  @Column({
    field: 'result_status',
    type: DataType.ENUM(...Object.values(AllotmentResultStatus)),
    allowNull: false,
  })
  resultStatus: AllotmentResultStatus;

  @Default(false)
  @Column({ field: 'previous_seat_released', type: DataType.BOOLEAN, allowNull: false })
  previousSeatReleased: boolean;

  @Column({ field: 'decision_trace', type: DataType.JSON, allowNull: true })
  decisionTrace: Record<string, unknown> | null;

  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => AllotmentRun)
  run: AllotmentRun;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering | null;
}
