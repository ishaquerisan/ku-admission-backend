import {
  AutoIncrement,
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  Unique,
  UpdatedAt,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { RankListPolicyVersion } from './rank-list-policy-version.model';

@Table({ tableName: 'rank_list_policy_sets', underscored: true, timestamps: true })
export class RankListPolicySet extends Model<RankListPolicySet> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ type: DataType.STRING(60), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(200), allowNull: false })
  name: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  description: string | null;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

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

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @HasMany(() => RankListPolicyVersion)
  versions: RankListPolicyVersion[];
}
