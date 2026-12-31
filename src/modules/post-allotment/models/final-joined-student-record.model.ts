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
import { Application } from '../../applications/models/application.model';
import { College } from '../../colleges/models/college.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { FinalAdmissionSource, ReconciliationBucket } from './post-allotment.enums';

@Table({ tableName: 'final_joined_student_records', underscored: true, timestamps: true })
export class FinalJoinedStudentRecord extends Model<FinalJoinedStudentRecord> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => FinalAdmissionDataset)
  @Column({ field: 'dataset_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  datasetId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseOfferingId: number | null;

  @Column({
    field: 'admission_source',
    type: DataType.ENUM(...Object.values(FinalAdmissionSource)),
    allowNull: false,
  })
  admissionSource: FinalAdmissionSource;

  @Column({
    field: 'reconciliation_bucket',
    type: DataType.ENUM(...Object.values(ReconciliationBucket)),
    allowNull: false,
  })
  reconciliationBucket: ReconciliationBucket;

  @Column({ field: 'reason_text', type: DataType.TEXT, allowNull: true })
  reasonText: string | null;

  @Column({ field: 'exam_payload_json', type: DataType.JSON, allowNull: false })
  examPayloadJson: Record<string, unknown>;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => FinalAdmissionDataset)
  dataset: FinalAdmissionDataset;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => College)
  college: College;
}
