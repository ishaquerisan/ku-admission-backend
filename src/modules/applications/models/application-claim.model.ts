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
import { Application } from './application.model';

export enum ApplicationClaimType {
  RESERVATION = 'RESERVATION',
  WEIGHTAGE = 'WEIGHTAGE',
  SPECIAL_CATEGORY = 'SPECIAL_CATEGORY',
}

export enum ApplicationClaimStatus {
  DECLARED = 'DECLARED',
  DOCUMENT_UPLOADED = 'DOCUMENT_UPLOADED',
  PENDING_REVIEW = 'PENDING_REVIEW',
}

@Table({ tableName: 'application_claims', underscored: true, timestamps: true })
export class ApplicationClaim extends Model<ApplicationClaim> {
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

  @Column({
    field: 'claim_type',
    type: DataType.ENUM(...Object.values(ApplicationClaimType)),
    allowNull: false,
  })
  claimType: ApplicationClaimType;

  @Column({ field: 'claim_code', type: DataType.STRING(60), allowNull: false })
  claimCode: string;

  @Column({ field: 'certificate_number', type: DataType.STRING(120), allowNull: true })
  certificateNumber: string | null;

  @Column({ field: 'issuing_authority', type: DataType.STRING(180), allowNull: true })
  issuingAuthority: string | null;

  @Column({ field: 'issue_date', type: DataType.DATEONLY, allowNull: true })
  issueDate: string | null;

  @Column({ field: 'valid_until', type: DataType.DATEONLY, allowNull: true })
  validUntil: string | null;

  @Column({ field: 'claim_data', type: DataType.JSON, allowNull: true })
  claimData: Record<string, unknown> | null;

  @Default(ApplicationClaimStatus.DECLARED)
  @Column({
    type: DataType.ENUM(...Object.values(ApplicationClaimStatus)),
    allowNull: false,
  })
  status: ApplicationClaimStatus;

  @Default(DataType.NOW)
  @Column({ field: 'declared_at', type: DataType.DATE, allowNull: false })
  declaredAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
