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

export enum AcademicYearStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  CLOSED = 'CLOSED',
  ARCHIVED = 'ARCHIVED',
}

@Table({
  tableName: 'academic_years',
  underscored: true,
  timestamps: true,
})
export class AcademicYear extends Model<AcademicYear> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  name: string;

  @Unique
  @Column({ type: DataType.STRING(32), allowNull: false })
  code: string;

  @Column({ field: 'start_date', type: DataType.DATEONLY, allowNull: false })
  startDate: string;

  @Column({ field: 'end_date', type: DataType.DATEONLY, allowNull: false })
  endDate: string;

  @Default(AcademicYearStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(AcademicYearStatus)),
    allowNull: false,
  })
  status: AcademicYearStatus;

  @Default(false)
  @Column({ field: 'is_current', type: DataType.BOOLEAN, allowNull: false })
  isCurrent: boolean;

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
