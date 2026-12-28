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
  UpdatedAt,
} from 'sequelize-typescript';
import { College } from './college.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';

@Table({ tableName: 'college_admission_routes', underscored: true, timestamps: true })
export class CollegeAdmissionRoute extends Model<CollegeAdmissionRoute> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @ForeignKey(() => College)
  @Column({ field: 'college_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  collegeId: number;

  @Column({ field: 'route_code', type: DataType.STRING(50), allowNull: false })
  routeCode: string;

  @Default(true)
  @Column({ field: 'is_enabled', type: DataType.BOOLEAN, allowNull: false })
  isEnabled: boolean;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  academicYearId: number | null;

  @Column({ field: 'approval_reference', type: DataType.STRING(150), allowNull: true })
  approvalReference: string | null;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => College)
  college: College;
}
