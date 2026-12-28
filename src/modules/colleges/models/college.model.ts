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
import { CollegeType } from './college-type.model';
import { ManagementType } from './management-type.model';
import { MinorityType } from './minority-type.model';
import { CollegeAdmissionRoute } from './college-admission-route.model';

export enum CollegeStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  ARCHIVED = 'ARCHIVED',
}

@Table({ tableName: 'colleges', underscored: true, timestamps: true })
export class College extends Model<College> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'college_code', type: DataType.STRING(40), allowNull: false })
  collegeCode: string;

  @Column({ type: DataType.STRING(220), allowNull: false })
  name: string;

  @Column({ field: 'short_name', type: DataType.STRING(80), allowNull: true })
  shortName: string | null;

  @Column({ field: 'establishment_year', type: DataType.SMALLINT.UNSIGNED, allowNull: true })
  establishmentYear: number | null;

  @ForeignKey(() => CollegeType)
  @Column({ field: 'college_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeTypeId: number;

  @ForeignKey(() => ManagementType)
  @Column({ field: 'management_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  managementTypeId: number | null;

  @Default(false)
  @Column({ field: 'minority_status', type: DataType.BOOLEAN, allowNull: false })
  minorityStatus: boolean;

  @ForeignKey(() => MinorityType)
  @Column({ field: 'minority_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  minorityTypeId: number | null;

  @Column({ field: 'managing_community', type: DataType.STRING(150), allowNull: true })
  managingCommunity: string | null;

  @Column({ field: 'institution_category', type: DataType.STRING(100), allowNull: true })
  institutionCategory: string | null;

  @Column({ field: 'address_line_1', type: DataType.STRING(255), allowNull: false })
  addressLine1: string;

  @Column({ field: 'address_line_2', type: DataType.STRING(255), allowNull: true })
  addressLine2: string | null;

  @Column({ type: DataType.STRING(120), allowNull: true })
  locality: string | null;

  @Column({ field: 'post_office', type: DataType.STRING(120), allowNull: true })
  postOffice: string | null;

  @Column({ field: 'pin_code', type: DataType.STRING(16), allowNull: false })
  pinCode: string;

  @Column({ type: DataType.STRING(100), allowNull: false })
  district: string;

  @Column({ type: DataType.STRING(100), allowNull: true })
  taluk: string | null;

  @Default('Kerala')
  @Column({ type: DataType.STRING(100), allowNull: false })
  state: string;

  @Default('India')
  @Column({ type: DataType.STRING(100), allowNull: false })
  country: string;

  @Column({ field: 'official_email', type: DataType.STRING(191), allowNull: false })
  officialEmail: string;

  @Column({ field: 'official_phone', type: DataType.STRING(32), allowNull: false })
  officialPhone: string;

  @Column({ type: DataType.STRING(255), allowNull: true })
  website: string | null;

  @Column({ field: 'principal_name', type: DataType.STRING(150), allowNull: true })
  principalName: string | null;

  @Column({ field: 'principal_contact', type: DataType.STRING(120), allowNull: true })
  principalContact: string | null;

  @Default(true)
  @Column({ field: 'participates_in_cap', type: DataType.BOOLEAN, allowNull: false })
  participatesInCap: boolean;

  @Default(false)
  @Column({ field: 'has_management_route', type: DataType.BOOLEAN, allowNull: false })
  hasManagementRoute: boolean;

  @Default(false)
  @Column({ field: 'has_community_route', type: DataType.BOOLEAN, allowNull: false })
  hasCommunityRoute: boolean;

  @Default(CollegeStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(CollegeStatus)), allowNull: false })
  status: CollegeStatus;

  @Column({ field: 'internal_remarks', type: DataType.TEXT, allowNull: true })
  internalRemarks: string | null;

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

  @BelongsTo(() => CollegeType)
  collegeType: CollegeType;

  @BelongsTo(() => ManagementType)
  managementType: ManagementType | null;

  @BelongsTo(() => MinorityType)
  minorityType: MinorityType | null;

  @HasMany(() => CollegeAdmissionRoute)
  admissionRoutes: CollegeAdmissionRoute[];
}
