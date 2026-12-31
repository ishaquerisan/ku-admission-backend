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
import { College } from '../../colleges/models/college.model';
import { FinalCollegeSubmissionStatus } from './post-allotment.enums';

@Table({ tableName: 'final_college_submissions', underscored: true, timestamps: true })
export class FinalCollegeSubmission extends Model<FinalCollegeSubmission> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'submission_reference', type: DataType.STRING(80), allowNull: false })
  submissionReference: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'reconciliation_snapshot_json', type: DataType.JSON, allowNull: false })
  reconciliationSnapshotJson: Record<string, unknown>;

  @Default(0)
  @Column({ field: 'discrepancy_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  discrepancyCount: number;

  @Default(FinalCollegeSubmissionStatus.SUBMITTED)
  @Column({
    type: DataType.ENUM(...Object.values(FinalCollegeSubmissionStatus)),
    allowNull: false,
  })
  status: FinalCollegeSubmissionStatus;

  @Column({ field: 'submitted_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  submittedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: false })
  submittedAt: Date;

  @Column({ field: 'reviewed_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reviewedBy: number | null;

  @Column({ field: 'reviewed_at', type: DataType.DATE, allowNull: true })
  reviewedAt: Date | null;

  @Column({ field: 'review_remarks', type: DataType.TEXT, allowNull: true })
  reviewRemarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => College)
  college: College;
}
