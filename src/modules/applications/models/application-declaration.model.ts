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
} from 'sequelize-typescript';
import { Application } from './application.model';

@Table({ tableName: 'application_declarations', underscored: true, timestamps: false })
export class ApplicationDeclaration extends Model<ApplicationDeclaration> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @Column({ field: 'declaration_code', type: DataType.STRING(60), allowNull: false })
  declarationCode: string;

  @Column({ field: 'declaration_version', type: DataType.STRING(32), allowNull: false })
  declarationVersion: string;

  @Column({ field: 'declaration_text_snapshot', type: DataType.TEXT, allowNull: false })
  declarationTextSnapshot: string;

  @Column({ field: 'accepted_by_user_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  acceptedByUserId: number;

  @Default(DataType.NOW)
  @Column({ field: 'accepted_at', type: DataType.DATE, allowNull: false })
  acceptedAt: Date;

  @Column({ field: 'ip_address', type: DataType.STRING(64), allowNull: true })
  ipAddress: string | null;

  @CreatedAt
  @Default(DataType.NOW)
  @Column({ field: 'created_at', type: DataType.DATE, allowNull: false })
  createdAt: Date;

  @BelongsTo(() => Application)
  application: Application;
}
