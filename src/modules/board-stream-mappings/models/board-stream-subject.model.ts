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
import { BoardStream, MappingStatus } from './board-stream.model';
import {
  AcademicSubject,
  LanguageType,
} from '../../subjects/models/academic-subject.model';

export enum MappedSubjectType {
  COMPULSORY = 'COMPULSORY',
  ELECTIVE = 'ELECTIVE',
  OPTIONAL = 'OPTIONAL',
  VOCATIONAL = 'VOCATIONAL',
  LANGUAGE = 'LANGUAGE',
  ADDITIONAL = 'ADDITIONAL',
  PRACTICAL_ONLY = 'PRACTICAL_ONLY',
  OTHER = 'OTHER',
}

export enum MarksStructureType {
  TOTAL_ONLY = 'TOTAL_ONLY',
  THEORY_PRACTICAL = 'THEORY_PRACTICAL',
  THEORY_PRACTICAL_INTERNAL = 'THEORY_PRACTICAL_INTERNAL',
}

@Table({ tableName: 'board_stream_subjects', underscored: true, timestamps: true })
export class BoardStreamSubject extends Model<BoardStreamSubject> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => BoardStream)
  @Column({ field: 'board_stream_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  boardStreamId: number;

  @ForeignKey(() => AcademicSubject)
  @Column({ field: 'academic_subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicSubjectId: number;

  @Column({ field: 'board_subject_code', type: DataType.STRING(50), allowNull: false })
  boardSubjectCode: string;

  @Column({ field: 'board_subject_name', type: DataType.STRING(180), allowNull: false })
  boardSubjectName: string;

  @Default(MappedSubjectType.ELECTIVE)
  @Column({
    field: 'subject_type',
    type: DataType.ENUM(...Object.values(MappedSubjectType)),
    allowNull: false,
  })
  subjectType: MappedSubjectType;

  @Column({ field: 'is_language_override', type: DataType.BOOLEAN, allowNull: true })
  isLanguageOverride: boolean | null;

  @Column({
    field: 'language_type_override',
    type: DataType.ENUM(...Object.values(LanguageType)),
    allowNull: true,
  })
  languageTypeOverride: LanguageType | null;

  @Default(MarksStructureType.TOTAL_ONLY)
  @Column({
    field: 'marks_structure_type',
    type: DataType.ENUM(...Object.values(MarksStructureType)),
    allowNull: false,
  })
  marksStructureType: MarksStructureType;

  @Column({ field: 'theory_max_marks', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  theoryMaxMarks: number | null;

  @Column({ field: 'practical_max_marks', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  practicalMaxMarks: number | null;

  @Column({ field: 'internal_max_marks', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  internalMaxMarks: number | null;

  @Column({ field: 'other_component_max_marks', type: DataType.INTEGER.UNSIGNED, allowNull: true })
  otherComponentMaxMarks: number | null;

  @Column({ field: 'total_max_marks', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalMaxMarks: number;

  @Default(false)
  @Column({ field: 'is_compulsory', type: DataType.BOOLEAN, allowNull: false })
  isCompulsory: boolean;

  @Default(false)
  @Column({ field: 'is_optional', type: DataType.BOOLEAN, allowNull: false })
  isOptional: boolean;

  @Default(false)
  @Column({ field: 'is_vocational', type: DataType.BOOLEAN, allowNull: false })
  isVocational: boolean;

  @Default(0)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @Default(MappingStatus.ACTIVE)
  @Column({ type: DataType.ENUM(...Object.values(MappingStatus)), allowNull: false })
  status: MappingStatus;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => BoardStream)
  boardStream: BoardStream;

  @BelongsTo(() => AcademicSubject)
  subject: AcademicSubject;
}
