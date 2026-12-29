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
import { SpotAdmissionSession } from './spot-admission-session.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { College } from '../../colleges/models/college.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { Application } from '../../applications/models/application.model';
import { RankListEntry } from '../../rank-lists/models/rank-list-entry.model';
import { SeatMatrix } from '../../reservation-seat-matrix/models/seat-matrix.model';
import { AdmissionConfirmation } from '../../admission-confirmation/models/admission-confirmation.model';
import { SpotAllocationStatus } from './college-operations.enums';

@Table({ tableName: 'spot_admission_allocations', underscored: true, timestamps: true })
export class SpotAdmissionAllocation extends Model<SpotAdmissionAllocation> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'allocation_reference', type: DataType.STRING(80), allowNull: false })
  allocationReference: string;

  @ForeignKey(() => SpotAdmissionSession)
  @Column({ field: 'session_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  sessionId: number;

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
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => RankListEntry)
  @Column({ field: 'rank_list_entry_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  rankListEntryId: number | null;

  @ForeignKey(() => SeatMatrix)
  @Column({ field: 'seat_matrix_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  seatMatrixId: number;

  @Column({ field: 'pool_code', type: DataType.STRING(60), allowNull: false })
  poolCode: string;

  @Column({ field: 'category_code', type: DataType.STRING(60), allowNull: false })
  categoryCode: string;

  @Default('REGULAR')
  @Column({ field: 'seat_type', type: DataType.STRING(30), allowNull: false })
  seatType: string;

  @Column({ field: 'vacancy_before', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  vacancyBefore: number;

  @Column({ field: 'vacancy_after', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  vacancyAfter: number;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionConfirmationId: number | null;

  @Default(SpotAllocationStatus.ALLOCATED)
  @Column({
    type: DataType.ENUM(...Object.values(SpotAllocationStatus)),
    allowNull: false,
  })
  status: SpotAllocationStatus;

  @Column({ field: 'allocated_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allocatedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'allocated_at', type: DataType.DATE, allowNull: false })
  allocatedAt: Date;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SpotAdmissionSession)
  session: SpotAdmissionSession;

  @BelongsTo(() => College)
  college: College;

  @BelongsTo(() => CollegeCourseOffering)
  courseOffering: CollegeCourseOffering;

  @BelongsTo(() => Application)
  application: Application;
}
