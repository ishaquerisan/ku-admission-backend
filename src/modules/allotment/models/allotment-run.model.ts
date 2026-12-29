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
import { AllotmentRound } from './allotment-round.model';
import { AllotmentPolicyVersion } from './allotment-policy-version.model';
import { AllotmentRunPhase } from './allotment-run-phase.model';
import { AllotmentResult } from './allotment-result.model';
import { SeatPoolMovement } from './seat-pool-movement.model';
import { AllotmentRunMode, AllotmentRunStatus } from './allotment.enums';

@Table({ tableName: 'allotment_runs', underscored: true, timestamps: true })
export class AllotmentRun extends Model<AllotmentRun> {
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

  @ForeignKey(() => AllotmentRound)
  @Column({ field: 'allotment_round_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  allotmentRoundId: number;

  @ForeignKey(() => AllotmentPolicyVersion)
  @Column({ field: 'policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  policyVersionId: number | null;

  @Unique
  @Column({ field: 'run_number', type: DataType.STRING(60), allowNull: false })
  runNumber: string;

  @Default(AllotmentRunMode.TRIAL)
  @Column({
    field: 'run_mode',
    type: DataType.ENUM(...Object.values(AllotmentRunMode)),
    allowNull: false,
  })
  runMode: AllotmentRunMode;

  @Default(AllotmentRunStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(AllotmentRunStatus)),
    allowNull: false,
  })
  status: AllotmentRunStatus;

  @Default(0)
  @Column({ field: 'iterations_executed', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  iterationsExecuted: number;

  @Default(0)
  @Column({ field: 'total_candidates', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalCandidates: number;

  @Default(0)
  @Column({ field: 'allotted_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  allottedCount: number;

  @Default(0)
  @Column({ field: 'upgraded_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  upgradedCount: number;

  @Default(0)
  @Column({ field: 'unallotted_count', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  unallottedCount: number;

  @Default(0)
  @Column({ field: 'total_seats', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  totalSeats: number;

  @Default(0)
  @Column({ field: 'vacant_seats', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  vacantSeats: number;

  @Column({ field: 'input_snapshot', type: DataType.JSON, allowNull: true })
  inputSnapshot: Record<string, unknown> | null;

  @Column({ field: 'validation_report', type: DataType.JSON, allowNull: true })
  validationReport: Record<string, unknown> | null;

  @Column({ field: 'pool_summary_snapshot', type: DataType.JSON, allowNull: true })
  poolSummarySnapshot: Array<Record<string, unknown>> | null;

  @Column({ field: 'error_summary', type: DataType.TEXT, allowNull: true })
  errorSummary: string | null;

  @Column({ field: 'started_at', type: DataType.DATE, allowNull: true })
  startedAt: Date | null;

  @Column({ field: 'completed_at', type: DataType.DATE, allowNull: true })
  completedAt: Date | null;

  @Column({ field: 'executed_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  executedBy: number | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  publishedBy: number | null;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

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

  @BelongsTo(() => AllotmentRound)
  round: AllotmentRound;

  @BelongsTo(() => AllotmentPolicyVersion)
  policyVersion: AllotmentPolicyVersion | null;

  @HasMany(() => AllotmentRunPhase)
  phases: AllotmentRunPhase[];

  @HasMany(() => AllotmentResult)
  results: AllotmentResult[];

  @HasMany(() => SeatPoolMovement)
  movements: SeatPoolMovement[];
}
