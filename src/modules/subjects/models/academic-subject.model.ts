import {
  AutoIncrement,
  Column,
  CreatedAt,
  DataType,
  Default,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';

export enum SubjectCategory {
  LANGUAGE = 'LANGUAGE',
  SCIENCE = 'SCIENCE',
  COMMERCE = 'COMMERCE',
  HUMANITIES = 'HUMANITIES',
  VOCATIONAL = 'VOCATIONAL',
  OTHER = 'OTHER',
}

export enum LanguageType {
  ENGLISH = 'ENGLISH',
  FIRST_LANGUAGE = 'FIRST_LANGUAGE',
  SECOND_LANGUAGE = 'SECOND_LANGUAGE',
  ADDITIONAL_LANGUAGE = 'ADDITIONAL_LANGUAGE',
  OTHER_LANGUAGE = 'OTHER_LANGUAGE',
}

@Table({ tableName: 'academic_subjects', underscored: true, timestamps: true })
export class AcademicSubject extends Model<AcademicSubject> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'subject_code', type: DataType.STRING(50), allowNull: false })
  subjectCode: string;

  @Column({ field: 'subject_name', type: DataType.STRING(150), allowNull: false })
  subjectName: string;

  @Column({
    field: 'subject_category',
    type: DataType.ENUM(...Object.values(SubjectCategory)),
    allowNull: false,
  })
  subjectCategory: SubjectCategory;

  @Default(false)
  @Column({ field: 'is_language', type: DataType.BOOLEAN, allowNull: false })
  isLanguage: boolean;

  @Column({
    field: 'language_type',
    type: DataType.ENUM(...Object.values(LanguageType)),
    allowNull: true,
  })
  languageType: LanguageType | null;

  @Column({ type: DataType.STRING(500), allowNull: true })
  description: string | null;

  @Default(0)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;
}
