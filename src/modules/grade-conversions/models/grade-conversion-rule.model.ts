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
import { ExaminationScheme } from '../../education-boards/models/examination-scheme.model';

export enum GradeConversionType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED_MARK = 'FIXED_MARK',
  MANUAL_REVIEW = 'MANUAL_REVIEW',
}

export enum GradeConversionApprovalStatus {
  DRAFT = 'DRAFT',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum GradeRuleStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

@Table({ tableName: 'grade_conversion_rules', underscored: true, timestamps: true })
export class GradeConversionRule extends Model<GradeConversionRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ExaminationScheme)
  @Column({ field: 'examination_scheme_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  examinationSchemeId: number;

  @Column({ field: 'grade_code', type: DataType.STRING(30), allowNull: false })
  gradeCode: string;

  @Column({ field: 'minimum_grade_point', type: DataType.DECIMAL(5, 2), allowNull: true })
  minimumGradePoint: string | null;

  @Column({ field: 'maximum_grade_point', type: DataType.DECIMAL(5, 2), allowNull: true })
  maximumGradePoint: string | null;

  @Default(GradeConversionType.PERCENTAGE)
  @Column({
    field: 'conversion_type',
    type: DataType.ENUM(...Object.values(GradeConversionType)),
    allowNull: false,
  })
  conversionType: GradeConversionType;

  @Column({ field: 'converted_value', type: DataType.DECIMAL(6, 2), allowNull: true })
  convertedValue: string | null;

  @Column({ field: 'effective_exam_year_from', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  effectiveExamYearFrom: number | null;

  @Column({ field: 'effective_exam_year_to', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  effectiveExamYearTo: number | null;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Default(GradeConversionApprovalStatus.DRAFT)
  @Column({
    field: 'approval_status',
    type: DataType.ENUM(...Object.values(GradeConversionApprovalStatus)),
    allowNull: false,
  })
  approvalStatus: GradeConversionApprovalStatus;

  @Default(GradeRuleStatus.ACTIVE)
  @Column({ type: DataType.ENUM(...Object.values(GradeRuleStatus)), allowNull: false })
  status: GradeRuleStatus;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ExaminationScheme)
  scheme: ExaminationScheme;
}
