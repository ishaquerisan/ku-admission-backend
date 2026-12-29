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
import {
  AdditionalSeatBasis,
  AdditionalSeatUnitScope,
} from './reservation-seat-matrix.enums';

@Table({ tableName: 'additional_seat_rules', underscored: true, timestamps: true })
export class AdditionalSeatRule extends Model<AdditionalSeatRule> {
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

  @Column({ type: DataType.STRING(60), allowNull: false })
  code: string;

  @Column({ type: DataType.STRING(180), allowNull: false })
  name: string;

  @ForeignKey(() => ReservationCategory)
  @Column({ field: 'reservation_category_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationCategoryId: number;

  @Column({
    field: 'seat_basis',
    type: DataType.ENUM(...Object.values(AdditionalSeatBasis)),
    allowNull: false,
  })
  seatBasis: AdditionalSeatBasis;

  @Column({ field: 'seat_value', type: DataType.DECIMAL(10, 4), allowNull: false })
  seatValue: string;

  @Default('SANCTIONED_INTAKE')
  @Column({ field: 'calculation_base', type: DataType.STRING(40), allowNull: false })
  calculationBase: string;

  @Default(AdditionalSeatUnitScope.PER_PROGRAMME)
  @Column({
    field: 'unit_scope',
    type: DataType.ENUM(...Object.values(AdditionalSeatUnitScope)),
    allowNull: false,
  })
  unitScope: AdditionalSeatUnitScope;

  @Default(false)
  @Column({ field: 'is_reassignable', type: DataType.BOOLEAN, allowNull: false })
  isReassignable: boolean;

  @Default(false)
  @Column({ field: 'requires_university_approval', type: DataType.BOOLEAN, allowNull: false })
  requiresUniversityApproval: boolean;

  @Default(1)
  @Column({ field: 'priority_order', type: DataType.INTEGER, allowNull: false })
  priorityOrder: number;

  @Column({ field: 'source_reference', type: DataType.STRING(255), allowNull: true })
  sourceReference: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  notes: string | null;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicyVersion)
  policyVersion: ReservationPolicyVersion;

  @BelongsTo(() => ReservationCategory)
  category: ReservationCategory;
}
