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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { College } from '../../colleges/models/college.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { SpotSessionStatus } from './college-operations.enums';
import { SpotAdmissionAllocation } from './spot-admission-allocation.model';

@Table({ tableName: 'spot_admission_sessions', underscored: true, timestamps: true })
export class SpotAdmissionSession extends Model<SpotAdmissionSession> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'session_code', type: DataType.STRING(80), allowNull: false })
  sessionCode: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseOfferingId: number | null;

  @Column({ type: DataType.STRING(220), allowNull: false })
  title: string;

  @Column({ field: 'approval_order_reference', type: DataType.STRING(120), allowNull: false })
  approvalOrderReference: string;

  @Column({ field: 'allowed_pool_codes_json', type: DataType.JSON, allowNull: true })
  allowedPoolCodesJson: string[] | null;

  @Column({ field: 'starts_at', type: DataType.DATE, allowNull: false })
  startsAt: Date;

  @Column({ field: 'ends_at', type: DataType.DATE, allowNull: false })
  endsAt: Date;

  @Default(true)
  @Column({
    field: 'allow_only_published_rank_candidates',
    type: DataType.BOOLEAN,
    allowNull: false,
  })
  allowOnlyPublishedRankCandidates: boolean;

  @Default(SpotSessionStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(SpotSessionStatus)),
    allowNull: false,
  })
  status: SpotSessionStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  createdBy: number;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => College)
  college: College;

  @BelongsTo(() => CollegeCourseOffering)
  courseOffering: CollegeCourseOffering | null;

  @HasMany(() => SpotAdmissionAllocation)
  allocations: SpotAdmissionAllocation[];
}
