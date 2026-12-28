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

@Table({ tableName: 'academic_streams', underscored: true, timestamps: true })
export class AcademicStream extends Model<AcademicStream> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'stream_code', type: DataType.STRING(40), allowNull: false })
  streamCode: string;

  @Column({ field: 'stream_name', type: DataType.STRING(120), allowNull: false })
  streamName: string;

  @Column({ field: 'broad_group', type: DataType.STRING(80), allowNull: true })
  broadGroup: string | null;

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
