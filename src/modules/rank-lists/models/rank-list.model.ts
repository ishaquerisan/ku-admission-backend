import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { RankListBatch } from './rank-list-batch.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { RankListPolicyVersion } from './rank-list-policy-version.model';
import { ReservationCategory } from '../../applications/models/reservation-category.model';
import { Course } from '../../courses/models/course.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { College } from '../../colleges/models/college.model';
import { RankListEntry } from './rank-list-entry.model';
import { RankListStatusHistory } from './rank-list-status-history.model';
import { RankListStatus, RankListType } from './rank-lists.enums';

@Table({ tableName: 'rank_lists', underscored: true, timestamps: true })
export class RankList extends Model<RankList> {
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

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => RankListPolicyVersion)
  @Column({ field: 'policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  policyVersionId: number;

  @Column({ field: 'rank_list_code', type: DataType.STRING(100), allowNull: false })
  rankListCode: string;

  @Column({ field: 'rank_list_name', type: DataType.STRING(255), allowNull: false })
  rankListName: string;

  @Column({
    field: 'rank_list_type',
    type: DataType.ENUM(...Object.values(RankListType)),
    allowNull: false,
  })
  rankListType: RankListType;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reservationCategoryId: number | null;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseOfferingId: number | null;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  collegeId: number | null;

  @Column({ field: 'ranking_scope', type: DataType.STRING(60), allowNull: false })
  rankingScope: string;

  @Default(1)
  @Column({ field: 'list_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  listVersion: number;

  @Column({ field: 'supersedes_rank_list_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  supersedesRankListId: number | null;

  @Default(true)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

  @Default(0)
  @Column({ field: 'candidate_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  candidateCount: number;

  @Column({ field: 'seat_matrix_seats', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  seatMatrixSeats: number | null;

  @Default(RankListStatus.PREVIEW)
  @Column({
    type: DataType.ENUM(...Object.values(RankListStatus)),
    allowNull: false,
  })
  status: RankListStatus;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => RankListBatch)
  batch: RankListBatch;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => RankListPolicyVersion)
  policyVersion: RankListPolicyVersion;

  @BelongsTo(() => ReservationCategory)
  category: ReservationCategory | null;

  @BelongsTo(() => Course)
  course: Course;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering | null;

  @BelongsTo(() => College)
  college: College | null;

  @HasMany(() => RankListEntry)
  entries: RankListEntry[];

  @HasMany(() => RankListStatusHistory)
  statusHistory: RankListStatusHistory[];
}
