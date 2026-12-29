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
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AllotmentPolicyStatus } from './allotment.enums';

@Table({ tableName: 'allotment_policy_versions', underscored: true, timestamps: true })
export class AllotmentPolicyVersion extends Model<AllotmentPolicyVersion> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'policy_name', type: DataType.STRING(200), allowNull: false })
  policyName: string;

  @Default(true)
  @Column({ field: 'include_reserved_in_general', type: DataType.BOOLEAN, allowNull: false })
  includeReservedInGeneral: boolean;

  @Default(true)
  @Column({ field: 'allow_category_upgrades', type: DataType.BOOLEAN, allowNull: false })
  allowCategoryUpgrades: boolean;

  @Default(true)
  @Column({ field: 'allow_open_upgrades', type: DataType.BOOLEAN, allowNull: false })
  allowOpenUpgrades: boolean;

  @Default(true)
  @Column({ field: 'freeze_first_preference', type: DataType.BOOLEAN, allowNull: false })
  freezeFirstPreference: boolean;

  @Default(false)
  @Column({ field: 'require_locked_preferences', type: DataType.BOOLEAN, allowNull: false })
  requireLockedPreferences: boolean;

  @Default(false)
  @Column({ field: 'enable_conversion_in_round', type: DataType.BOOLEAN, allowNull: false })
  enableConversionInRound: boolean;

  @Column({ field: 'category_processing_order', type: DataType.JSON, allowNull: true })
  categoryProcessingOrder: string[] | null;

  @Default(50)
  @Column({ field: 'max_reconciliation_iterations', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  maxReconciliationIterations: number;

  @Default(AllotmentPolicyStatus.PUBLISHED)
  @Column({
    type: DataType.ENUM(...Object.values(AllotmentPolicyStatus)),
    allowNull: false,
  })
  status: AllotmentPolicyStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  createdBy: number | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;
}
