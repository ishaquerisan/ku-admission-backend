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
import { AdmissionType } from '../../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../../admissions-platform/models/admission-cycle.model';
import { AcademicYear } from '../../academic-years/models/academic-year.model';
import { RankListPolicySet } from './rank-list-policy-set.model';
import { RankListPolicyCategory } from './rank-list-policy-category.model';
import { RankListTieBreakRule } from './rank-list-tie-break-rule.model';
import {
  FinalTiePolicy,
  RankingScope,
  RankListPolicyStatus,
} from './rank-lists.enums';

@Table({ tableName: 'rank_list_policy_versions', underscored: true, timestamps: true })
export class RankListPolicyVersion extends Model<RankListPolicyVersion> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.BIGINT.UNSIGNED)
  id: number;

  @Unique
  @Default(() => crypto.randomUUID())
  @Column({ field: 'public_id', type: DataType.CHAR(36), allowNull: false })
  publicId: string;

  @ForeignKey(() => RankListPolicySet)
  @Column({ field: 'rank_list_policy_set_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  rankListPolicySetId: number;

  @Default(1)
  @Column({ field: 'version_number', type: DataType.INTEGER.UNSIGNED, allowNull: false })
  versionNumber: number;

  @ForeignKey(() => AdmissionType)
  @Column({ field: 'admission_type_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  admissionTypeId: number;

  @ForeignKey(() => AdmissionCycle)
  @Column({ field: 'admission_cycle_id', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  admissionCycleId: number | null;

  @ForeignKey(() => AcademicYear)
  @Column({ field: 'academic_year_id', type: DataType.BIGINT.UNSIGNED, allowNull: false })
  academicYearId: number;

  @Default(RankingScope.COLLEGE_COURSE)
  @Column({
    field: 'ranking_scope',
    type: DataType.ENUM(...Object.values(RankingScope)),
    allowNull: false,
  })
  rankingScope: RankingScope;

  @Default(true)
  @Column({ field: 'include_reserved_in_general', type: DataType.BOOLEAN, allowNull: false })
  includeReservedInGeneral: boolean;

  @Default(true)
  @Column({ field: 'require_published_seat_matrix', type: DataType.BOOLEAN, allowNull: false })
  requirePublishedSeatMatrix: boolean;

  @Default(true)
  @Column({ field: 'allow_provisional_claims', type: DataType.BOOLEAN, allowNull: false })
  allowProvisionalClaims: boolean;

  @Default(FinalTiePolicy.UNIVERSITY_DEFINED_FINAL_RULE)
  @Column({
    field: 'final_tie_policy',
    type: DataType.ENUM(...Object.values(FinalTiePolicy)),
    allowNull: false,
  })
  finalTiePolicy: FinalTiePolicy;

  @Default(true)
  @Column({ field: 'allow_student_self_view', type: DataType.BOOLEAN, allowNull: false })
  allowStudentSelfView: boolean;

  @Default(true)
  @Column({ field: 'show_score_in_public_list', type: DataType.BOOLEAN, allowNull: false })
  showScoreInPublicList: boolean;

  @Column({ field: 'inclusion_config', type: DataType.JSON, allowNull: true })
  inclusionConfig: Record<string, unknown> | null;

  @Column({ field: 'source_reference', type: DataType.STRING(255), allowNull: true })
  sourceReference: string | null;

  @Default(RankListPolicyStatus.DRAFT)
  @Column({
    type: DataType.ENUM(...Object.values(RankListPolicyStatus)),
    allowNull: false,
  })
  status: RankListPolicyStatus;

  @Column({ field: 'submitted_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  submittedBy: number | null;

  @Column({ field: 'submitted_at', type: DataType.DATE, allowNull: true })
  submittedAt: Date | null;

  @Column({ field: 'approved_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  approvedBy: number | null;

  @Column({ field: 'approved_at', type: DataType.DATE, allowNull: true })
  approvedAt: Date | null;

  @Column({ field: 'published_by', type: DataType.BIGINT.UNSIGNED, allowNull: true })
  publishedBy: number | null;

  @Column({ field: 'published_at', type: DataType.DATE, allowNull: true })
  publishedAt: Date | null;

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

  @BelongsTo(() => RankListPolicySet)
  policySet: RankListPolicySet;

  @BelongsTo(() => AdmissionType)
  admissionType: AdmissionType;

  @BelongsTo(() => AdmissionCycle)
  admissionCycle: AdmissionCycle | null;

  @BelongsTo(() => AcademicYear)
  academicYear: AcademicYear;

  @HasMany(() => RankListPolicyCategory)
  categories: RankListPolicyCategory[];

  @HasMany(() => RankListTieBreakRule)
  tieBreakRules: RankListTieBreakRule[];
}
