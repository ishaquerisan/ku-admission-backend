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
  UpdatedAt,
} from 'sequelize-typescript';
import { ApplicationAcademicRecord } from './application-academic-record.model';
import { AcademicSubject } from '../../subjects/models/academic-subject.model';
import { BoardStreamSubject } from '../../board-stream-mappings/models/board-stream-subject.model';

@Table({ tableName: 'application_subject_marks', underscored: true, timestamps: true })
export class ApplicationSubjectMark extends Model<ApplicationSubjectMark> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => ApplicationAcademicRecord)
  @Column({ field: 'application_academic_record_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationAcademicRecordId: number;

  @ForeignKey(() => AcademicSubject)
  @Column({ field: 'academic_subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicSubjectId: number;

  @ForeignKey(() => BoardStreamSubject)
  @Column({ field: 'board_stream_subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  boardStreamSubjectId: number;

  @Column({ field: 'subject_code_snapshot', type: DataType.STRING(50), allowNull: false })
  subjectCodeSnapshot: string;

  @Column({ field: 'subject_name_snapshot', type: DataType.STRING(180), allowNull: false })
  subjectNameSnapshot: string;

  @Default(false)
  @Column({ field: 'is_language_snapshot', type: DataType.BOOLEAN, allowNull: false })
  isLanguageSnapshot: boolean;

  @Column({ field: 'language_type_snapshot', type: DataType.STRING(40), allowNull: true })
  languageTypeSnapshot: string | null;

  @Default('TOTAL_ONLY')
  @Column({ field: 'marks_structure_snapshot', type: DataType.STRING(40), allowNull: false })
  marksStructureSnapshot: string;

  @Column({ field: 'theory_max_snapshot', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  theoryMaxSnapshot: number | null;

  @Column({ field: 'practical_max_snapshot', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  practicalMaxSnapshot: number | null;

  @Column({ field: 'internal_max_snapshot', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  internalMaxSnapshot: number | null;

  @Column({ field: 'maximum_marks_snapshot', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  maximumMarksSnapshot: number;

  @Column({ field: 'theory_obtained', type: DataType.DECIMAL(6, 2), allowNull: true })
  theoryObtained: string | null;

  @Column({ field: 'practical_obtained', type: DataType.DECIMAL(6, 2), allowNull: true })
  practicalObtained: string | null;

  @Column({ field: 'internal_obtained', type: DataType.DECIMAL(6, 2), allowNull: true })
  internalObtained: string | null;

  @Column({ field: 'obtained_marks', type: DataType.DECIMAL(6, 2), allowNull: true })
  obtainedMarks: string | null;

  @Column({ field: 'grade_value', type: DataType.STRING(20), allowNull: true })
  gradeValue: string | null;

  @Default(false)
  @Column({ field: 'is_optional', type: DataType.BOOLEAN, allowNull: false })
  isOptional: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ApplicationAcademicRecord)
  academicRecord: ApplicationAcademicRecord;

  @BelongsTo(() => AcademicSubject)
  subject: AcademicSubject;

  @BelongsTo(() => BoardStreamSubject)
  boardStreamSubject: BoardStreamSubject;
}
