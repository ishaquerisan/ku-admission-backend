import {
  AutoIncrement,
  Column,
  CreatedAt,
  DataType,
  Default,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { ExaminationScheme } from './examination-scheme.model';

export enum BoardType {
  STATE = 'STATE',
  CENTRAL = 'CENTRAL',
  NATIONAL_OPEN = 'NATIONAL_OPEN',
  INTERNATIONAL = 'INTERNATIONAL',
  OTHER = 'OTHER',
}

export enum BoardRecognitionStatus {
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
  RECOGNISED = 'RECOGNISED',
  EQUIVALENCY_REQUIRED = 'EQUIVALENCY_REQUIRED',
  NOT_RECOGNISED = 'NOT_RECOGNISED',
}

export enum BoardStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  UNDER_REVIEW = 'UNDER_REVIEW',
}

@Table({ tableName: 'education_boards', underscored: true, timestamps: true })
export class EducationBoard extends Model<EducationBoard> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'board_code', type: DataType.STRING(40), allowNull: false })
  boardCode: string;

  @Column({ field: 'board_name', type: DataType.STRING(200), allowNull: false })
  boardName: string;

  @Default(BoardType.STATE)
  @Column({ field: 'board_type', type: DataType.ENUM(...Object.values(BoardType)), allowNull: false })
  boardType: BoardType;

  @Default('India')
  @Column({ type: DataType.STRING(100), allowNull: false })
  country: string;

  @Column({ type: DataType.STRING(100), allowNull: true })
  region: string | null;

  @Column({ field: 'official_website', type: DataType.STRING(255), allowNull: true })
  officialWebsite: string | null;

  @Default(BoardRecognitionStatus.PENDING_VERIFICATION)
  @Column({
    field: 'recognition_status',
    type: DataType.ENUM(...Object.values(BoardRecognitionStatus)),
    allowNull: false,
  })
  recognitionStatus: BoardRecognitionStatus;

  @Default(false)
  @Column({ field: 'is_recognised_for_admission', type: DataType.BOOLEAN, allowNull: false })
  isRecognisedForAdmission: boolean;

  @Default(BoardStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(BoardStatus)), allowNull: false })
  status: BoardStatus;

  @Default(6)
  @Column({ field: 'maximum_subject_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  maximumSubjectCount: number;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @Column({ field: 'updated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  updatedBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @HasMany(() => ExaminationScheme)
  schemes: ExaminationScheme[];
}
