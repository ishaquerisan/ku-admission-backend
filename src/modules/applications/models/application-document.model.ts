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

export enum ApplicationDocumentStatus {
  UPLOADED = 'UPLOADED',
  REPLACED = 'REPLACED',
  REMOVED = 'REMOVED',
}

@Table({ tableName: 'application_documents', underscored: true, timestamps: true })
export class ApplicationDocument extends Model<ApplicationDocument> {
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

  @Column({ field: 'document_code', type: DataType.STRING(60), allowNull: false })
  documentCode: string;

  @Column({ field: 'original_file_name', type: DataType.STRING(255), allowNull: false })
  originalFileName: string;

  @Unique
  @Column({ field: 'storage_key', type: DataType.STRING(255), allowNull: false })
  storageKey: string;

  @Column({ field: 'mime_type', type: DataType.STRING(100), allowNull: false })
  mimeType: string;

  @Column({ field: 'file_extension', type: DataType.STRING(20), allowNull: false })
  fileExtension: string;

  @Column({ field: 'file_size_bytes', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  fileSizeBytes: number;

  @Column({ type: DataType.CHAR(64), allowNull: true })
  checksum: string | null;

  @Column({ field: 'uploaded_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  uploadedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'uploaded_at', type: DataType.DATE, allowNull: false })
  uploadedAt: Date;

  @Default(ApplicationDocumentStatus.UPLOADED)
  @Column({
    field: 'document_status',
    type: DataType.ENUM(...Object.values(ApplicationDocumentStatus)),
    allowNull: false,
  })
  documentStatus: ApplicationDocumentStatus;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'replaces_document_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  replacesDocumentId: number | null;

  @Column({ type: DataType.JSON, allowNull: true })
  metadata: Record<string, unknown> | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
