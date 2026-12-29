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
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AllotmentRun } from './allotment-run.model';
import { AllotmentRoundStatus, AllotmentRoundType } from './allotment.enums';

@Table({ tableName: 'allotment_rounds', underscored: true, timestamps: true })
export class AllotmentRound extends Model<AllotmentRound> {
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

  @Column({ field: 'round_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  roundNumber: number;

  @Column({ field: 'round_code', type: DataType.STRING(60), allowNull: false })
  roundCode: string;

  @Column({ field: 'round_name', type: DataType.STRING(180), allowNull: false })
  roundName: string;

  @Default(AllotmentRoundType.FIRST)
  @Column({
    field: 'round_type',
    type: DataType.ENUM(...Object.values(AllotmentRoundType)),
    allowNull: false,
  })
  roundType: AllotmentRoundType;

  @Default(true)
  @Column({ field: 'allow_preference_edit', type: DataType.BOOLEAN, allowNull: false })
  allowPreferenceEdit: boolean;

  @Default(true)
  @Column({ field: 'allow_upgrades', type: DataType.BOOLEAN, allowNull: false })
  allowUpgrades: boolean;

  @Default(false)
  @Column({ field: 'enable_vacancy_conversion', type: DataType.BOOLEAN, allowNull: false })
  enableVacancyConversion: boolean;

  @Default(AllotmentRoundStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(AllotmentRoundStatus)),
    allowNull: false,
  })
  status: AllotmentRoundStatus;

  @Column({ field: 'opens_at', type: DataType.DATE, allowNull: true })
  opensAt: Date | null;

  @Column({ field: 'closes_at', type: DataType.DATE, allowNull: true })
  closesAt: Date | null;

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

  @HasMany(() => AllotmentRun)
  runs: AllotmentRun[];
}
