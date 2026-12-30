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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { Course } from '../../courses/models/course.model';
import { TrialRegistrationStatus } from './section-admin.enums';

@Table({ tableName: 'trial_registrations', underscored: true, timestamps: true })
export class TrialRegistration extends Model<TrialRegistration> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @Unique
  @Column({ field: 'trial_code', type: DataType.STRING(80), allowNull: false })
  trialCode: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionCycleId: number;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseId: number | null;

  @Column({ field: 'candidate_name', type: DataType.STRING(150), allowNull: false })
  candidateName: string;

  @Column({ field: 'sample_payload_json', type: DataType.JSON, allowNull: false })
  samplePayloadJson: Record<string, unknown>;

  @Column({ field: 'simulation_result_json', type: DataType.JSON, allowNull: true })
  simulationResultJson: Record<string, unknown> | null;

  @Default(TrialRegistrationStatus.ACTIVE_TRIAL)
  @Column({
    type: DataType.ENUM(...Object.values(TrialRegistrationStatus)),
    allowNull: false,
  })
  status: TrialRegistrationStatus;

  @Column({ field: 'created_by', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  createdBy: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Course)
  course: Course | null;
}
