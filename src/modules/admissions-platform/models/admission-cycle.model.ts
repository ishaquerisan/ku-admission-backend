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
import { AdmissionType } from './admission-type.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { AdmissionCycleStatus } from './admissions-platform.enums';

@Table({ tableName: 'admission_cycles', underscored: true, timestamps: true })
export class AdmissionCycle extends Model<AdmissionCycle> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Unique
  @Column({ type: DataType.STRING(60), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(180), allowNull: false })
  name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(AdmissionCycleStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(AdmissionCycleStatus)), allowNull: false })
  status: AdmissionCycleStatus;

  @Column({ field: 'application_starts_at', type: DataType.DATE, allowNull: true })
  applicationStartsAt: Date | null;

  @Column({ field: 'application_ends_at', type: DataType.DATE, allowNull: true })
  applicationEndsAt: Date | null;

  @Default(1)
  @Column({ field: 'configuration_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  configurationVersion: number;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;
}
