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
import { RoundingMode } from './eligibility-index.enums';
import { EducationBoard } from '../../education-boards/models/education-board.model';
import { ExaminationScheme } from '../../education-boards/models/examination-scheme.model';

export enum BaseTotalMethod {
  SUM_SUBJECTS = 'SUM_SUBJECTS',
  NORMALIZE_TO_TARGET = 'NORMALIZE_TO_TARGET',
  VHSE_COMPOSITION = 'VHSE_COMPOSITION',
}

@Table({ tableName: 'board_calculation_rules', underscored: true, timestamps: true })
export class BoardCalculationRule extends Model<BoardCalculationRule> {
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

  @ForeignKey(() => EducationBoard)
  @Column({ field: 'education_board_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  educationBoardId: number;

  @ForeignKey(() => ExaminationScheme)
  @Column({ field: 'examination_scheme_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  examinationSchemeId: number | null;

  @Column({ field: 'rule_code', type: DataType.STRING(60), allowNull: false })
  ruleCode: string;

  @Default(BaseTotalMethod.SUM_SUBJECTS)
  @Column({
    field: 'base_total_method',
    type: DataType.ENUM(...Object.values(BaseTotalMethod)),
    allowNull: false,
  })
  baseTotalMethod: BaseTotalMethod;

  @Column({ field: 'normalization_target', type: DataType.DECIMAL(8, 2), allowNull: true })
  normalizationTarget: string | null;

  @Default(4)
  @Column({ field: 'precision_scale', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  precisionScale: number;

  @Default(RoundingMode.NONE)
  @Column({ field: 'rounding_mode', type: DataType.ENUM(...Object.values(RoundingMode)), allowNull: false })
  roundingMode: RoundingMode;

  @Column({ field: 'configuration_json', type: DataType.JSON, allowNull: true })
  configurationJson: Record<string, unknown> | null;

  @Column({ field: 'official_reference', type: DataType.STRING(255), allowNull: true })
  officialReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => EducationBoard)
  board: EducationBoard;

  @BelongsTo(() => ExaminationScheme)
  scheme: ExaminationScheme | null;
}
