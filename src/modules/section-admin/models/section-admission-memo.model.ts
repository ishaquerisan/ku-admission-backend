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
import { Application } from '../../applications/models/application.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { College } from '../../colleges/models/college.model';
import { Course } from '../../courses/models/course.model';
import { SectionMemoStatus, SectionMemoType } from './section-admin.enums';

@Table({ tableName: 'section_admission_memos', underscored: true, timestamps: true })
export class SectionAdmissionMemo extends Model<SectionAdmissionMemo> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'memo_number', type: DataType.STRING(80), allowNull: false })
  memoNumber: string;

  @Column({
    field: 'memo_type',
    type: DataType.ENUM(...Object.values(SectionMemoType)),
    allowNull: false,
  })
  memoType: SectionMemoType;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  collegeId: number | null;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseId: number | null;

  @Column({ field: 'policy_order_reference', type: DataType.STRING(120), allowNull: false })
  policyOrderReference: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Column({ field: 'conditions_text', type: DataType.TEXT, allowNull: true })
  conditionsText: string | null;

  @Column({ field: 'valid_until', type: DataType.DATEONLY, allowNull: false })
  validUntil: string;

  @Default(SectionMemoStatus.PENDING_APPROVAL)
  @Column({
    type: DataType.ENUM(...Object.values(SectionMemoStatus)),
    allowNull: false,
  })
  status: SectionMemoStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  createdBy: number;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'issued_at', type: DataType.DATE, allowNull: true })
  issuedAt: Date | null;

  @Column({ field: 'decision_remarks', type: DataType.TEXT, allowNull: true })
  decisionRemarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => College)
  college: College | null;

  @BelongsTo(() => Course)
  course: Course | null;
}
