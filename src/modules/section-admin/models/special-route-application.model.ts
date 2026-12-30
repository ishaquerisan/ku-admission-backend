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
import { SpecialAdmissionRoute } from './special-admission-route.model';
import { Application } from '../../applications/models/application.model';
import { SpecialRouteApplicationStatus } from './section-admin.enums';

@Table({ tableName: 'special_route_applications', underscored: true, timestamps: true })
export class SpecialRouteApplication extends Model<SpecialRouteApplication> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => SpecialAdmissionRoute)
  @Column({ field: 'route_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  routeId: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @Column({ field: 'claim_details_json', type: DataType.JSON, allowNull: true })
  claimDetailsJson: Record<string, unknown> | null;

  @Column({ field: 'evidence_reference', type: DataType.STRING(255), allowNull: true })
  evidenceReference: string | null;

  @Column({ field: 'evaluated_score', type: DataType.DECIMAL(10, 4), allowNull: true })
  evaluatedScore: string | null;

  @Default(SpecialRouteApplicationStatus.SUBMITTED)
  @Column({
    type: DataType.ENUM(...Object.values(SpecialRouteApplicationStatus)),
    allowNull: false,
  })
  status: SpecialRouteApplicationStatus;

  @Column({ field: 'evaluated_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  evaluatedBy: number | null;

  @Column({ field: 'evaluated_at', type: DataType.DATE, allowNull: true })
  evaluatedAt: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  remarks: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => SpecialAdmissionRoute)
  route: SpecialAdmissionRoute;

  @BelongsTo(() => Application)
  application: Application;
}
