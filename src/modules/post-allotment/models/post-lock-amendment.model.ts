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
import { FinalJoinedStudentRecord } from './final-joined-student-record.model';
import { PostLockAmendmentStatus } from './post-allotment.enums';

@Table({ tableName: 'post_lock_amendments', underscored: true, timestamps: true })
export class PostLockAmendment extends Model<PostLockAmendment> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'amendment_reference', type: DataType.STRING(80), allowNull: false })
  amendmentReference: string;

  @ForeignKey(() => FinalAdmissionDataset)
  @Column({ field: 'dataset_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  datasetId: number;

  @ForeignKey(() => FinalJoinedStudentRecord)
  @Column({ field: 'joined_record_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  joinedRecordId: number;

  @Column({ field: 'field_name', type: DataType.STRING(100), allowNull: false })
  fieldName: string;

  @Column({ field: 'old_value', type: DataType.TEXT, allowNull: true })
  oldValue: string | null;

  @Column({ field: 'new_value', type: DataType.TEXT, allowNull: false })
  newValue: string;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @Default(PostLockAmendmentStatus.PENDING_APPROVAL)
  @Column({
    type: DataType.ENUM(...Object.values(PostLockAmendmentStatus)),
    allowNull: false,
  })
  status: PostLockAmendmentStatus;

  @Column({ field: 'requested_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  requestedBy: number;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => FinalAdmissionDataset)
  dataset: FinalAdmissionDataset;

  @BelongsTo(() => FinalJoinedStudentRecord)
  joinedRecord: FinalJoinedStudentRecord;
}
