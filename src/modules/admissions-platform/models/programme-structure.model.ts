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
import { DurationUnit } from './admissions-platform.enums';

@Table({ tableName: 'programme_structures', underscored: true, timestamps: true })
export class ProgrammeStructure extends Model<ProgrammeStructure> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ type: DataType.STRING(40), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(150), allowNull: false })
  name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @Default(4)
  @Column({ field: 'duration_value', type: DataType.TINYINT.UNSIGNED, allowNull: false })
  durationValue: number;

  @Default(DurationUnit.YEARS)
  @Column({ field: 'duration_unit', type: DataType.ENUM(...Object.values(DurationUnit)), allowNull: false })
  durationUnit: DurationUnit;

  @Column({ field: 'level_or_award', type: DataType.STRING(120), allowNull: true })
  levelOrAward: string | null;

  @Column({ type: DataType.JSON, allowNull: true })
  metadata: Record<string, unknown> | null;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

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
}
