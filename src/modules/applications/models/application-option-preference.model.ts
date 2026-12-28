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
import { Application } from './application.model';
import { CollegeCourse } from '../../college-courses/models/college-course.model';

@Table({
  tableName: 'application_option_preferences',
  underscored: true,
  timestamps: true,
})
export class ApplicationOptionPreference extends Model<ApplicationOptionPreference> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => Application)
  @Column({ field: 'application_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  applicationId: number;

  @ForeignKey(() => CollegeCourse)
  @Column({ field: 'college_course_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeCourseId: number;

  @Column({ field: 'priority_order', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  priorityOrder: number;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => Application)
  application: Application;

  @BelongsTo(() => CollegeCourse)
  collegeCourse: CollegeCourse;
}
