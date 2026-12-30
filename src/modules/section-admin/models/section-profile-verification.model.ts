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
import { SectionVerificationOutcome } from './section-admin.enums';

@Table({ tableName: 'section_profile_verifications', underscored: true, timestamps: true })
export class SectionProfileVerification extends Model<SectionProfileVerification> {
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

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @Column({ field: 'field_or_section', type: DataType.STRING(100), allowNull: false })
  fieldOrSection: string;

  @Column({
    type: DataType.ENUM(...Object.values(SectionVerificationOutcome)),
    allowNull: false,
  })
  outcome: SectionVerificationOutcome;

  @Column({ type: DataType.TEXT, allowNull: false })
  remarks: string;

  @Column({ field: 'evidence_reference', type: DataType.STRING(255), allowNull: true })
  evidenceReference: string | null;

  @Column({ field: 'verified_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  verifiedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: false })
  verifiedAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
