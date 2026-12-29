import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { DefectMemo } from './defect-memo.model';

@Table({ tableName: 'defect_memo_responses', underscored: true, timestamps: false })
export class DefectMemoResponse extends Model<DefectMemoResponse> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => DefectMemo)
  @Column({ field: 'defect_memo_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  defectMemoId: number;

  @Column({ field: 'student_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  studentUserId: number;

  @Column({ field: 'response_text', type: DataType.TEXT, allowNull: false })
  responseText: string;

  @Column({ field: 'corrected_document_ref', type: DataType.STRING(255), allowNull: true })
  correctedDocumentRef: string | null;

  @Default(DataType.NOW)
  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: false })
  submittedAt: Date;

  @BelongsTo(() => DefectMemo)
  defectMemo: DefectMemo;
}
