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
import { FinalAdmissionDataset } from './final-admission-dataset.model';
import { ExamHandoffFormat } from './post-allotment.enums';

@Table({ tableName: 'exam_handoff_batches', underscored: true, timestamps: true })
export class ExamHandoffBatch extends Model<ExamHandoffBatch> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'batch_code', type: DataType.STRING(80), allowNull: false })
  batchCode: string;

  @Unique
  @Column({ field: 'idempotency_key', type: DataType.STRING(120), allowNull: false })
  idempotencyKey: string;

  @ForeignKey(() => FinalAdmissionDataset)
  @Column({ field: 'dataset_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  datasetId: number;

  @Default(0)
  @Column({ field: 'exported_record_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  exportedRecordCount: number;

  @Default(ExamHandoffFormat.JSON)
  @Column({
    type: DataType.ENUM(...Object.values(ExamHandoffFormat)),
    allowNull: false,
  })
  format: ExamHandoffFormat;

  @Column({ field: 'exported_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  exportedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'exported_at', type: DataType.DATE, allowNull: false })
  exportedAt: Date;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => FinalAdmissionDataset)
  dataset: FinalAdmissionDataset;
}
