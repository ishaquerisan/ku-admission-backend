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
import { AcademicYear } from '../../academic-years/models/academic-year.model';

export enum ApplicationWindowStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

@Table({ tableName: 'application_window_configs', underscored: true, timestamps: true })
export class ApplicationWindowConfig extends Model<ApplicationWindowConfig> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Default('CAP_FYUGP')
  @Column({ field: 'application_route_code', type: DataType.STRING(60), allowNull: false })
  applicationRouteCode: string;

  @Default('Centralised Allotment Process (FYUGP)')
  @Column({ field: 'route_name', type: DataType.STRING(150), allowNull: false })
  routeName: string;

  @Column({ field: 'opens_at', type: DataType.DATE, allowNull: false })
  opensAt: Date;

  @Column({ field: 'closes_at', type: DataType.DATE, allowNull: false })
  closesAt: Date;

  @Column({ field: 'late_submission_closes_at', type: DataType.DATE, allowNull: true })
  lateSubmissionClosesAt: Date | null;

  @Default(ApplicationWindowStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(ApplicationWindowStatus)),
    allowNull: false,
  })
  status: ApplicationWindowStatus;

  @Default(true)
  @Column({ field: 'allow_new_applications', type: DataType.BOOLEAN, allowNull: false })
  allowNewApplications: boolean;

  @Default(false)
  @Column({ field: 'allow_draft_edits_after_close', type: DataType.BOOLEAN, allowNull: false })
  allowDraftEditsAfterClose: boolean;

  @Default(false)
  @Column({ field: 'allow_submissions_after_close', type: DataType.BOOLEAN, allowNull: false })
  allowSubmissionsAfterClose: boolean;

  @Default(true)
  @Column({ field: 'payment_required', type: DataType.BOOLEAN, allowNull: false })
  paymentRequired: boolean;

  @Default('v1.0')
  @Column({ field: 'declaration_version', type: DataType.STRING(32), allowNull: false })
  declarationVersion: string;

  @Column({ field: 'declaration_text', type: DataType.TEXT, allowNull: false })
  declarationText: string;

  @Default(1)
  @Column({ field: 'configuration_version', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  configurationVersion: number;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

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

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;
}
