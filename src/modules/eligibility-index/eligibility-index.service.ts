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
import { Course } from '../courses/models/course.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { ExaminationScheme } from '../education-boards/models/examination-scheme.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { Application, ApplicationStatus } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../applications/models/application-subject-mark.model';
import { ApplicationClaim, ApplicationClaimStatus } from '../applications/models/application-claim.model';
import { ApplicationDocument } from '../applications/models/application-document.model';
import {
  CalculationRuleSet,
  RoundingMode,
  RuleSetStatus,
} from './models/calculation-rule-set.model';
import { ProgrammeEligibilityRule } from './models/programme-eligibility-rule.model';
import { BoardCalculationRule } from './models/board-calculation-rule.model';
import { ProgrammeIndexRule } from './models/programme-index-rule.model';
import { WeightageRule } from './models/weightage-rule.model';
import { AttemptDeductionRule } from './models/attempt-deduction-rule.model';
import { CalculationRuleApproval } from './models/calculation-rule-approval.model';
import {
  ApplicationCourseEvaluation,
  CalculationStatus,
  EligibilityStatus,
  EvaluationMode,
} from './models/application-course-evaluation.model';
import { CalculationBatch, CalculationBatchStatus } from './models/calculation-batch.model';
import {
  CalculationEngineService,
  EngineApplicationInput,
  EngineEvaluationOutput,
  EngineRuleContext,
} from './calculation-engine.service';
import {
  CreateRuleSetDto,
  QueryEvaluationsDto,
  QueryRuleSetsDto,
  RecalculateEvaluationDto,
  RuleSetActionRemarksDto,
  RunBatchEvaluationDto,
  SimulateRuleSetDto,
  UpdateRuleSetDto,
  UpsertAttemptDeductionRuleDto,
  UpsertBoardRuleDto,
  UpsertEligibilityRuleDto,
  UpsertProgrammeIndexRuleDto,
  UpsertWeightageRuleDto,
} from './dto/eligibility-index.dto';

const EVALUATABLE_APPLICATION_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.SUBMITTED,
  ApplicationStatus.AWAITING_PAYMENT,
  ApplicationStatus.COMPLETED,
];

@Injectable()
export class EligibilityIndexService {
  constructor(
    @InjectModel(CalculationRuleSet)
    private readonly ruleSetModel: typeof CalculationRuleSet,
    @InjectModel(ProgrammeEligibilityRule)
    private readonly eligibilityRuleModel: typeof ProgrammeEligibilityRule,
    @InjectModel(BoardCalculationRule)
    private readonly boardRuleModel: typeof BoardCalculationRule,
    @InjectModel(ProgrammeIndexRule)
    private readonly indexRuleModel: typeof ProgrammeIndexRule,
    @InjectModel(WeightageRule)
    private readonly weightageRuleModel: typeof WeightageRule,
    @InjectModel(AttemptDeductionRule)
    private readonly attemptRuleModel: typeof AttemptDeductionRule,
    @InjectModel(CalculationRuleApproval)
    private readonly approvalModel: typeof CalculationRuleApproval,
    @InjectModel(ApplicationCourseEvaluation)
    private readonly evaluationModel: typeof ApplicationCourseEvaluation,
    @InjectModel(CalculationBatch)
    private readonly batchModel: typeof CalculationBatch,
    @InjectModel(Application)
    private readonly applicationModel: typeof Application,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(College)
    private readonly collegeModel: typeof College,
    @InjectModel(CollegeCourse)
    private readonly collegeCourseModel: typeof CollegeCourse,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    private readonly engine: CalculationEngineService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private assertEditableRuleSet(ruleSet: CalculationRuleSet): void {
    if (
      ruleSet.status === RuleSetStatus.PUBLISHED ||
      ruleSet.status === RuleSetStatus.RETIRED ||
      ruleSet.status === RuleSetStatus.APPROVED
    ) {
      throw new BadRequestException(
        `Rule set in status ${ruleSet.status} is immutable. Create a new version to make changes.`,
      );
    }
  }

  private async getRuleSetOrThrow(publicId: string): Promise<CalculationRuleSet> {
    const ruleSet = await this.ruleSetModel.findOne({
      where: { publicId },
      include: [
        { model: AcademicYear },
        { model: ProgrammeEligibilityRule, include: [Course, AcademicStream] },
        { model: BoardCalculationRule, include: [EducationBoard, ExaminationScheme] },
        { model: ProgrammeIndexRule, include: [Course, EducationBoard] },
        { model: WeightageRule },
        { model: AttemptDeductionRule },
      ],
    });
    if (!ruleSet) {
      throw new NotFoundException('Calculation rule set not found');
    }
    return ruleSet;
  }

  async listRuleSets(query: QueryRuleSetsDto) {
    const where: Record<string, unknown> = {};
    if (query.academicYearId) where.academicYearId = query.academicYearId;
    if (query.status) where.status = query.status;

    return this.ruleSetModel.findAll({
      where,
      include: [{ model: AcademicYear }],
      order: [
        ['academicYearId', 'DESC'],
        ['versionNumber', 'DESC'],
        ['id', 'DESC'],
      ],
    });
  }

  private async resolveAcademicYearId(id?: number, publicId?: string): Promise<number> {
    if (publicId) {
      const yr = await this.academicYearModel.findOne({ where: { publicId } });
      if (!yr) throw new NotFoundException('Academic year not found');
      return yr.id;
    }
    if (id) {
      const yr = await this.academicYearModel.findByPk(id);
      if (!yr) throw new NotFoundException('Academic year not found');
      return yr.id;
    }
    throw new BadRequestException('academicYearId or academicYearPublicId is required');
  }

  private async resolveCourse(id?: number, publicId?: string): Promise<Course> {
    const course = publicId
      ? await this.courseModel.findOne({ where: { publicId } })
      : id
        ? await this.courseModel.findByPk(id)
        : null;
    if (!course) throw new NotFoundException('Programme/course not found');
    return course;
  }

  private async resolveBoardId(id?: number, publicId?: string): Promise<number> {
    if (publicId) {
      const board = await this.boardModel.findOne({ where: { publicId } });
      if (!board) throw new NotFoundException('Education board not found');
      return board.id;
    }
    if (id) return id;
    throw new BadRequestException('boardId or boardPublicId is required');
  }

  async createRuleSet(dto: CreateRuleSetDto, actor: AuthenticatedUser) {
    const academicYearId = await this.resolveAcademicYearId(
      dto.academicYearId,
      dto.academicYearPublicId,
    );

    const versionNumber = dto.versionNumber ?? 1;
    const existing = await this.ruleSetModel.findOne({
      where: {
        academicYearId,
        ruleSetCode: dto.ruleSetCode.trim().toUpperCase(),
        versionNumber,
      },
    });
    if (existing) {
      throw new ConflictException('A rule set with this code and version already exists for this academic year');
    }

    const created = await this.ruleSetModel.create({
      academicYearId,
      ruleSetCode: dto.ruleSetCode.trim().toUpperCase(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      versionNumber,
      status: RuleSetStatus.DRAFT,
      effectiveFrom: dto.effectiveFrom ?? null,
      effectiveTo: dto.effectiveTo ?? null,
      precisionScale: dto.precisionScale ?? 4,
      roundingMode: dto.roundingMode ?? RoundingMode.HALF_UP,
      allowStudentPreview: dto.allowStudentPreview ?? true,
      createdBy: actor.id,
    } as unknown as CalculationRuleSet);

    await this.approvalModel.create({
      ruleSetId: created.id,
      action: 'CREATED',
      actorUserId: actor.id,
      remarks: 'Initial draft rule set created',
    } as unknown as CalculationRuleApproval);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_CREATED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        ruleSetCode: created.ruleSetCode,
        versionNumber: created.versionNumber,
        academicYearId: created.academicYearId,
      },
    });

    return this.getRuleSetOrThrow(created.publicId);
  }

  async getRuleSet(publicId: string) {
    return this.getRuleSetOrThrow(publicId);
  }

  async updateRuleSet(publicId: string, dto: UpdateRuleSetDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    await ruleSet.update({
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.effectiveFrom !== undefined ? { effectiveFrom: dto.effectiveFrom } : {}),
      ...(dto.effectiveTo !== undefined ? { effectiveTo: dto.effectiveTo } : {}),
      ...(dto.precisionScale !== undefined ? { precisionScale: dto.precisionScale } : {}),
      ...(dto.roundingMode !== undefined ? { roundingMode: dto.roundingMode } : {}),
      ...(dto.allowStudentPreview !== undefined ? { allowStudentPreview: dto.allowStudentPreview } : {}),
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_UPDATED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRuleSetOrThrow(publicId);
  }

  async upsertEligibilityRule(
    publicId: string,
    dto: UpsertEligibilityRuleDto,
    actor: AuthenticatedUser,
  ) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    const existing = await this.eligibilityRuleModel.findOne({
      where: { ruleSetId: ruleSet.id, courseId: dto.courseId },
    });

    const payload = {
      ruleSetId: ruleSet.id,
      courseId: dto.courseId,
      ruleCode: dto.ruleCode.trim().toUpperCase(),
      ruleName: dto.ruleName.trim(),
      requiredStreamId: dto.requiredStreamId ?? null,
      passRequired: dto.passRequired ?? true,
      minimumTotalMarks: dto.minimumTotalMarks !== undefined && dto.minimumTotalMarks !== null ? String(dto.minimumTotalMarks) : null,
      minimumPercentage: dto.minimumPercentage !== undefined && dto.minimumPercentage !== null ? String(dto.minimumPercentage) : null,
      categoryRelaxationConfig: dto.categoryRelaxationConfig ?? null,
      requiredSubjectsConfig: dto.requiredSubjectsConfig ?? null,
      officialReference: dto.officialReference ?? null,
      status: dto.status ?? 'ACTIVE',
    };

    const record = existing
      ? await existing.update(payload)
      : await this.eligibilityRuleModel.create(payload as unknown as ProgrammeEligibilityRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ELIGIBILITY_RULE_UPSERTED',
      module: 'eligibility-index',
      resourceType: 'programme_eligibility_rule',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { ruleSetPublicId: publicId, courseId: dto.courseId, ruleCode: payload.ruleCode },
    });

    return record;
  }

  async upsertBoardRule(publicId: string, dto: UpsertBoardRuleDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    const existing = await this.boardRuleModel.findOne({
      where: {
        ruleSetId: ruleSet.id,
        educationBoardId: dto.educationBoardId,
        examinationSchemeId: dto.examinationSchemeId ?? null,
      },
    });

    const payload = {
      ruleSetId: ruleSet.id,
      educationBoardId: dto.educationBoardId,
      examinationSchemeId: dto.examinationSchemeId ?? null,
      ruleCode: dto.ruleCode.trim().toUpperCase(),
      baseTotalMethod: dto.baseTotalMethod,
      normalizationTarget:
        dto.normalizationTarget !== undefined && dto.normalizationTarget !== null
          ? String(dto.normalizationTarget)
          : null,
      precisionScale: dto.precisionScale ?? ruleSet.precisionScale,
      roundingMode: dto.roundingMode ?? RoundingMode.NONE,
      officialReference: dto.officialReference ?? null,
    };

    const record = existing
      ? await existing.update(payload)
      : await this.boardRuleModel.create(payload as unknown as BoardCalculationRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'BOARD_CALCULATION_RULE_UPSERTED',
      module: 'eligibility-index',
      resourceType: 'board_calculation_rule',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return record;
  }

  async upsertProgrammeIndexRule(
    publicId: string,
    dto: UpsertProgrammeIndexRuleDto,
    actor: AuthenticatedUser,
  ) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    const existing = await this.indexRuleModel.findOne({
      where: {
        ruleSetId: ruleSet.id,
        courseId: dto.courseId,
        educationBoardId: dto.educationBoardId ?? null,
        examinationSchemeId: dto.examinationSchemeId ?? null,
        ruleCode: dto.ruleCode.trim().toUpperCase(),
      },
    });

    const payload = {
      ruleSetId: ruleSet.id,
      courseId: dto.courseId,
      educationBoardId: dto.educationBoardId ?? null,
      examinationSchemeId: dto.examinationSchemeId ?? null,
      ruleCode: dto.ruleCode.trim().toUpperCase(),
      formulaLabel: dto.formulaLabel.trim(),
      subjectAdjustmentMethod: dto.subjectAdjustmentMethod,
      subjectOperandsJson: dto.subjectOperandsJson ?? [],
      priority: dto.priority ?? 10,
      officialReference: dto.officialReference ?? null,
    };

    const record = existing
      ? await existing.update(payload)
      : await this.indexRuleModel.create(payload as unknown as ProgrammeIndexRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'PROGRAMME_INDEX_RULE_UPSERTED',
      module: 'eligibility-index',
      resourceType: 'programme_index_rule',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return record;
  }

  async upsertWeightageRule(
    publicId: string,
    dto: UpsertWeightageRuleDto,
    actor: AuthenticatedUser,
  ) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    const existing = await this.weightageRuleModel.findOne({
      where: {
        ruleSetId: ruleSet.id,
        claimCode: dto.claimCode.trim().toUpperCase(),
      },
    });

    const payload = {
      ruleSetId: ruleSet.id,
      claimCode: dto.claimCode.trim().toUpperCase(),
      name: dto.name.trim(),
      bonusMarks: String(dto.bonusMarks),
      combinationGroup: dto.combinationGroup ?? null,
      maxInGroup: dto.maxInGroup ?? 1,
      evidenceRequired: dto.evidenceRequired ?? true,
      eligibilityEffect: dto.eligibilityEffect ?? 'RANKING_ONLY',
      priority: dto.priority ?? 10,
      officialReference: dto.officialReference ?? null,
    };

    const record = existing
      ? await existing.update(payload)
      : await this.weightageRuleModel.create(payload as unknown as WeightageRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'WEIGHTAGE_RULE_UPSERTED',
      module: 'eligibility-index',
      resourceType: 'weightage_rule',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return record;
  }

  async upsertAttemptDeductionRule(
    publicId: string,
    dto: UpsertAttemptDeductionRuleDto,
    actor: AuthenticatedUser,
  ) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    this.assertEditableRuleSet(ruleSet);

    const existing = await this.attemptRuleModel.findOne({
      where: { ruleSetId: ruleSet.id },
    });

    const payload = {
      ruleSetId: ruleSet.id,
      deductionPerAttempt: String(dto.deductionPerAttempt),
      maximumDeduction: String(dto.maximumDeduction),
      firstAttemptFree: dto.firstAttemptFree ?? true,
      excludeBetterment: dto.excludeBetterment ?? true,
      officialReference: dto.officialReference ?? null,
    };

    const record = existing
      ? await existing.update(payload)
      : await this.attemptRuleModel.create(payload as unknown as AttemptDeductionRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ATTEMPT_DEDUCTION_RULE_UPSERTED',
      module: 'eligibility-index',
      resourceType: 'attempt_deduction_rule',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return record;
  }

  async validateRuleSet(publicId: string) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    const activeCourses = await this.courseModel.findAll({
      where: { status: 'ACTIVE' },
      attributes: ['id', 'publicId', 'programmeCode', 'programmeName'],
    });

    const configuredEligCourseIds = new Set(
      (ruleSet.eligibilityRules ?? [])
        .filter((r) => r.status === 'ACTIVE')
        .map((r) => r.courseId),
    );
    const configuredIndexCourseIds = new Set(
      (ruleSet.indexRules ?? []).map((r) => r.courseId),
    );

    const missingEligibilityCourses = activeCourses
      .filter((c) => !configuredEligCourseIds.has(c.id))
      .map((c) => ({ id: c.id, programmeCode: c.programmeCode, programmeName: c.programmeName }));

    const missingIndexCourses = activeCourses
      .filter((c) => !configuredIndexCourseIds.has(c.id))
      .map((c) => ({ id: c.id, programmeCode: c.programmeCode, programmeName: c.programmeName }));

    const warnings: string[] = [];
    if ((ruleSet.boardRules ?? []).length === 0) {
      warnings.push('No board calculation rules configured.');
    }
    if (!ruleSet.attemptDeductionRule) {
      warnings.push('No attempt deduction rule configured.');
    }
    if (missingEligibilityCourses.length > 0) {
      warnings.push(`${missingEligibilityCourses.length} active course(s) do not have an active eligibility rule.`);
    }

    return {
      ruleSetPublicId: ruleSet.publicId,
      status: ruleSet.status,
      totalActiveCourses: activeCourses.length,
      eligibilityCoverageCount: configuredEligCourseIds.size,
      indexCoverageCount: configuredIndexCourseIds.size,
      boardRulesCount: (ruleSet.boardRules ?? []).length,
      weightageRulesCount: (ruleSet.weightageRules ?? []).length,
      hasAttemptDeductionRule: Boolean(ruleSet.attemptDeductionRule),
      missingEligibilityCourses,
      missingIndexCourses,
      warnings,
      isReadyForSubmission:
        (ruleSet.boardRules ?? []).length > 0 && configuredEligCourseIds.size > 0,
    };
  }

  private buildRuleContext(
    ruleSet: CalculationRuleSet,
    courseId: number,
    boardId: number,
    schemeId: number | null,
  ): { ctx: EngineRuleContext; conflictError: string | null } {
    const eligRule = (ruleSet.eligibilityRules ?? []).find((r) => r.courseId === courseId) ?? null;

    const boardRes = this.engine.resolveBoardRule(
      (ruleSet.boardRules ?? []).map((b) => ({
        educationBoardId: b.educationBoardId,
        examinationSchemeId: b.examinationSchemeId,
        ruleCode: b.ruleCode,
        baseTotalMethod: b.baseTotalMethod,
        normalizationTarget: b.normalizationTarget !== null ? Number(b.normalizationTarget) : null,
        precisionScale: b.precisionScale,
        roundingMode: b.roundingMode,
        configurationJson: b.configurationJson,
      })),
      boardId,
      schemeId,
    );

    const indexRes = this.engine.resolveProgrammeIndexRule(
      (ruleSet.indexRules ?? []).map((idx) => ({
        courseId: idx.courseId,
        educationBoardId: idx.educationBoardId,
        examinationSchemeId: idx.examinationSchemeId,
        ruleCode: idx.ruleCode,
        formulaLabel: idx.formulaLabel,
        subjectAdjustmentMethod: idx.subjectAdjustmentMethod,
        subjectOperandsJson: idx.subjectOperandsJson,
        priority: idx.priority,
      })),
      courseId,
      boardId,
      schemeId,
    );

    if (boardRes.conflict || indexRes.conflict) {
      return {
        conflictError: boardRes.conflict
          ? 'Conflicting board calculation rules detected.'
          : 'Conflicting programme index rules with equal priority detected.',
        ctx: {
          ruleSetCode: ruleSet.ruleSetCode,
          ruleVersion: ruleSet.versionNumber,
          precisionScale: ruleSet.precisionScale,
          roundingMode: ruleSet.roundingMode,
          eligibilityRule: null,
          boardRule: null,
          indexRule: null,
          weightageRules: [],
          attemptRule: null,
        },
      };
    }

    return {
      conflictError: null,
      ctx: {
        ruleSetCode: ruleSet.ruleSetCode,
        ruleVersion: ruleSet.versionNumber,
        precisionScale: ruleSet.precisionScale,
        roundingMode: ruleSet.roundingMode,
        eligibilityRule: eligRule
          ? {
              ruleCode: eligRule.ruleCode,
              ruleName: eligRule.ruleName,
              requiredStreamId: eligRule.requiredStreamId,
              passRequired: eligRule.passRequired,
              minimumTotalMarks:
                eligRule.minimumTotalMarks !== null ? Number(eligRule.minimumTotalMarks) : null,
              minimumPercentage:
                eligRule.minimumPercentage !== null ? Number(eligRule.minimumPercentage) : null,
              categoryRelaxationConfig: eligRule.categoryRelaxationConfig,
              requiredSubjectsConfig: eligRule.requiredSubjectsConfig,
              officialReference: eligRule.officialReference,
              status: eligRule.status,
            }
          : null,
        boardRule: boardRes.rule,
        indexRule: indexRes.rule,
        weightageRules: (ruleSet.weightageRules ?? []).map((w) => ({
          claimCode: w.claimCode,
          name: w.name,
          bonusMarks: Number(w.bonusMarks),
          combinationGroup: w.combinationGroup,
          maxInGroup: w.maxInGroup,
          evidenceRequired: w.evidenceRequired,
          eligibilityEffect: w.eligibilityEffect,
          priority: w.priority,
        })),
        attemptRule: ruleSet.attemptDeductionRule
          ? {
              deductionPerAttempt: Number(ruleSet.attemptDeductionRule.deductionPerAttempt),
              maximumDeduction: Number(ruleSet.attemptDeductionRule.maximumDeduction),
              firstAttemptFree: ruleSet.attemptDeductionRule.firstAttemptFree,
              excludeBetterment: ruleSet.attemptDeductionRule.excludeBetterment,
            }
          : null,
      },
    };
  }

  async simulateRuleSet(publicId: string, dto: SimulateRuleSetDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    const course = await this.resolveCourse(dto.courseId, dto.coursePublicId);
    const boardId = await this.resolveBoardId(dto.boardId, dto.boardPublicId);
    const { ctx, conflictError } = this.buildRuleContext(
      ruleSet,
      course.id,
      boardId,
      dto.schemeId ?? null,
    );

    if (conflictError) {
      return {
        mode: EvaluationMode.PREVIEW,
        eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
        calculationStatus: CalculationStatus.REQUIRES_REVIEW,
        errorCode: 'RULE_CONFIGURATION_CONFLICT',
        errorMessageSafe: conflictError,
      };
    }

    const input: EngineApplicationInput = {
      academicYearId: ruleSet.academicYearId,
      boardId,
      schemeId: dto.schemeId ?? null,
      streamId: dto.streamId ?? null,
      resultStatus: dto.resultStatus,
      attemptCount: dto.attemptCount,
      isBettermentExam: dto.isBettermentExam,
      subjectMarks: dto.subjectMarks.map((s) => ({
        subjectCode: s.subjectCode,
        subjectName: s.subjectName,
        isLanguage: s.isLanguage ?? false,
        maximumMarks: s.maximumMarks,
        obtainedMarks: s.obtainedMarks,
      })),
      claims: (dto.claims ?? []).map((c) => ({
        claimType: c.claimType,
        claimCode: c.claimCode,
        isClaimed: c.isClaimed,
        hasDocument: c.hasDocument,
      })),
    };

    const result = this.engine.evaluate(input, ctx);

    if (ruleSet.status === RuleSetStatus.DRAFT) {
      await ruleSet.update({ status: RuleSetStatus.TESTED });
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_SIMULATED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { courseId: dto.courseId, eligibilityStatus: result.eligibilityStatus },
    });

    return {
      mode: EvaluationMode.PREVIEW,
      ruleSetPublicId: ruleSet.publicId,
      ruleVersion: ruleSet.versionNumber,
      ...result,
    };
  }

  async submitRuleSet(publicId: string, dto: RuleSetActionRemarksDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    if (ruleSet.status !== RuleSetStatus.DRAFT && ruleSet.status !== RuleSetStatus.TESTED) {
      throw new BadRequestException(`Cannot submit rule set from status ${ruleSet.status}`);
    }

    await ruleSet.update({ status: RuleSetStatus.SUBMITTED });
    await this.approvalModel.create({
      ruleSetId: ruleSet.id,
      action: 'SUBMITTED',
      actorUserId: actor.id,
      remarks: dto.remarks ?? null,
    } as unknown as CalculationRuleApproval);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_SUBMITTED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRuleSetOrThrow(publicId);
  }

  async approveRuleSet(publicId: string, dto: RuleSetActionRemarksDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    if (ruleSet.status !== RuleSetStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED rule sets can be approved');
    }
    if (ruleSet.createdBy !== null && ruleSet.createdBy === actor.id) {
      throw new ForbiddenException(
        'Maker-checker policy: the creator of a rule set cannot approve their own rule set.',
      );
    }

    await ruleSet.update({
      status: RuleSetStatus.APPROVED,
      approvedBy: actor.id,
      approvedAt: new Date(),
    });
    await this.approvalModel.create({
      ruleSetId: ruleSet.id,
      action: 'APPROVED',
      actorUserId: actor.id,
      remarks: dto.remarks ?? null,
    } as unknown as CalculationRuleApproval);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_APPROVED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRuleSetOrThrow(publicId);
  }

  async publishRuleSet(publicId: string, dto: RuleSetActionRemarksDto, actor: AuthenticatedUser) {
    const ruleSet = await this.getRuleSetOrThrow(publicId);
    if (ruleSet.status !== RuleSetStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED rule sets can be published');
    }

    await ruleSet.update({
      status: RuleSetStatus.PUBLISHED,
      publishedBy: actor.id,
      publishedAt: new Date(),
    });
    await this.approvalModel.create({
      ruleSetId: ruleSet.id,
      action: 'PUBLISHED',
      actorUserId: actor.id,
      remarks: dto.remarks ?? null,
    } as unknown as CalculationRuleApproval);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_RULE_SET_PUBLISHED',
      module: 'eligibility-index',
      resourceType: 'calculation_rule_set',
      resourcePublicId: ruleSet.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRuleSetOrThrow(publicId);
  }

  async getRuleSetHistory(publicId: string) {
    const ruleSet = await this.ruleSetModel.findOne({ where: { publicId } });
    if (!ruleSet) throw new NotFoundException('Calculation rule set not found');

    return this.approvalModel.findAll({
      where: { ruleSetId: ruleSet.id },
      order: [['createdAt', 'DESC']],
    });
  }

  private async loadApplicationForEngine(application: Application): Promise<EngineApplicationInput> {
    const fullApp = await this.applicationModel.findByPk(application.id, {
      include: [
        { model: StudentProfile },
        {
          model: ApplicationAcademicRecord,
          include: [{ model: ApplicationSubjectMark }],
        },
        { model: ApplicationClaim },
        { model: ApplicationDocument },
      ],
    });

    if (!fullApp || !fullApp.academicRecord) {
      return {
        applicationPublicId: application.publicId,
        academicYearId: application.academicYearId,
        boardId: 0,
        schemeId: null,
        streamId: null,
        resultStatus: 'RESULT_AWAITED',
        attemptCount: 1,
        isBettermentExam: false,
        dateOfBirth: fullApp?.studentProfile?.dateOfBirth ?? null,
        subjectMarks: [],
        claims: [],
      };
    }

    const docTypes = new Set(
      (fullApp.documents ?? []).map((d) => d.documentCode.toUpperCase()),
    );

    return {
      applicationPublicId: fullApp.publicId,
      academicYearId: fullApp.academicYearId,
      boardId: fullApp.academicRecord.educationBoardId,
      schemeId: fullApp.academicRecord.examinationSchemeId,
      streamId: fullApp.academicRecord.academicStreamId,
      resultStatus: fullApp.academicRecord.resultStatus,
      attemptCount: fullApp.academicRecord.attemptCount ?? 1,
      isBettermentExam: fullApp.academicRecord.isBettermentExam,
      dateOfBirth: fullApp.studentProfile?.dateOfBirth ?? null,
      subjectMarks: (fullApp.academicRecord.subjectMarks ?? []).map((m) => ({
        subjectCode: m.subjectCodeSnapshot,
        subjectName: m.subjectNameSnapshot,
        isLanguage: m.isLanguageSnapshot,
        languageType: m.languageTypeSnapshot,
        maximumMarks: m.maximumMarksSnapshot,
        obtainedMarks: m.obtainedMarks !== null ? Number(m.obtainedMarks) : 0,
      })),
      claims: (fullApp.claims ?? []).map((c) => ({
        claimType: c.claimType,
        claimCode: c.claimCode,
        isClaimed: true,
        hasDocument:
          c.status === ApplicationClaimStatus.DOCUMENT_UPLOADED ||
          docTypes.has(c.claimCode.toUpperCase()),
        verificationStatus: c.status,
      })),
    };
  }

  private async getPublishedRuleSetForYear(
    academicYearId: number,
    ruleSetPublicId?: string,
  ): Promise<CalculationRuleSet> {
    const where: Record<string, unknown> = {
      academicYearId,
      status: RuleSetStatus.PUBLISHED,
    };
    if (ruleSetPublicId) {
      where.publicId = ruleSetPublicId;
    }

    const found = await this.ruleSetModel.findOne({
      where,
      order: [['versionNumber', 'DESC']],
    });
    if (!found) {
      throw new NotFoundException(
        'No PUBLISHED calculation rule set is available for this academic year.',
      );
    }
    return this.getRuleSetOrThrow(found.publicId);
  }

  /**
   * Student self-service non-official course eligibility & index preview.
   * Does NOT persist an official evaluation record.
   */
  async previewForStudent(
    applicationPublicId: string,
    coursePublicId: string,
    actor: AuthenticatedUser,
  ) {
    const app = await this.applicationModel.findOne({
      where: { publicId: applicationPublicId },
      include: [{ model: StudentProfile }],
    });
    if (!app) throw new NotFoundException('Application not found');

    if (app.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only preview eligibility for your own application.');
    }

    const course = await this.courseModel.findOne({ where: { publicId: coursePublicId } });
    if (!course) throw new NotFoundException('Programme/course not found');

    const ruleSet = await this.getPublishedRuleSetForYear(app.academicYearId);
    if (!ruleSet.allowStudentPreview) {
      throw new ForbiddenException(
        'Student eligibility preview is currently disabled for this academic year.',
      );
    }

    const input = await this.loadApplicationForEngine(app);
    const { ctx, conflictError } = this.buildRuleContext(
      ruleSet,
      course.id,
      input.boardId,
      input.schemeId ?? null,
    );

    if (conflictError) {
      return {
        isPreview: true,
        disclaimer:
          'This is a provisional preview based on entered marks and published rules. Final eligibility and rank are subject to official university verification.',
        coursePublicId: course.publicId,
        courseName: course.programmeName,
        eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
        calculationStatus: CalculationStatus.REQUIRES_REVIEW,
        errorCode: 'RULE_CONFIGURATION_CONFLICT',
        errorMessageSafe: conflictError,
      };
    }

    const output = this.engine.evaluate(input, ctx);
    return {
      isPreview: true,
      disclaimer:
        'This is a provisional preview based on entered marks and published rules. Final eligibility and rank are subject to official university verification.',
      ruleSetVersion: ruleSet.versionNumber,
      coursePublicId: course.publicId,
      courseCode: course.programmeCode,
      courseName: course.programmeName,
      ...output,
    };
  }

  private async persistOfficialEvaluation(
    app: Application,
    course: Course,
    ruleSet: CalculationRuleSet,
    actor: AuthenticatedUser,
    mode: EvaluationMode,
    supersedesEvaluationId?: number | null,
  ): Promise<ApplicationCourseEvaluation> {
    const input = await this.loadApplicationForEngine(app);
    const { ctx, conflictError } = this.buildRuleContext(
      ruleSet,
      course.id,
      input.boardId,
      input.schemeId ?? null,
    );

    let output: EngineEvaluationOutput;
    if (conflictError) {
      output = {
        eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
        calculationStatus: CalculationStatus.REQUIRES_REVIEW,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: 'RULE_CONFIGURATION_CONFLICT',
        errorMessageSafe: conflictError,
        eligibilityChecks: [],
        indexBreakdown: [],
        weightageBreakdown: [],
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: conflictError,
        },
        tieBreakValues: {
          concernedSubjectMarks: null,
          englishMarks: null,
          dateOfBirth: input.dateOfBirth ?? null,
        },
      };
    } else {
      output = this.engine.evaluate(input, ctx);
    }

    // Mark any prior current evaluation for this (application, course) as superseded
    const priorCurrent = await this.evaluationModel.findOne({
      where: { applicationId: app.id, courseId: course.id, isCurrent: true },
    });
    if (priorCurrent) {
      await priorCurrent.update({
        isCurrent: false,
        calculationStatus: CalculationStatus.SUPERSEDED,
      });
    }

    return this.evaluationModel.create({
      applicationId: app.id,
      courseId: course.id,
      admissionTypeId: app.admissionTypeId ?? null,
      admissionCycleId: app.admissionCycleId ?? null,
      ruleSetId: ruleSet.id,
      ruleVersion: ruleSet.versionNumber,
      evaluationMode: mode,
      isCurrent: true,
      eligibilityStatus: output.eligibilityStatus,
      calculationStatus: output.calculationStatus,
      baseIndexMark: output.baseIndexMark,
      totalWeightage: output.totalWeightage,
      attemptDeduction: output.attemptDeduction,
      otherAdjustments: output.otherAdjustments,
      finalRankingMark: output.finalRankingMark,
      supersedesEvaluationId: supersedesEvaluationId ?? priorCurrent?.id ?? null,
      calculatedBy: actor.id,
      inputSnapshot: input as unknown as Record<string, unknown>,
      resultSnapshot: output as unknown as Record<string, unknown>,
      errorCode: output.errorCode,
      errorMessageSafe: output.errorMessageSafe,
      calculationCompletedAt: new Date(),
    } as unknown as ApplicationCourseEvaluation);
  }

  async runBatchEvaluation(dto: RunBatchEvaluationDto, actor: AuthenticatedUser) {
    const academicYearId = await this.resolveAcademicYearId(
      dto.academicYearId,
      dto.academicYearPublicId,
    );
    const course = await this.resolveCourse(dto.courseId, dto.coursePublicId);

    const ruleSet = await this.getPublishedRuleSetForYear(
      academicYearId,
      dto.ruleSetPublicId,
    );

    const applications = await this.applicationModel.findAll({
      where: {
        academicYearId,
        status: { [Op.in]: EVALUATABLE_APPLICATION_STATUSES },
      },
    });

    const batch = await this.batchModel.create({
      academicYearId,
      courseId: course.id,
      ruleSetId: ruleSet.id,
      status: CalculationBatchStatus.PROCESSING,
      totalCount: applications.length,
      processedCount: 0,
      successCount: 0,
      failedCount: 0,
      reviewCount: 0,
      startedBy: actor.id,
      startedAt: new Date(),
    } as unknown as CalculationBatch);

    let processedCount = 0;
    let successCount = 0;
    let failedCount = 0;
    let reviewCount = 0;
    const failures: string[] = [];

    for (const app of applications) {
      try {
        const evalRecord = await this.persistOfficialEvaluation(
          app,
          course,
          ruleSet,
          actor,
          EvaluationMode.OFFICIAL,
        );
        processedCount += 1;
        if (
          evalRecord.calculationStatus === CalculationStatus.REQUIRES_REVIEW ||
          evalRecord.calculationStatus === CalculationStatus.RULE_NOT_CONFIGURED ||
          evalRecord.calculationStatus === CalculationStatus.PENDING_DATA
        ) {
          reviewCount += 1;
        } else if (evalRecord.calculationStatus === CalculationStatus.CALCULATION_ERROR) {
          failedCount += 1;
        } else {
          successCount += 1;
        }
      } catch (err) {
        processedCount += 1;
        failedCount += 1;
        failures.push(
          `${app.applicationNumber}: ${err instanceof Error ? err.message : 'Unexpected evaluation error'}`,
        );
      }
    }

    const finalStatus =
      failedCount === 0
        ? CalculationBatchStatus.COMPLETED
        : successCount > 0 || reviewCount > 0
          ? CalculationBatchStatus.PARTIAL_FAILURE
          : CalculationBatchStatus.FAILED;

    await batch.update({
      status: finalStatus,
      processedCount,
      successCount,
      failedCount,
      reviewCount,
      completedAt: new Date(),
      failureSummary: failures.length > 0 ? failures.slice(0, 20).join('\n') : null,
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CALCULATION_BATCH_EXECUTED',
      module: 'eligibility-index',
      resourceType: 'calculation_batch',
      resourcePublicId: batch.publicId,
      outcome: failedCount === 0 ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      summary: {
        courseId: course.id,
        ruleSetPublicId: ruleSet.publicId,
        totalCount: applications.length,
        successCount,
        reviewCount,
        failedCount,
      },
    });

    return batch;
  }

  async recalculateEvaluation(
    evaluationPublicId: string,
    dto: RecalculateEvaluationDto,
    actor: AuthenticatedUser,
  ) {
    const existing = await this.evaluationModel.findOne({
      where: { publicId: evaluationPublicId },
      include: [Application, Course],
    });
    if (!existing) throw new NotFoundException('Course evaluation not found');

    const ruleSet = await this.getPublishedRuleSetForYear(existing.application.academicYearId);
    const created = await this.persistOfficialEvaluation(
      existing.application,
      existing.course,
      ruleSet,
      actor,
      EvaluationMode.RECALCULATION,
      existing.id,
    );

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_EVALUATION_RECALCULATED',
      module: 'eligibility-index',
      resourceType: 'application_course_evaluation',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        supersedesPublicId: existing.publicId,
        reason: dto.reason,
        finalRankingMark: created.finalRankingMark,
      },
    });

    return this.getEvaluation(created.publicId);
  }

  async listEvaluations(
    query: QueryEvaluationsDto,
    admissionTypeId?: number,
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const offset = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (admissionTypeId) {
      where.admissionTypeId = admissionTypeId;
    }
    let singleCourseId: number | null = null;
    if (query.coursePublicId) {
      const c = await this.courseModel.findOne({ where: { publicId: query.coursePublicId } });
      if (!c) {
        return { data: [], meta: { page, limit, totalItems: 0, totalPages: 0 } };
      }
      singleCourseId = c.id;
    } else if (query.courseId) {
      singleCourseId = query.courseId;
    }

    if (query.collegePublicId) {
      const col = await this.collegeModel.findOne({ where: { publicId: query.collegePublicId } });
      if (!col) {
        return { data: [], meta: { page, limit, totalItems: 0, totalPages: 0 } };
      }
      const ccRows = await this.collegeCourseModel.findAll({
        where: { collegeId: col.id, isActive: true },
        attributes: ['courseId'],
      });
      const offeredCourseIds = ccRows.map((cc) => cc.courseId);
      if (offeredCourseIds.length === 0) {
        return { data: [], meta: { page, limit, totalItems: 0, totalPages: 0 } };
      }
      if (singleCourseId !== null) {
        if (!offeredCourseIds.includes(singleCourseId)) {
          return { data: [], meta: { page, limit, totalItems: 0, totalPages: 0 } };
        }
        where.courseId = singleCourseId;
      } else {
        where.courseId = { [Op.in]: offeredCourseIds };
      }
    } else if (singleCourseId !== null) {
      where.courseId = singleCourseId;
    }

    if (query.eligibilityStatus) where.eligibilityStatus = query.eligibilityStatus;
    if (query.calculationStatus) where.calculationStatus = query.calculationStatus;
    if (query.currentOnly !== false) where.isCurrent = true;

    const appWhere: Record<string, unknown> = {};
    if (query.academicYearPublicId) {
      const y = await this.academicYearModel.findOne({ where: { publicId: query.academicYearPublicId } });
      if (y) appWhere.academicYearId = y.id;
    } else if (query.academicYearId) {
      appWhere.academicYearId = query.academicYearId;
    }

    const search = query.search?.trim();
    if (search) {
      const likePattern = `%${search}%`;
      const [byNumber, byProfile] = await Promise.all([
        this.applicationModel.findAll({
          where: {
            ...appWhere,
            applicationNumber: { [Op.like]: likePattern },
          },
          attributes: ['id'],
        }),
        this.applicationModel.findAll({
          where: appWhere,
          include: [
            {
              model: StudentProfile,
              where: { fullName: { [Op.like]: likePattern } },
              required: true,
              attributes: [],
            },
          ],
          attributes: ['id'],
        }),
      ]);

      const matchingAppIds = Array.from(
        new Set([...byNumber.map((a) => a.id), ...byProfile.map((a) => a.id)]),
      );

      if (matchingAppIds.length === 0) {
        return {
          data: [],
          meta: {
            page,
            limit,
            totalItems: 0,
            totalPages: 0,
          },
        };
      }

      where.applicationId = { [Op.in]: matchingAppIds };
    }

    const { rows, count } = await this.evaluationModel.findAndCountAll({
      where,
      include: [
        {
          model: Application,
          where: Object.keys(appWhere).length > 0 ? appWhere : undefined,
          required: Object.keys(appWhere).length > 0,
          include: [{ model: StudentProfile, attributes: ['publicId', 'fullName'] }],
        },
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        { model: CalculationRuleSet, attributes: ['publicId', 'ruleSetCode', 'versionNumber'] },
      ],
      order: [
        ['finalRankingMark', 'DESC'],
        ['calculationCompletedAt', 'DESC'],
      ],
      limit,
      offset,
    });

    return {
      data: rows,
      meta: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async getEvaluation(publicId: string) {
    const record = await this.evaluationModel.findOne({
      where: { publicId },
      include: [
        {
          model: Application,
          include: [{ model: StudentProfile, attributes: ['publicId', 'fullName'] }],
        },
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        { model: CalculationRuleSet, attributes: ['publicId', 'ruleSetCode', 'name', 'versionNumber'] },
      ],
    });
    if (!record) throw new NotFoundException('Course evaluation not found');
    return record;
  }

  async listBatches(academicYearId?: number) {
    const where: Record<string, unknown> = {};
    if (academicYearId) where.academicYearId = academicYearId;

    return this.batchModel.findAll({
      where,
      include: [
        { model: AcademicYear, attributes: ['id', 'name', 'code'] },
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        { model: CalculationRuleSet, attributes: ['publicId', 'ruleSetCode', 'versionNumber'] },
      ],
      order: [['startedAt', 'DESC']],
      limit: 50,
    });
  }

  async getBatch(publicId: string) {
    const batch = await this.batchModel.findOne({
      where: { publicId },
      include: [AcademicYear, Course, CalculationRuleSet],
    });
    if (!batch) throw new NotFoundException('Calculation batch not found');
    return batch;
  }
}
