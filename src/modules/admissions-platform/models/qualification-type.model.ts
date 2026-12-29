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
import {
  QualificationLevel,
  QualificationResultFormat,
} from './admissions-platform.enums';

@Table({ tableName: 'qualification_types', underscored: true, timestamps: true })
export class QualificationType extends Model<QualificationType> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ type: DataType.STRING(50), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(150), allowNull: false })
  name: string;

  @Column({ type: DataType.ENUM(...Object.values(QualificationLevel)), allowNull: false })
  level: QualificationLevel;

  @Default(QualificationResultFormat.SUBJECT_WISE)
  @Column({
    field: 'result_format',
    type: DataType.ENUM(...Object.values(QualificationResultFormat)),
    allowNull: false,
  })
  resultFormat: QualificationResultFormat;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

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
