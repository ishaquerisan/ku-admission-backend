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
import { ReservationPolicyVersion } from './reservation-policy-version.model';
import { ReservationCategory } from '../../applications/models/reservation-category.model';

@Table({ tableName: 'reservation_conversion_rules', underscored: true, timestamps: true })
export class ReservationConversionRule extends Model<ReservationConversionRule> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ReservationPolicyVersion)
  @Column({ field: 'reservation_policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationPolicyVersionId: number;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'source_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  sourceCategoryId: number;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'target_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  targetCategoryId: number;

  @Default(1)
  @Column({ field: 'conversion_sequence', type: DataType.INTEGER, allowNull: false })
  conversionSequence: number;

  @Column({ field: 'conversion_condition', type: DataType.STRING(255), allowNull: true })
  conversionCondition: string | null;

  @Default(false)
  @Column({ field: 'requires_special_allotment', type: DataType.BOOLEAN, allowNull: false })
  requiresSpecialAllotment: boolean;

  @Default(false)
  @Column({ field: 'requires_public_notification', type: DataType.BOOLEAN, allowNull: false })
  requiresPublicNotification: boolean;

  @Default('ALLOTMENT_VACANCY')
  @Column({ field: 'effective_stage', type: DataType.STRING(80), allowNull: false })
  effectiveStage: string;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @Column({ field: 'source_reference', type: DataType.STRING(255), allowNull: true })
  sourceReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicyVersion)
  policyVersion: ReservationPolicyVersion;

  @BelongsTo(() => ReservationCategory, 'sourceCategoryId')
  sourceCategory: ReservationCategory;

  @BelongsTo(() => ReservationCategory, 'targetCategoryId')
  targetCategory: ReservationCategory;
}
