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
import { AdmissionConfirmation } from './admission-confirmation.model';
import { DefectMemoResponse } from './defect-memo-response.model';
import { DefectMemoStatus } from './admission-confirmation.enums';

@Table({ tableName: 'defect_memos', underscored: true, timestamps: true })
export class DefectMemo extends Model<DefectMemo> {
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

  @Unique
  @Column({ field: 'memo_reference', type: DataType.STRING(80), allowNull: false })
  memoReference: string;

  @Column({ field: 'document_code', type: DataType.STRING(80), allowNull: false })
  documentCode: string;

  @Column({ field: 'defect_reason', type: DataType.TEXT, allowNull: false })
  defectReason: string;

  @Column({ field: 'required_corrective_action', type: DataType.TEXT, allowNull: false })
  requiredCorrectiveAction: string;

  @Column({ field: 'response_deadline', type: DataType.DATE, allowNull: true })
  responseDeadline: Date | null;

  @Default(true)
  @Column({ field: 'is_blocking_joining', type: DataType.BOOLEAN, allowNull: false })
  isBlockingJoining: boolean;

  @Default(DefectMemoStatus.ISSUED)
  @Column({
    type: DataType.ENUM(...Object.values(DefectMemoStatus)),
    allowNull: false,
  })
  status: DefectMemoStatus;

  @Column({ field: 'issued_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  issuedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'issued_at', type: DataType.DATE, allowNull: false })
  issuedAt: Date;

  @Column({ field: 'resolved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  resolvedBy: number | null;

  @Column({ field: 'resolved_at', type: DataType.DATE, allowNull: true })
  resolvedAt: Date | null;

  @Column({ field: 'resolution_remarks', type: DataType.TEXT, allowNull: true })
  resolutionRemarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionConfirmation)
  admissionConfirmation: AdmissionConfirmation;

  @HasMany(() => DefectMemoResponse)
  responses: DefectMemoResponse[];
}
