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
import { ReservationPolicyVersion } from './reservation-policy-version.model';
import { CollegeType } from '../../colleges/models/college-type.model';
import { ManagementType } from '../../colleges/models/management-type.model';
import { MinorityType } from '../../colleges/models/minority-type.model';
import { Course } from '../../courses/models/course.model';
import { CollegeCourseOffering } from '../../college-courses/models/college-course-offering.model';
import { ProgrammeStructure } from '../../admissions-platform/models/programme-structure.model';

@Table({ tableName: 'reservation_policy_applicability', underscored: true, timestamps: true })
export class ReservationPolicyApplicability extends Model<ReservationPolicyApplicability> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => ReservationPolicyVersion)
  @Column({ field: 'reservation_policy_version_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  reservationPolicyVersionId: number;

  @ForeignKey(() => CollegeType)
  @Column({ field: 'college_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  collegeTypeId: number | null;

  @ForeignKey(() => ManagementType)
  @Column({ field: 'management_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  managementTypeId: number | null;

  @Column({ field: 'minority_status', type: DataType.BOOLEAN, allowNull: true })
  minorityStatus: boolean | null;

  @ForeignKey(() => MinorityType)
  @Column({ field: 'minority_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  minorityTypeId: number | null;

  @Column({ field: 'institution_category', type: DataType.STRING(100), allowNull: true })
  institutionCategory: string | null;

  @Column({ type: DataType.STRING(100), allowNull: true })
  district: string | null;

  @ForeignKey(() => Course)
  @Column({ field: 'course_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  courseId: number | null;

  @ForeignKey(() => CollegeCourseOffering)
  @Column({ field: 'college_course_offering_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  collegeCourseOfferingId: number | null;

  @ForeignKey(() => ProgrammeStructure)
  @Column({ field: 'programme_structure_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  programmeStructureId: number | null;

  @Default(100)
  @Column({ field: 'priority_rank', type: DataType.INTEGER, allowNull: false })
  priorityRank: number;

  @Default(true)
  @Column({ field: 'is_active', type: DataType.BOOLEAN, allowNull: false })
  isActive: boolean;

  @CreatedAt
  @Column({ field: 'created_at', type: DataType.DATE })
  createdAt: Date;

  @UpdatedAt
  @Column({ field: 'updated_at', type: DataType.DATE })
  updatedAt: Date;

  @BelongsTo(() => ReservationPolicyVersion)
  policyVersion: ReservationPolicyVersion;

  @BelongsTo(() => CollegeType)
  collegeType: CollegeType | null;

  @BelongsTo(() => ManagementType)
  managementType: ManagementType | null;

  @BelongsTo(() => MinorityType)
  minorityType: MinorityType | null;

  @BelongsTo(() => Course)
  course: Course | null;

  @BelongsTo(() => CollegeCourseOffering)
  offering: CollegeCourseOffering | null;

  @BelongsTo(() => ProgrammeStructure)
  programmeStructure: ProgrammeStructure | null;
}
