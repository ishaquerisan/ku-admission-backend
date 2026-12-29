import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { User } from '../users/models/user.model';
import { ApplicationCourseEvaluation, EligibilityStatus } from '../eligibility-index/models/application-course-evaluation.model';
import { Application } from '../applications/models/application.model';
import { Course } from '../courses/models/course.model';
import { AdmissionType } from './models/admission-type.model';
import { ProgrammeStructure } from './models/programme-structure.model';
import { AdmissionCycle } from './models/admission-cycle.model';
import { UserAdmissionTypeAssignment } from './models/user-admission-type-assignment.model';
import { QualificationType } from './models/qualification-type.model';
import { StreamRankingPolicy } from './models/stream-ranking-policy.model';
import {
  AdmissionCycleStatus,
  RankingPolicyStatus,
} from './models/admissions-platform.enums';
import { RoundingMode } from '../eligibility-index/models/eligibility-index.enums';
import {
  CreateAdmissionCycleDto,
  CreateAdmissionTypeDto,
  CreateProgrammeStructureDto,
  CreateQualificationTypeDto,
  CreateStreamRankingPolicyDto,
  SetUserAdmissionTypesDto,
  UpdateAdmissionCycleStatusDto,
  UpdateAdmissionTypeDto,
} from './dto/admissions-platform.dto';

const GLOBAL_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'UNIVERSITY_ADMIN']);
const COLLEGE_PORTAL_ROLES = new Set(['COLLEGE_ADMIN', 'COLLEGE_STAFF']);

@Injectable()
export class AdmissionsPlatformService {
  constructor(
    @InjectModel(AdmissionType)
    private readonly admissionTypeModel: typeof AdmissionType,
    @InjectModel(ProgrammeStructure)
    private readonly programmeStructureModel: typeof ProgrammeStructure,
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(UserAdmissionTypeAssignment)
    private readonly assignmentModel: typeof UserAdmissionTypeAssignment,
    @InjectModel(QualificationType)
    private readonly qualificationTypeModel: typeof QualificationType,
    @InjectModel(StreamRankingPolicy)
    private readonly rankingPolicyModel: typeof StreamRankingPolicy,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(User)
    private readonly userModel: typeof User,
    @InjectModel(ApplicationCourseEvaluation)
    private readonly evaluationModel: typeof ApplicationCourseEvaluation,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private isGlobalAdmin(actor: AuthenticatedUser): boolean {
    return (actor.roles ?? []).some((r) => GLOBAL_ADMIN_ROLES.has(r));
  }

  private hasUnrestrictedStreamFallback(actor: AuthenticatedUser): boolean {
    return (actor.roles ?? []).some(
      (r) => GLOBAL_ADMIN_ROLES.has(r) || COLLEGE_PORTAL_ROLES.has(r),
    );
  }

  /**
   * Resolves all admission types and cycles the authenticated user is permitted to access.
   * Enforces strict stream-level RBAC on the backend.
   */
  async getAvailableContextForUser(actor: AuthenticatedUser) {
    const assignments = await this.assignmentModel.findAll({
      where: { userId: actor.id },
      include: [AdmissionType],
    });

    let permittedTypes: AdmissionType[];
    if (this.hasUnrestrictedStreamFallback(actor) && assignments.length === 0) {
      permittedTypes = await this.admissionTypeModel.findAll({
        where: { isActive: true },
        order: [['displayOrder', 'ASC'], ['name', 'ASC']],
      });
    } else {
      permittedTypes = assignments
        .map((a) => a.admissionType)
        .filter((t): t is AdmissionType => Boolean(t && t.isActive))
        .sort((a, b) => a.displayOrder - b.displayOrder);
    }

    const permittedTypeIds = permittedTypes.map((t) => t.id);
    const cycles =
      permittedTypeIds.length > 0
        ? await this.cycleModel.findAll({
            where: {
              admissionTypeId: { [Op.in]: permittedTypeIds },
              status: { [Op.ne]: AdmissionCycleStatus.ARCHIVED },
            },
            include: [AdmissionType, AcademicYear],
            order: [['createdAt', 'DESC']],
          })
        : [];

    return {
      isGlobalScope: this.isGlobalAdmin(actor) && assignments.length === 0,
      admissionTypes: permittedTypes,
      admissionCycles: cycles,
    };
  }

  async assertUserCanAccessAdmissionType(
    actor: AuthenticatedUser,
    admissionTypeId: number,
  ): Promise<void> {
    const assignments = await this.assignmentModel.findAll({
      where: { userId: actor.id },
    });
    if (this.hasUnrestrictedStreamFallback(actor) && assignments.length === 0) {
      return;
    }
    const allowed = assignments.some((a) => a.admissionTypeId === admissionTypeId);
    if (!allowed) {
      throw new ForbiddenException(
        'Access denied: you are not authorised for this admission stream.',
      );
    }
  }

  // =========================================================================
  // ADMISSION TYPES
  // =========================================================================
  async listAdmissionTypes() {
    return this.admissionTypeModel.findAll({
      order: [['displayOrder', 'ASC'], ['name', 'ASC']],
    });
  }

  async createAdmissionType(dto: CreateAdmissionTypeDto, actor: AuthenticatedUser) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.admissionTypeModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Admission type '${code}' already exists.`);

    const created = await this.admissionTypeModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      displayOrder: dto.displayOrder ?? 10,
      enabledModules: dto.enabledModules ?? ['courses', 'qualifications', 'applications', 'eligibility', 'index_rules', 'ranking_policy'],
      isActive: true,
      isSystemDefined: false,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as AdmissionType);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMISSION_TYPE_CREATED',
      module: 'admissions_platform',
      resourceType: 'admission_type',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateAdmissionType(
    publicId: string,
    dto: UpdateAdmissionTypeDto,
    actor: AuthenticatedUser,
  ) {
    const record = await this.admissionTypeModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Admission type not found.');

    await record.update({
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description?.trim() ?? null } : {}),
      ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      ...(dto.enabledModules !== undefined ? { enabledModules: dto.enabledModules } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      updatedBy: actor.id,
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMISSION_TYPE_UPDATED',
      module: 'admissions_platform',
      resourceType: 'admission_type',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return record;
  }

  // =========================================================================
  // PROGRAMME STRUCTURES
  // =========================================================================
  async listProgrammeStructures() {
    return this.programmeStructureModel.findAll({
      order: [['name', 'ASC']],
    });
  }

  async createProgrammeStructure(dto: CreateProgrammeStructureDto, actor: AuthenticatedUser) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.programmeStructureModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Programme structure '${code}' already exists.`);

    const created = await this.programmeStructureModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      durationValue: dto.durationValue,
      durationUnit: dto.durationUnit,
      levelOrAward: dto.levelOrAward?.trim() ?? null,
      isActive: true,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as ProgrammeStructure);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'PROGRAMME_STRUCTURE_CREATED',
      module: 'admissions_platform',
      resourceType: 'programme_structure',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, name: created.name },
    });

    return created;
  }

  // =========================================================================
  // ADMISSION CYCLES
  // =========================================================================
  async listAdmissionCycles(admissionTypePublicId?: string) {
    const where: Record<string, unknown> = {};
    if (admissionTypePublicId) {
      const at = await this.admissionTypeModel.findOne({
        where: { publicId: admissionTypePublicId },
      });
      if (!at) return [];
      where.admissionTypeId = at.id;
    }

    return this.cycleModel.findAll({
      where,
      include: [AdmissionType, AcademicYear],
      order: [['createdAt', 'DESC']],
    });
  }

  async createAdmissionCycle(dto: CreateAdmissionCycleDto, actor: AuthenticatedUser) {
    const [admType, year] = await Promise.all([
      this.admissionTypeModel.findOne({ where: { publicId: dto.admissionTypePublicId } }),
      this.academicYearModel.findOne({ where: { publicId: dto.academicYearPublicId } }),
    ]);
    if (!admType) throw new NotFoundException('Admission type not found.');
    if (!year) throw new NotFoundException('Academic year not found.');

    const code = dto.code.trim().toUpperCase();
    const exists = await this.cycleModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Admission cycle '${code}' already exists.`);

    const created = await this.cycleModel.create({
      admissionTypeId: admType.id,
      academicYearId: year.id,
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      status: AdmissionCycleStatus.DRAFT,
      applicationStartsAt: dto.applicationStartsAt ? new Date(dto.applicationStartsAt) : null,
      applicationEndsAt: dto.applicationEndsAt ? new Date(dto.applicationEndsAt) : null,
      configurationVersion: 1,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as AdmissionCycle);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMISSION_CYCLE_CREATED',
      module: 'admissions_platform',
      resourceType: 'admission_cycle',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, admissionType: admType.code, academicYear: year.code },
    });

    return this.cycleModel.findByPk(created.id, { include: [AdmissionType, AcademicYear] });
  }

  async updateAdmissionCycleStatus(
    publicId: string,
    dto: UpdateAdmissionCycleStatusDto,
    actor: AuthenticatedUser,
  ) {
    const cycle = await this.cycleModel.findOne({
      where: { publicId },
      include: [AdmissionType, AcademicYear],
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');

    await cycle.update({ status: dto.status, updatedBy: actor.id });
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMISSION_CYCLE_STATUS_CHANGED',
      module: 'admissions_platform',
      resourceType: 'admission_cycle',
      resourcePublicId: cycle.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { status: dto.status },
    });
    return cycle;
  }

  // =========================================================================
  // USER STREAM ASSIGNMENTS
  // =========================================================================
  async setUserAdmissionTypes(
    userPublicId: string,
    dto: SetUserAdmissionTypesDto,
    actor: AuthenticatedUser,
  ) {
    const targetUser = await this.userModel.findOne({ where: { publicId: userPublicId } });
    if (!targetUser) throw new NotFoundException('User not found.');

    const types = await this.admissionTypeModel.findAll({
      where: { publicId: { [Op.in]: dto.admissionTypePublicIds } },
    });

    await this.assignmentModel.destroy({ where: { userId: targetUser.id } });
    for (const t of types) {
      await this.assignmentModel.create({
        userId: targetUser.id,
        admissionTypeId: t.id,
        canManage: dto.canManage ?? false,
        assignedBy: actor.id,
      } as unknown as UserAdmissionTypeAssignment);
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'USER_ADMISSION_TYPES_UPDATED',
      module: 'admissions_platform',
      resourceType: 'user',
      resourcePublicId: targetUser.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { admissionTypeCodes: types.map((t) => t.code) },
    });

    return types;
  }

  // =========================================================================
  // QUALIFICATION TYPES (LEVEL 3 SHARED FRAMEWORK)
  // =========================================================================
  async listQualificationTypes() {
    return this.qualificationTypeModel.findAll({ order: [['name', 'ASC']] });
  }

  async createQualificationType(dto: CreateQualificationTypeDto, actor: AuthenticatedUser) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.qualificationTypeModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Qualification type '${code}' already exists.`);

    const created = await this.qualificationTypeModel.create({
      code,
      name: dto.name.trim(),
      level: dto.level,
      resultFormat: dto.resultFormat,
      description: dto.description?.trim() ?? null,
      isActive: true,
    } as unknown as QualificationType);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'QUALIFICATION_TYPE_CREATED',
      module: 'admissions_platform',
      resourceType: 'qualification_type',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code },
    });

    return created;
  }

  // =========================================================================
  // STREAM RANKING POLICIES (LAYER C — INDEPENDENT PER STREAM/CYCLE)
  // =========================================================================
  async listRankingPolicies(admissionTypePublicId?: string) {
    const where: Record<string, unknown> = {};
    if (admissionTypePublicId) {
      const at = await this.admissionTypeModel.findOne({
        where: { publicId: admissionTypePublicId },
      });
      if (!at) return [];
      where.admissionTypeId = at.id;
    }

    return this.rankingPolicyModel.findAll({
      where,
      include: [AdmissionType, AdmissionCycle],
      order: [['createdAt', 'DESC']],
    });
  }

  async createRankingPolicy(dto: CreateStreamRankingPolicyDto, actor: AuthenticatedUser) {
    const admType = await this.admissionTypeModel.findOne({
      where: { publicId: dto.admissionTypePublicId },
    });
    if (!admType) throw new NotFoundException('Admission type not found.');

    await this.assertUserCanAccessAdmissionType(actor, admType.id);

    let cycle: AdmissionCycle | null = null;
    if (dto.admissionCyclePublicId) {
      cycle = await this.cycleModel.findOne({ where: { publicId: dto.admissionCyclePublicId } });
      if (!cycle) throw new NotFoundException('Admission cycle not found.');
      if (cycle.admissionTypeId !== admType.id) {
        throw new BadRequestException(
          'Cross-stream mismatch: admission cycle does not belong to the selected admission type.',
        );
      }
    }

    const latest = await this.rankingPolicyModel.findOne({
      where: {
        admissionTypeId: admType.id,
        policyCode: dto.policyCode.trim().toUpperCase(),
      },
      order: [['version', 'DESC']],
    });

    const created = await this.rankingPolicyModel.create({
      admissionTypeId: admType.id,
      admissionCycleId: cycle ? cycle.id : null,
      policyCode: dto.policyCode.trim().toUpperCase(),
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      version: latest ? latest.version + 1 : 1,
      status: RankingPolicyStatus.DRAFT,
      rankingScoreSource: dto.rankingScoreSource,
      rankingGrouping: dto.rankingGrouping,
      applyWeightage: dto.applyWeightage ?? true,
      applyAttemptDeduction: dto.applyAttemptDeduction ?? true,
      precisionScale: dto.precisionScale ?? 4,
      roundingMode: dto.roundingMode ?? RoundingMode.HALF_UP,
      tieBreakSequence: dto.tieBreakSequence ?? ['CONCERNED_SUBJECT_MARKS', 'ENGLISH_MARKS', 'DATE_OF_BIRTH'],
      policyConfig: dto.policyConfig ?? null,
      createdBy: actor.id,
    } as unknown as StreamRankingPolicy);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STREAM_RANKING_POLICY_CREATED',
      module: 'admissions_platform',
      resourceType: 'stream_ranking_policy',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { admissionType: admType.code, policyCode: created.policyCode, version: created.version },
    });

    return this.rankingPolicyModel.findByPk(created.id, { include: [AdmissionType, AdmissionCycle] });
  }

  async publishRankingPolicy(publicId: string, actor: AuthenticatedUser) {
    const policy = await this.rankingPolicyModel.findOne({
      where: { publicId },
      include: [AdmissionType, AdmissionCycle],
    });
    if (!policy) throw new NotFoundException('Stream ranking policy not found.');

    await this.assertUserCanAccessAdmissionType(actor, policy.admissionTypeId);

    if (policy.status === RankingPolicyStatus.PUBLISHED) {
      throw new BadRequestException('Policy is already published and immutable.');
    }

    // Supersede any previously published policy for the same admissionType + cycle scope
    await this.rankingPolicyModel.update(
      { status: RankingPolicyStatus.SUPERSEDED },
      {
        where: {
          admissionTypeId: policy.admissionTypeId,
          admissionCycleId: policy.admissionCycleId,
          status: RankingPolicyStatus.PUBLISHED,
          id: { [Op.ne]: policy.id },
        },
      },
    );

    await policy.update({
      status: RankingPolicyStatus.PUBLISHED,
      publishedBy: actor.id,
      publishedAt: new Date(),
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STREAM_RANKING_POLICY_PUBLISHED',
      module: 'admissions_platform',
      resourceType: 'stream_ranking_policy',
      resourcePublicId: policy.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { admissionType: policy.admissionType.code, policyCode: policy.policyCode },
    });

    return policy;
  }

  /**
   * Resolves the published ranking policy strictly for the given admissionType (+ optional cycle).
   * NEVER falls back to UG or any other stream's ranking policy.
   */
  async resolvePublishedRankingPolicy(
    admissionTypeId: number,
    admissionCycleId?: number | null,
  ): Promise<StreamRankingPolicy | null> {
    if (admissionCycleId) {
      const cyclePolicy = await this.rankingPolicyModel.findOne({
        where: {
          admissionTypeId,
          admissionCycleId,
          status: RankingPolicyStatus.PUBLISHED,
        },
        order: [['version', 'DESC']],
      });
      if (cyclePolicy) return cyclePolicy;
    }

    return this.rankingPolicyModel.findOne({
      where: {
        admissionTypeId,
        admissionCycleId: null,
        status: RankingPolicyStatus.PUBLISHED,
      },
      order: [['version', 'DESC']],
    });
  }

  /**
   * Level 6 Read-Only Integration Contract (Section 14).
   * Prepares verified inputs for future Level 6 rank-list generation without generating rank lists.
   */
  async getLevel6RankingInputs(cyclePublicId: string, actor: AuthenticatedUser) {
    const cycle = await this.cycleModel.findOne({
      where: { publicId: cyclePublicId },
      include: [AdmissionType, AcademicYear],
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');

    await this.assertUserCanAccessAdmissionType(actor, cycle.admissionTypeId);

    const rankingPolicy = await this.resolvePublishedRankingPolicy(
      cycle.admissionTypeId,
      cycle.id,
    );

    const evaluations = await this.evaluationModel.findAll({
      where: {
        isCurrent: true,
        eligibilityStatus: EligibilityStatus.ELIGIBLE,
      },
      include: [
        {
          model: Application,
          where: { academicYearId: cycle.academicYearId },
          required: true,
        },
        { model: Course, attributes: ['publicId', 'programmeCode', 'programmeName'] },
      ],
      limit: 500,
    });

    return {
      contractVersion: '1.0',
      readyForLevel6: Boolean(rankingPolicy),
      missingPolicyMessage: rankingPolicy
        ? null
        : `No PUBLISHED ranking policy exists for stream '${cycle.admissionType.code}'. Configure and publish a stream ranking policy before Level 6 rank generation.`,
      admissionType: {
        publicId: cycle.admissionType.publicId,
        code: cycle.admissionType.code,
        name: cycle.admissionType.name,
      },
      admissionCycle: {
        publicId: cycle.publicId,
        code: cycle.code,
        name: cycle.name,
        status: cycle.status,
      },
      academicYear: {
        publicId: cycle.academicYear.publicId,
        code: cycle.academicYear.code,
        name: cycle.academicYear.name,
      },
      rankingPolicy: rankingPolicy
        ? {
            publicId: rankingPolicy.publicId,
            policyCode: rankingPolicy.policyCode,
            version: rankingPolicy.version,
            rankingScoreSource: rankingPolicy.rankingScoreSource,
            rankingGrouping: rankingPolicy.rankingGrouping,
            applyWeightage: rankingPolicy.applyWeightage,
            applyAttemptDeduction: rankingPolicy.applyAttemptDeduction,
            tieBreakSequence: rankingPolicy.tieBreakSequence,
          }
        : null,
      eligibleEvaluationsCount: evaluations.length,
      eligibleEvaluations: evaluations.map((ev) => ({
        evaluationPublicId: ev.publicId,
        applicationPublicId: ev.application.publicId,
        applicationNumber: ev.application.applicationNumber,
        coursePublicId: ev.course.publicId,
        courseCode: ev.course.programmeCode,
        courseName: ev.course.programmeName,
        eligibilityStatus: ev.eligibilityStatus,
        baseIndexMark: ev.baseIndexMark,
        totalWeightage: ev.totalWeightage,
        attemptDeduction: ev.attemptDeduction,
        finalRankingMark: ev.finalRankingMark,
        ruleVersion: ev.ruleVersion,
      })),
    };
  }
}
