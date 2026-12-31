import {
  AutoIncrement,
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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AllotmentRound } from '../../allotment/models/allotment-round.model';
import { CloseoutStatus } from './post-allotment.enums';

@Table({ tableName: 'post_allotment_closeouts', underscored: true, timestamps: true })
export class PostAllotmentCloseout extends Model<PostAllotmentCloseout> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'closeout_reference', type: DataType.STRING(80), allowNull: false })
  closeoutReference: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => AllotmentRound)
  @Column({ field: 'final_allotment_round_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  finalAllotmentRoundId: number | null;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @Column({ field: 'snapshot_summary_json', type: DataType.JSON, allowNull: false })
  snapshotSummaryJson: Record<string, unknown>;

  @Default(CloseoutStatus.CONFIRMED)
  @Column({
    type: DataType.ENUM(...Object.values(CloseoutStatus)),
    allowNull: false,
  })
  status: CloseoutStatus;

  @Column({ field: 'closed_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  closedBy: number;

  @Default(DataType.NOW)
  @Column({ field: 'closed_at', type: DataType.DATE, allowNull: false })
  closedAt: Date;

  @Column({ type: DataType.TEXT, allowNull: false })
  reason: string;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;
}
