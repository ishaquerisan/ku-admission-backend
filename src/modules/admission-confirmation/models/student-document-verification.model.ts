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
import { AdmissionConfirmation } from './admission-confirmation.model';
import {
  CopyMatchResult,
  PerDocumentVerificationStatus,
} from './admission-confirmation.enums';

@Table({ tableName: 'student_document_verifications', underscored: true, timestamps: true })
export class StudentDocumentVerification extends Model<StudentDocumentVerification> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionConfirmation)
  @Column({ field: 'admission_confirmation_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionConfirmationId: number;

  @Column({ field: 'document_code', type: DataType.STRING(80), allowNull: false })
  documentCode: string;

  @Column({ field: 'document_name', type: DataType.STRING(180), allowNull: false })
  documentName: string;

  @Default(false)
  @Column({ field: 'original_inspected', type: DataType.BOOLEAN, allowNull: false })
  originalInspected: boolean;

  @Default(CopyMatchResult.NOT_APPLICABLE)
  @Column({
    field: 'copy_matches_original',
    type: DataType.ENUM(...Object.values(CopyMatchResult)),
    allowNull: false,
  })
  copyMatchesOriginal: CopyMatchResult;

  @Default(PerDocumentVerificationStatus.NOT_REVIEWED)
  @Column({
    field: 'verification_status',
    type: DataType.ENUM(...Object.values(PerDocumentVerificationStatus)),
    allowNull: false,
  })
  verificationStatus: PerDocumentVerificationStatus;

  @Column({ field: 'defect_reason_code', type: DataType.STRING(80), allowNull: true })
  defectReasonCode: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Column({ field: 'verified_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  verifiedBy: number | null;

  @Column({ field: 'verified_at', type: DataType.DATE, allowNull: true })
  verifiedAt: Date | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;
}
