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
import { AdmissionType } from './admission-type.model';
import { AdmissionCycle } from './admission-cycle.model';
import { StreamFormStatus } from './admissions-platform.enums';

@Table({ tableName: 'stream_form_configurations', underscored: true, timestamps: true })
export class StreamFormConfiguration extends Model<StreamFormConfiguration> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @Column({ type: DataType.STRING(180), allowNull: false })
  name: string;

  @Default(1)
  @Column({ type: DataType.INTEGER.UNSIGNED, allowNull: false })
  version: number;

  @Default(StreamFormStatus.DRAFT)
  @Column({ type: DataType.ENUM(...Object.values(StreamFormStatus)), allowNull: false })
  status: StreamFormStatus;

  @Column({ field: 'sections_json', type: DataType.JSON, allowNull: false })
  sectionsJson: Array<Record<string, unknown>>;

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

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle | null;
}
