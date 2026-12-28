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

@Table({ tableName: 'university_profiles', underscored: true, timestamps: true })
export class UniversityProfile extends Model<UniversityProfile> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ field: 'university_name', type: DataType.STRING(200), allowNull: false })
  universityName: string;

  @Column({ field: 'short_name', type: DataType.STRING(60), allowNull: false })
  shortName: string;

  @Unique
  @Column({ field: 'university_code', type: DataType.STRING(32), allowNull: false })
  universityCode: string;

  @Column({ field: 'address_line_1', type: DataType.STRING(255), allowNull: false })
  addressLine1: string;

  @Column({ field: 'address_line_2', type: DataType.STRING(255), allowNull: true })
  addressLine2: string | null;

  @Column({ type: DataType.STRING(100), allowNull: false })
  district: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  state: string;

  @Default('India')
  @Column({ type: DataType.STRING(100), allowNull: false })
  country: string;

  @Column({ field: 'pin_code', type: DataType.STRING(16), allowNull: true })
  pinCode: string | null;

  @Column({ field: 'official_email', type: DataType.STRING(191), allowNull: false })
  officialEmail: string;

  @Column({ field: 'official_phone', type: DataType.STRING(32), allowNull: false })
  officialPhone: string;

  @Column({ type: DataType.STRING(255), allowNull: true })
  website: string | null;

  @Column({ field: 'logo_file_reference', type: DataType.STRING(255), allowNull: true })
  logoFileReference: string | null;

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
