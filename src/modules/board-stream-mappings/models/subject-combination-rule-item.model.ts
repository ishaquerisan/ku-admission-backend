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
import { SubjectCombinationRule } from './subject-combination-rule.model';
import { AcademicSubject } from '../../subjects/models/academic-subject.model';

export enum CombinationRequirementType {
  REQUIRED = 'REQUIRED',
  ONE_OF_GROUP = 'ONE_OF_GROUP',
  EXCLUDED = 'EXCLUDED',
  OPTIONAL = 'OPTIONAL',
}

@Table({ tableName: 'subject_combination_rule_items', underscored: true, timestamps: true })
export class SubjectCombinationRuleItem extends Model<SubjectCombinationRuleItem> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => SubjectCombinationRule)
  @Column({ field: 'subject_combination_rule_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  subjectCombinationRuleId: number;

  @ForeignKey(() => AcademicSubject)
  @Column({ field: 'academic_subject_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  academicSubjectId: number | null;

  @Column({ field: 'subject_group_code', type: DataType.STRING(60), allowNull: true })
  subjectGroupCode: string | null;

  @Column({
    field: 'requirement_type',
    type: DataType.ENUM(...Object.values(CombinationRequirementType)),
    allowNull: false,
  })
  requirementType: CombinationRequirementType;

  @Default(1)
  @Column({ field: 'min_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  minCount: number;

  @Default(1)
  @Column({ field: 'max_count', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  maxCount: number;

  @Default(0)
  @Column({ field: 'display_order', type: DataType.INTEGER, allowNull: false })
  displayOrder: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SubjectCombinationRule)
  rule: SubjectCombinationRule;

  @BelongsTo(() => AcademicSubject)
  subject: AcademicSubject | null;
}
