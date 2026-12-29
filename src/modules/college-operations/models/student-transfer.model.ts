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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { Application } from '../../applications/models/application.model';
import { College } from '../../colleges/models/college.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { StudentTransferStatus, TransferType } from './college-operations.enums';

@Table({ tableName: 'student_transfers', underscored: true, timestamps: true })
export class StudentTransfer extends Model<StudentTransfer> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'transfer_reference', type: DataType.STRING(80), allowNull: false })
  transferReference: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => College)
  @Column({ field: 'from_college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  fromCollegeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'from_course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  fromCourseOfferingId: number | null;

  @ForeignKey(() => College)
  @Column({ field: 'to_college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  toCollegeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'to_course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  toCourseOfferingId: number | null;

  @Default(TransferType.INTER_COLLEGE)
  @Column({
    field: 'transfer_type',
    type: DataType.ENUM(...Object.values(TransferType)),
    allowNull: false,
  })
  transferType: TransferType;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Column({ field: 'approval_reference', type: DataType.STRING(120), allowNull: false })
  approvalReference: string;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  approvedBy: number;

  @Column({ field: 'effective_date', type: DataType.DATEONLY, allowNull: false })
  effectiveDate: string;

  @Default(StudentTransferStatus.APPROVED)
  @Column({
    type: DataType.ENUM(...Object.values(StudentTransferStatus)),
    allowNull: false,
  })
  status: StudentTransferStatus;

  @Column({ field: 'acknowledged_out_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  acknowledgedOutBy: number | null;

  @Column({ field: 'acknowledged_out_at', type: DataType.DATE, allowNull: true })
  acknowledgedOutAt: Date | null;

  @Column({ field: 'acknowledged_in_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  acknowledgedInBy: number | null;

  @Column({ field: 'acknowledged_in_at', type: DataType.DATE, allowNull: true })
  acknowledgedInAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => College, 'fromCollegeId')
  fromCollege: College;

  @BelongsTo(() => College, 'toCollegeId')
  toCollege: College;

  @BelongsTo(() => CollegeCourseOffering, 'fromCourseOfferingId')
  fromCourseOffering: CollegeCourseOffering | null;

  @BelongsTo(() => CollegeCourseOffering, 'toCourseOfferingId')
  toCourseOffering: CollegeCourseOffering | null;
}
