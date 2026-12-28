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
import { Application } from './application.model';
import { EducationBoard } from '../../education-boards/models/education-board.model';
import { ExaminationScheme } from '../../education-boards/models/examination-scheme.model';
import { BoardStream } from '../../board-stream-mappings/models/board-stream.model';
import { AcademicStream } from '../../academic-streams/models/academic-stream.model';
import { ApplicationSubjectMark } from './application-subject-mark.model';

export enum QualifyingResultStatus {
  PASSED = 'PASSED',
  RESULT_AWAITED = 'RESULT_AWAITED',
}

@Table({ tableName: 'application_academic_records', underscored: true, timestamps: true })
export class ApplicationAcademicRecord extends Model<ApplicationAcademicRecord> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => EducationBoard)
  @Column({ field: 'education_board_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  educationBoardId: number;

  @ForeignKey(() => ExaminationScheme)
  @Column({ field: 'examination_scheme_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  examinationSchemeId: number;

  @ForeignKey(() => BoardStream)
  @Column({ field: 'board_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  boardStreamId: number | null;

  @ForeignKey(() => AcademicStream)
  @Column({ field: 'academic_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  academicStreamId: number | null;

  @Column({ field: 'qualifying_exam_name', type: DataType.STRING(150), allowNull: false })
  qualifyingExamName: string;

  @Column({ field: 'register_number', type: DataType.STRING(80), allowNull: false })
  registerNumber: string;

  @Column({ field: 'passing_year', type: DataType.SMALLINT.UNSIGNED, allowNull: false })
  passingYear: number;

  @Default(QualifyingResultStatus.PASSED)
  @Column({
    field: 'result_status',
    type: DataType.ENUM(...Object.values(QualifyingResultStatus)),
    allowNull: false,
  })
  resultStatus: QualifyingResultStatus;

  @Column({ field: 'institution_name', type: DataType.STRING(200), allowNull: true })
  institutionName: string | null;

  @Column({ field: 'institution_district', type: DataType.STRING(100), allowNull: true })
  institutionDistrict: string | null;

  @Default(1)
  @Column({ field: 'attempt_count', type: DataType.TINYINT.UNSIGNED, allowNull: true })
  attemptCount: number | null;

  @Default(false)
  @Column({ field: 'is_betterment_exam', type: DataType.BOOLEAN, allowNull: false })
  isBettermentExam: boolean;

  @Column({ field: 'total_obtained_marks', type: DataType.DECIMAL(8, 2), allowNull: true })
  totalObtainedMarks: string | null;

  @Column({ field: 'total_maximum_marks', type: DataType.DECIMAL(8, 2), allowNull: true })
  totalMaximumMarks: string | null;

  @Column({ field: 'grade_or_result', type: DataType.STRING(40), allowNull: true })
  gradeOrResult: string | null;

  @Column({ field: 'configuration_snapshot', type: DataType.JSON, allowNull: true })
  configurationSnapshot: Record<string, unknown> | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => EducationBoard)
  board: EducationBoard;

  @BelongsTo(() => ExaminationScheme)
  scheme: ExaminationScheme;

  @BelongsTo(() => BoardStream)
  boardStream: BoardStream | null;

  @BelongsTo(() => AcademicStream)
  stream: AcademicStream | null;

  @HasMany(() => ApplicationSubjectMark)
  subjectMarks: ApplicationSubjectMark[];
}
