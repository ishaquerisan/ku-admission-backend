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
import { EducationBoard } from './education-board.model';

export enum ExaminationSchemeStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

export enum SchemeApprovalStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Table({ tableName: 'examination_schemes', underscored: true, timestamps: true })
export class ExaminationScheme extends Model<ExaminationScheme> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => EducationBoard)
  @Column({ field: 'education_board_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  educationBoardId: number;

  @Column({ field: 'scheme_code', type: DataType.STRING(60), allowNull: false })
  schemeCode: string;

  @Column({ field: 'scheme_name', type: DataType.STRING(200), allowNull: false })
  schemeName: string;

  @Column({ field: 'examination_type', type: DataType.STRING(120), allowNull: false })
  examinationType: string;

  @Column({ field: 'exam_year_from', type: DataType.SMALLINT.UNSIGNED, allowNull: false })
  examYearFrom: number;

  @Column({ field: 'exam_year_to', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  examYearTo: number | null;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'effective_from', type: DataType.DATEONLY, allowNull: false })
  effectiveFrom: string;

  @Column({ field: 'effective_to', type: DataType.DATEONLY, allowNull: true })
  effectiveTo: string | null;

  @Default(ExaminationSchemeStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(ExaminationSchemeStatus)), allowNull: false })
  status: ExaminationSchemeStatus;

  @Default(SchemeApprovalStatus.DRAFT)
  @Column({ field: 'approval_status', type: DataType.ENUM(...Object.values(SchemeApprovalStatus)), allowNull: false })
  approvalStatus: SchemeApprovalStatus;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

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

  @BelongsTo(() => EducationBoard)
  board: EducationBoard;
}
