import {
  AutoIncrement,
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
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { SpecialRouteCategory, SpecialRouteStatus } from './section-admin.enums';
import { SpecialRouteApplication } from './special-route-application.model';

@Table({ tableName: 'special_admission_routes', underscored: true, timestamps: true })
export class SpecialAdmissionRoute extends Model<SpecialAdmissionRoute> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Column({ field: 'route_code', type: DataType.STRING(60), allowNull: false })
  routeCode: string;

  @Column({ field: 'route_name', type: DataType.STRING(180), allowNull: false })
  routeName: string;

  @Column({
    field: 'route_category',
    type: DataType.ENUM(...Object.values(SpecialRouteCategory)),
    allowNull: false,
  })
  routeCategory: SpecialRouteCategory;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @Column({ field: 'policy_order_reference', type: DataType.STRING(120), allowNull: false })
  policyOrderReference: string;

  @Column({ field: 'seat_pool_code', type: DataType.STRING(60), allowNull: true })
  seatPoolCode: string | null;

  @Default(false)
  @Column({ field: 'is_additional_over_intake', type: DataType.BOOLEAN, allowNull: false })
  isAdditionalOverIntake: boolean;

  @Default(false)
  @Column({ field: 'participates_in_central_allotment', type: DataType.BOOLEAN, allowNull: false })
  participatesInCentralAllotment: boolean;

  @Column({ field: 'responsible_section', type: DataType.STRING(120), allowNull: false })
  responsibleSection: string;

  @Column({ field: 'rules_config_json', type: DataType.JSON, allowNull: true })
  rulesConfigJson: Record<string, unknown> | null;

  @Default(SpecialRouteStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(SpecialRouteStatus)),
    allowNull: false,
  })
  status: SpecialRouteStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  createdBy: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @HasMany(() => SpecialRouteApplication)
  applications: SpecialRouteApplication[];
}
