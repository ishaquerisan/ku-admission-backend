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
import { Application } from '../../applications/models/application.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { StudentPreferenceEntry } from './student-preference-entry.model';
import { PreferenceListStatus } from './allotment.enums';

@Table({ tableName: 'preference_list_versions', underscored: true, timestamps: true })
export class PreferenceListVersion extends Model<PreferenceListVersion> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Default(PreferenceListStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(PreferenceListStatus)),
    allowNull: false,
  })
  status: PreferenceListStatus;

  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: true })
  submittedAt: Date | null;

  @Column({ field: 'locked_at', type: DataType.DATE, allowNull: true })
  lockedAt: Date | null;

  @Column({ field: 'reopen_reason', type: DataType.TEXT, allowNull: true })
  reopenReason: string | null;

  @Column({ field: 'reopened_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  reopenedBy: number | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @HasMany(() => StudentPreferenceEntry)
  entries: StudentPreferenceEntry[];
}
