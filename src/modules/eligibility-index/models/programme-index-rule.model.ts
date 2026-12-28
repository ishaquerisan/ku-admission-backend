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
import { CalculationRuleSet } from './calculation-rule-set.model';
import { Course } from '../../courses/models/course.model';
import { EducationBoard } from '../../education-boards/models/education-board.model';
import { ExaminationScheme } from '../../education-boards/models/examination-scheme.model';

export enum SubjectAdjustmentMethod {
  NONE = 'NONE',
  RAW_SUBJECT_MARK = 'RAW_SUBJECT_MARK',
  SUBJECT_PERCENTAGE_MULTIPLIER = 'SUBJECT_PERCENTAGE_MULTIPLIER',
  SUBJECT_RAW_MULTIPLIER = 'SUBJECT_RAW_MULTIPLIER',
  CUSTOM_OPERANDS = 'CUSTOM_OPERANDS',
}

export interface IndexSubjectOperand {
  roleCode: string;
  subjectCodes: string[];
  fallbackSubjectCodes?: string[];
  operator: 'RAW' | 'PERCENTAGE_MULTIPLIER' | 'RAW_MULTIPLIER';
  factor: number;
  required?: boolean;
}

@Table({ tableName: 'programme_index_rules', underscored: true, timestamps: true })
export class ProgrammeIndexRule extends Model<ProgrammeIndexRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => CalculationRuleSet)
  @Column({ field: 'rule_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  ruleSetId: number;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseId: number;

  @ForeignKey(() => EducationBoard)
  @Column({ field: 'education_board_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  educationBoardId: number | null;

  @ForeignKey(() => ExaminationScheme)
  @Column({ field: 'examination_scheme_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  examinationSchemeId: number | null;

  @Column({ field: 'rule_code', type: DataType.STRING(60), allowNull: false })
  ruleCode: string;

  @Column({ field: 'formula_label', type: DataType.STRING(255), allowNull: false })
  formulaLabel: string;

  @Default(SubjectAdjustmentMethod.RAW_SUBJECT_MARK)
  @Column({
    field: 'subject_adjustment_method',
    type: DataType.ENUM(...Object.values(SubjectAdjustmentMethod)),
    allowNull: false,
  })
  subjectAdjustmentMethod: SubjectAdjustmentMethod;

  @Column({ field: 'subject_operands_json', type: DataType.JSON, allowNull: true })
  subjectOperandsJson: IndexSubjectOperand[] | null;

  @Default(10)
  @Column({ type: DataType.INTEGER, allowNull: false })
  priority: number;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Course)
  course: Course;

  @BelongsTo(() => EducationBoard)
  board: EducationBoard | null;
}
