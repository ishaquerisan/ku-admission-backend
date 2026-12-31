import {
  AutoIncrement,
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
import { FinalDatasetStatus } from './post-allotment.enums';
import { FinalJoinedStudentRecord } from './final-joined-student-record.model';

@Table({ tableName: 'final_admission_datasets', underscored: true, timestamps: true })
export class FinalAdmissionDataset extends Model<FinalAdmissionDataset> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'dataset_code', type: DataType.STRING(80), allowNull: false })
  datasetCode: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Default(0)
  @Column({ field: 'included_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  includedCount: number;

  @Default(0)
  @Column({ field: 'held_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  heldCount: number;

  @Default(0)
  @Column({ field: 'excluded_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  excludedCount: number;

  @Default(FinalDatasetStatus.DRAFT_SNAPSHOT)
  @Column({
    type: DataType.ENUM(...Object.values(FinalDatasetStatus)),
    allowNull: false,
  })
  status: FinalDatasetStatus;

  @Column({ field: 'generated_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  generatedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'generated_at', type: DataType.DATE, allowNull: false })
  generatedAt: Date;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'locked_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  lockedBy: number | null;

  @Column({ field: 'locked_at', type: DataType.DATE, allowNull: true })
  lockedAt: Date | null;

  @Column({ field: 'approval_reference', type: DataType.STRING(120), allowNull: true })
  approvalReference: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @HasMany(() => FinalJoinedStudentRecord)
  records: FinalJoinedStudentRecord[];
}
