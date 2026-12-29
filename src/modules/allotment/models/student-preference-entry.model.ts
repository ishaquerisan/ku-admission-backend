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
import { PreferenceListVersion } from './preference-list-version.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';

@Table({ tableName: 'student_preference_entries', underscored: true, timestamps: true })
export class StudentPreferenceEntry extends Model<StudentPreferenceEntry> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => PreferenceListVersion)
  @Column({ field: 'preference_list_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  preferenceListVersionId: number;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  courseOfferingId: number;

  @Column({ field: 'priority_order', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  priorityOrder: number;

  @Column({ field: 'eligibility_status', type: DataType.STRING(60), allowNull: true })
  eligibilityStatus: string | null;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => PreferenceListVersion)
  preferenceListVersion: PreferenceListVersion;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering;
}
