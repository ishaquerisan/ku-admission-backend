import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Op } from 'sequelize';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { DecimalMath } from '../../common/utils/decimal-math.util';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { Course } from '../courses/models/course.model';
import { College } from '../colleges/models/college.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import { Application, ApplicationStatus } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { StudentAddress } from '../student-profiles/models/student-address.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../applications/models/application-subject-mark.model';
import {
  ApplicationClaim,
  ApplicationClaimStatus,
  ApplicationClaimType,
} from '../applications/models/application-claim.model';
import { ApplicationDocument } from '../applications/models/application-document.model';
import { ApplicationOptionPreference } from '../applications/models/application-option-preference.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { CalculationRuleSet, RuleSetStatus } from './models/calculation-rule-set.model';
import {
  ApplicationCourseEvaluation,
  CalculationStatus,
  EligibilityStatus,
  EvaluationMode,
} from './models/application-course-evaluation.model';
import { CalculationBatch, CalculationBatchStatus } from './models/calculation-batch.model';
import { CourseIndexRule } from './models/course-index-rule.model';
import { CourseIndexComponent } from './models/course-index-component.model';
import {
  CourseIndexRuleStatus,
  IndexComponentOperation,
  IndexComponentStatus,
  IndexComponentType,
} from './models/course-index.enums';
import { RoundingMode } from './models/eligibility-index.enums';
import {
  EvaluableIndexComponent,
  INDEX_COMPONENT_REGISTRY,
  INDEX_CUSTOM_TEMPLATES,
  IndexComponentEvaluatorService,
} from './index-component-evaluator.service';
import {
  CreateCourseIndexRuleDto,
  GenerateThreeStepIndexDto,
  IndexComponentInputDto,
  PreviewIndexRuleDto,
  QueryCourseIndexRulesDto,
  StudentIndexPreviewDto,
  UpdateCourseIndexRuleDto,
} from './dto/course-index-rules.dto';

@Injectable()
export class CourseIndexRulesService {
  constructor(
    @InjectModel(CourseIndexRule)
    private readonly ruleModel: typeof CourseIndexRule,
    @InjectModel(CourseIndexComponent)
    private readonly componentModel: typeof CourseIndexComponent,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(College)
    private readonly collegeModel: typeof College,
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    @InjectModel(AcademicSubject)
    private readonly subjectModel: typeof AcademicSubject,
    @InjectModel(Application)
    private readonly applicationModel: typeof Application,
    @InjectModel(CalculationRuleSet)
    private readonly ruleSetModel: typeof CalculationRuleSet,
    @InjectModel(ApplicationCourseEvaluation)
    private readonly evaluationModel: typeof ApplicationCourseEvaluation,
    @InjectModel(CalculationBatch)
    private readonly batchModel: typeof CalculationBatch,
    private readonly evaluator: IndexComponentEvaluatorService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  getComponentTypes() {
    return {
      componentTypes: INDEX_COMPONENT_REGISTRY,
      customTemplates: INDEX_CUSTOM_TEMPLATES,
    };
  }

  private async resolveCourse(id?: number, publicId?: string): Promise<Course> {
    const course = publicId
      ? await this.courseModel.findOne({ where: { publicId } })
      : id
        ? await this.courseModel.findByPk(id)
        : null;
    if (!course) throw new NotFoundException('Course not found.');
    return course;
  }

  private async resolveBoard(id?: number | null, publicId?: string | null): Promise<EducationBoard | null> {
    if (!id && !publicId) return null;
    const board = publicId
      ? await this.boardModel.findOne({ where: { publicId } })
      : id
        ? await this.boardModel.findByPk(id)
        : null;
    if (!board) throw new BadRequestException('Education board not found.');
    return board;
  }

  private async resolveSubjectId(
    subjectId?: number | null,
    subjectPublicId?: string | null,
  ): Promise<number | null> {
    if (subjectPublicId) {
      const subj = await this.subjectModel.findOne({ where: { publicId: subjectPublicId } });
      if (!subj) throw new BadRequestException(`Subject '${subjectPublicId}' not found.`);
      return subj.id;
    }
    if (subjectId) {
      const subj = await this.subjectModel.findByPk(subjectId);
      if (!subj) throw new BadRequestException(`Subject ID ${subjectId} not found.`);
      return subj.id;
    }
    return null;
  }

  private async validateComponents(
    components: IndexComponentInputDto[],
    strictForActivation = false,
  ) {
    const resolved: Array<{
      componentType: IndexComponentType;
      subjectId: number | null;
      operation: IndexComponentOperation;
      multiplier: string | null;
      percentage: string | null;
      fixedValue: string | null;
      sequence: number;
      configuration: Record<string, unknown> | null;
      status: IndexComponentStatus;
    }> = [];

    let hasBaseComponent = false;

    for (let i = 0; i < components.length; i += 1) {
      const c = components[i];
      if (!this.evaluator.isComponentTypeRegistered(c.componentType)) {
        throw new BadRequestException(`Unsupported component type: ${c.componentType}`);
      }

      const subjectId = await this.resolveSubjectId(c.subjectId, c.subjectPublicId);

      if (
        c.componentType === IndexComponentType.QUALIFYING_TOTAL ||
        c.componentType === IndexComponentType.NORMALIZED_TOTAL
      ) {
        hasBaseComponent = true;
      }

      if (
        (c.componentType === IndexComponentType.SUBJECT_MARK_ADDITION ||
          c.componentType === IndexComponentType.SUBJECT_PERCENTAGE_ADDITION ||
          c.componentType === IndexComponentType.SUBJECT_MULTIPLIER) &&
        !subjectId
      ) {
        throw new BadRequestException(
          `Component #${i + 1} (${c.componentType}) requires a valid subject.`,
        );
      }

      if (c.componentType === IndexComponentType.CUSTOM_COMPONENT) {
        const templateCode = String(c.configuration?.templateCode || '');
        if (!templateCode || !this.evaluator.isCustomTemplateRegistered(templateCode)) {
          throw new BadRequestException(
            `Component #${i + 1} (CUSTOM_COMPONENT) requires a registered templateCode.`,
          );
        }
      }

      resolved.push({
        componentType: c.componentType,
        subjectId,
        operation:
          c.operation ??
          (c.componentType === IndexComponentType.QUALIFYING_TOTAL ||
          c.componentType === IndexComponentType.NORMALIZED_TOTAL
            ? IndexComponentOperation.SET_BASE
            : c.componentType === IndexComponentType.ATTEMPT_DEDUCTION
              ? IndexComponentOperation.SUBTRACT
              : IndexComponentOperation.ADD),
        multiplier: c.multiplier !== undefined && c.multiplier !== null ? String(c.multiplier) : null,
        percentage: c.percentage !== undefined && c.percentage !== null ? String(c.percentage) : null,
        fixedValue: c.fixedValue !== undefined && c.fixedValue !== null ? String(c.fixedValue) : null,
        sequence: c.sequence ?? i + 1,
        configuration: c.configuration ?? null,
        status: c.status ?? IndexComponentStatus.ACTIVE,
      });
    }

    if (strictForActivation) {
      const activeComps = resolved.filter((c) => c.status === IndexComponentStatus.ACTIVE);
      if (activeComps.length === 0) {
        throw new BadRequestException('Cannot activate index rule without active components.');
      }
      if (!hasBaseComponent) {
        throw new BadRequestException(
          'Cannot activate index rule: a base component (Qualifying Total or Normalized Total) is required.',
        );
      }
    }

    return resolved;
  }

  async listRules(
    query: QueryCourseIndexRulesDto,
    admissionTypeId?: number,
  ) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) {
      where.admissionTypeId = admissionTypeId;
    }
    if (query.coursePublicId) {
      const course = await this.courseModel.findOne({ where: { publicId: query.coursePublicId } });
      if (!course) return [];
      where.courseId = course.id;
    } else if (query.courseId) {
      where.courseId = query.courseId;
    }

    if (query.boardPublicId) {
      const board = await this.boardModel.findOne({ where: { publicId: query.boardPublicId } });
      if (!board) return [];
      where.boardId = board.id;
    }

    if (query.status) where.status = query.status;

    return this.ruleModel.findAll({
      where,
      include: [
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        { model: EducationBoard, attributes: ['id', 'publicId', 'boardCode', 'boardName'] },
        {
          model: CourseIndexComponent,
          include: [
            { model: AcademicSubject, attributes: ['id', 'publicId', 'subjectCode', 'subjectName'] },
          ],
        },
      ],
      order: [
        ['courseId', 'ASC'],
        ['version', 'DESC'],
      ],
    });
  }

  async getRule(publicId: string) {
    const rule = await this.ruleModel.findOne({
      where: { publicId },
      include: [
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        { model: EducationBoard, attributes: ['id', 'publicId', 'boardCode', 'boardName'] },
        {
          model: CourseIndexComponent,
          include: [
            { model: AcademicSubject, attributes: ['id', 'publicId', 'subjectCode', 'subjectName'] },
          ],
        },
      ],
    });
    if (!rule) throw new NotFoundException('Index calculation rule not found.');
    return rule;
  }

  async createRule(
    dto: CreateCourseIndexRuleDto,
    actor: AuthenticatedUser,
    admissionTypeId?: number,
  ) {
    const [course, board] = await Promise.all([
      this.resolveCourse(dto.courseId, dto.coursePublicId),
      this.resolveBoard(dto.boardId, dto.boardPublicId),
    ]);

    const validatedComponents = await this.validateComponents(dto.components ?? [], false);

    const latest = await this.ruleModel.findOne({
      where: {
        courseId: course.id,
        boardId: board ? board.id : null,
        ...(admissionTypeId ? { admissionTypeId } : {}),
      },
      order: [['version', 'DESC']],
    });
    const nextVersion = latest ? latest.version + 1 : 1;

    const created = await this.sequelize.transaction(async (transaction) => {
      const rule = await this.ruleModel.create(
        {
          courseId: course.id,
          admissionTypeId: admissionTypeId ?? null,
          boardId: board ? board.id : null,
          qualificationName: dto.qualificationName?.trim() ?? null,
          ruleName: dto.ruleName.trim(),
          description: dto.description?.trim() ?? null,
          version: nextVersion,
          status: CourseIndexRuleStatus.DRAFT,
          precisionScale: dto.precisionScale ?? 4,
          roundingMode: dto.roundingMode ?? RoundingMode.HALF_UP,
          createdBy: actor.id,
          updatedBy: actor.id,
        } as unknown as CourseIndexRule,
        { transaction },
      );

      for (const comp of validatedComponents) {
        await this.componentModel.create(
          {
            indexRuleId: rule.id,
            ...comp,
          } as unknown as CourseIndexComponent,
          { transaction },
        );
      }

      return rule;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INDEX_RULE_CREATED',
      module: 'eligibility-index',
      resourceType: 'course_index_rule',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        courseCode: course.programmeCode,
        boardCode: board?.boardCode ?? 'ALL',
        version: created.version,
      },
    });

    return this.getRule(created.publicId);
  }

  async updateRule(
    publicId: string,
    dto: UpdateCourseIndexRuleDto,
    actor: AuthenticatedUser,
  ) {
    const rule = await this.getRule(publicId);
    const validatedComponents =
      dto.components !== undefined
        ? await this.validateComponents(
            dto.components,
            rule.status === CourseIndexRuleStatus.ACTIVE,
          )
        : null;

    await this.sequelize.transaction(async (transaction) => {
      await rule.update(
        {
          ...(dto.ruleName !== undefined ? { ruleName: dto.ruleName.trim() } : {}),
          ...(dto.description !== undefined ? { description: dto.description?.trim() ?? null } : {}),
          ...(dto.qualificationName !== undefined
            ? { qualificationName: dto.qualificationName?.trim() ?? null }
            : {}),
          ...(dto.precisionScale !== undefined ? { precisionScale: dto.precisionScale } : {}),
          ...(dto.roundingMode !== undefined ? { roundingMode: dto.roundingMode } : {}),
          updatedBy: actor.id,
        },
        { transaction },
      );

      if (validatedComponents !== null) {
        await this.componentModel.destroy({
          where: { indexRuleId: rule.id },
          transaction,
        });
        for (const comp of validatedComponents) {
          await this.componentModel.create(
            {
              indexRuleId: rule.id,
              ...comp,
            } as unknown as CourseIndexComponent,
            { transaction },
          );
        }
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INDEX_RULE_UPDATED',
      module: 'eligibility-index',
      resourceType: 'course_index_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  async validateRule(publicId: string) {
    const rule = await this.getRule(publicId);
    const inputs: IndexComponentInputDto[] = (rule.components ?? []).map((c) => ({
      componentType: c.componentType,
      subjectId: c.subjectId,
      operation: c.operation,
      multiplier: c.multiplier !== null ? Number(c.multiplier) : null,
      percentage: c.percentage !== null ? Number(c.percentage) : null,
      fixedValue: c.fixedValue !== null ? Number(c.fixedValue) : null,
      sequence: c.sequence,
      configuration: c.configuration,
      status: c.status,
    }));

    await this.validateComponents(inputs, true);
    return {
      valid: true,
      rulePublicId: rule.publicId,
      componentCount: inputs.length,
    };
  }

  async activateRule(publicId: string, actor: AuthenticatedUser) {
    const rule = await this.getRule(publicId);
    await this.validateRule(publicId);

    await this.sequelize.transaction(async (transaction) => {
      await this.ruleModel.update(
        { status: CourseIndexRuleStatus.INACTIVE, updatedBy: actor.id },
        {
          where: {
            courseId: rule.courseId,
            boardId: rule.boardId,
            status: CourseIndexRuleStatus.ACTIVE,
            id: { [Op.ne]: rule.id },
          },
          transaction,
        },
      );

      await rule.update(
        { status: CourseIndexRuleStatus.ACTIVE, updatedBy: actor.id },
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INDEX_RULE_ACTIVATED',
      module: 'eligibility-index',
      resourceType: 'course_index_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  async deactivateRule(publicId: string, actor: AuthenticatedUser) {
    const rule = await this.getRule(publicId);
    await rule.update({
      status: CourseIndexRuleStatus.INACTIVE,
      updatedBy: actor.id,
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INDEX_RULE_DEACTIVATED',
      module: 'eligibility-index',
      resourceType: 'course_index_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  private toEvaluableComponents(rule: CourseIndexRule): EvaluableIndexComponent[] {
    return (rule.components ?? []).map((c) => ({
      componentType: c.componentType,
      subjectId: c.subjectId,
      subjectCode: c.subject?.subjectCode ?? null,
      subjectName: c.subject?.subjectName ?? null,
      operation: c.operation,
      multiplier: c.multiplier !== null ? Number(c.multiplier) : null,
      percentage: c.percentage !== null ? Number(c.percentage) : null,
      fixedValue: c.fixedValue !== null ? Number(c.fixedValue) : null,
      sequence: c.sequence,
      configuration: c.configuration,
      status: c.status,
    }));
  }

  /**
   * Admin dry-run preview using the exact same backend IndexComponentEvaluatorService.
   */
  async previewRule(publicId: string, dto: PreviewIndexRuleDto) {
    const rule = await this.getRule(publicId);
    const breakdown = this.evaluator.evaluate(
      this.toEvaluableComponents(rule),
      {
        boardId: rule.boardId,
        qualificationName: rule.qualificationName,
        attemptCount: dto.attemptCount,
        isBettermentExam: dto.isBettermentExam,
        subjectMarks: dto.subjectMarks.map((s, i) => ({
          subjectId: i + 1,
          subjectCode: s.subjectCode,
          subjectName: s.subjectName,
          maximumMarks: s.maximumMarks,
          obtainedMarks: s.obtainedMarks,
        })),
        weightageClaims: dto.weightageClaims ?? [],
      },
      rule.precisionScale,
      rule.roundingMode,
    );

    return {
      isPreview: true,
      courseId: rule.course.id,
      coursePublicId: rule.course.publicId,
      courseName: rule.course.programmeName,
      ruleVersion: rule.version,
      ruleName: rule.ruleName,
      ...breakdown,
    };
  }

  /**
   * Resolves the active Common Course Index Rule (Type 1: boardId = null)
   * applicable to ALL education boards (Kerala HSE, CBSE, CISCE, VHSE, etc.).
   * Never selects a board-specific rule accidentally.
   */
  async resolveCommonIndexRule(courseId: number): Promise<CourseIndexRule> {
    const chosen = await this.ruleModel.findOne({
      where: {
        courseId,
        boardId: null,
        status: CourseIndexRuleStatus.ACTIVE,
      },
      include: [
        {
          model: CourseIndexComponent,
          include: [
            { model: AcademicSubject, attributes: ['id', 'publicId', 'subjectCode', 'subjectName'] },
          ],
        },
      ],
      order: [['version', 'DESC']],
    });

    if (!chosen) {
      throw new NotFoundException(
        'No active common index calculation rule is published for this course.',
      );
    }
    return chosen;
  }

  /**
   * Student index preview using their own saved application academic details
   * and the applicable active Common Course Index Rule (Type 1 — applies to all boards).
   */
  async previewForStudent(dto: StudentIndexPreviewDto, actor: AuthenticatedUser) {
    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
      include: [
        { model: StudentProfile },
        {
          model: ApplicationAcademicRecord,
          include: [{ model: ApplicationSubjectMark }],
        },
        { model: ApplicationClaim },
        { model: ApplicationDocument },
        {
          model: ApplicationOptionPreference,
          include: [{ model: CollegeCourse, attributes: ['collegeId', 'courseId'] }],
        },
      ],
    });
    if (!app) throw new NotFoundException('Application not found.');
    if (app.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only preview index marks for your own application.');
    }
    if (!app.academicRecord || !app.academicRecord.subjectMarks?.length) {
      throw new BadRequestException(
        'Please save your qualifying examination and subject marks before previewing index mark.',
      );
    }

    const course = await this.courseModel.findOne({ where: { publicId: dto.coursePublicId } });
    if (!course) throw new NotFoundException('Course not found.');

    const chosenRule = await this.resolveCommonIndexRule(course.id);

    const docCodes = new Set((app.documents ?? []).map((d) => d.documentCode.toUpperCase()));
    const breakdown = this.evaluator.evaluate(
      this.toEvaluableComponents(chosenRule),
      {
        boardId: app.academicRecord.educationBoardId,
        qualificationName: app.academicRecord.qualifyingExamName,
        attemptCount: app.academicRecord.attemptCount ?? 1,
        isBettermentExam: app.academicRecord.isBettermentExam,
        subjectMarks: app.academicRecord.subjectMarks.map((m) => ({
          subjectId: m.academicSubjectId,
          subjectCode: m.subjectCodeSnapshot,
          subjectName: m.subjectNameSnapshot,
          maximumMarks: m.maximumMarksSnapshot,
          obtainedMarks: m.obtainedMarks !== null ? Number(m.obtainedMarks) : 0,
        })),
        weightageClaims: (app.claims ?? [])
          .filter((c) => c.claimType === ApplicationClaimType.WEIGHTAGE)
          .map((c) => ({
            claimCode: c.claimCode,
            hasDocument:
              c.status === ApplicationClaimStatus.DOCUMENT_UPLOADED ||
              docCodes.has(c.claimCode.toUpperCase()),
          })),
      },
      chosenRule.precisionScale,
      chosenRule.roundingMode,
    );

    return {
      isPreview: true,
      disclaimer:
        'This is a provisional index preview calculated from your saved marks and the active index rule. Official ranking marks are published separately.',
      courseId: course.id,
      coursePublicId: course.publicId,
      courseName: course.programmeName,
      ruleVersion: chosenRule.version,
      ruleName: chosenRule.ruleName,
      ...breakdown,
    };
  }

  /**
   * Unified 3-Step Final Index Generation for Admin Batch Execution:
   *   Step 1: Course Rule Calculation (with optional board standardization to 1200) -> baseIndexMark
   *   Step 2: Global Weightage / Bonus (NSS/NCC/SPC mutually exclusive, Ex-Servicemen, College Taluk/District location) -> totalWeightage
   *   Step 3: Global Attempt Deduction (per extra attempt, capped, betterment excluded) -> attemptDeduction
   *   Final:  finalRankingMark = Step 1 + Step 2 - Step 3
   * Stores all 3 steps separately and finalRankingMark in `application_course_evaluations`.
   */
  async generateThreeStepBatch(
    dto: GenerateThreeStepIndexDto,
    actor: AuthenticatedUser,
    admissionTypeId?: number,
  ) {
    const isAllCourses = !dto.coursePublicId || dto.coursePublicId === 'ALL';

    const [year, singleCourse, college] = await Promise.all([
      this.academicYearModel.findOne({ where: { publicId: dto.academicYearPublicId } }),
      !isAllCourses
        ? this.courseModel.findOne({ where: { publicId: dto.coursePublicId } })
        : Promise.resolve(null),
      dto.collegePublicId
        ? this.collegeModel.findOne({ where: { publicId: dto.collegePublicId } })
        : Promise.resolve(null),
    ]);

    if (!year) throw new NotFoundException('Academic year not found.');
    if (!isAllCourses && !singleCourse) throw new NotFoundException('Programme/course not found.');
    if (dto.collegePublicId && !college) throw new NotFoundException('Selected college not found.');

    // Resolve target course(s) + their active common index rules
    const targets: Array<{ course: Course; commonRule: CourseIndexRule }> = [];
    if (!isAllCourses && singleCourse) {
      const commonRule = await this.resolveCommonIndexRule(singleCourse.id);
      targets.push({ course: singleCourse, commonRule });
    } else {
      const activeRules = await this.ruleModel.findAll({
        where: {
          status: CourseIndexRuleStatus.ACTIVE,
          ...(admissionTypeId ? { admissionTypeId } : {}),
        },
        include: [
          { model: Course, required: true },
          { model: CourseIndexComponent, include: [{ model: AcademicSubject }] },
        ],
        order: [['version', 'DESC']],
      });
      const byCourse = new Map<number, CourseIndexRule>();
      for (const r of activeRules) {
        const existing = byCourse.get(r.courseId);
        if (!existing || (r.boardId === null && existing.boardId !== null)) {
          byCourse.set(r.courseId, r);
        }
      }
      for (const rule of byCourse.values()) {
        if (rule.course) {
          targets.push({ course: rule.course, commonRule: rule });
        }
      }
      if (targets.length === 0) {
        throw new BadRequestException(
          'No active Course Index Rules found. Please activate at least one index rule first.',
        );
      }
    }

    // Ensure a lightweight anchor rule set exists for this academic year so evaluation FK is satisfied
    const firstRule = targets[0].commonRule;
    let anchorRuleSet = await this.ruleSetModel.findOne({
      where: { academicYearId: year.id, ruleSetCode: 'COMMON-3STEP-ENGINE' },
    });
    if (!anchorRuleSet) {
      anchorRuleSet = await this.ruleSetModel.create({
        academicYearId: year.id,
        ruleSetCode: 'COMMON-3STEP-ENGINE',
        name: `${year.name} Unified 3-Step Index Engine`,
        versionNumber: 1,
        status: RuleSetStatus.PUBLISHED,
        precisionScale: firstRule.precisionScale,
        roundingMode: firstRule.roundingMode,
        allowStudentPreview: true,
        createdBy: actor.id,
        approvedBy: actor.id,
        publishedBy: actor.id,
        approvedAt: new Date(),
        publishedAt: new Date(),
      } as unknown as CalculationRuleSet);
    }

    const applications = await this.applicationModel.findAll({
      where: {
        academicYearId: year.id,
        ...(admissionTypeId ? { admissionTypeId } : {}),
        status: {
          [Op.in]: [
            ApplicationStatus.SUBMITTED,
            ApplicationStatus.AWAITING_PAYMENT,
            ApplicationStatus.COMPLETED,
          ],
        },
      },
      include: [
        { model: StudentProfile, include: [{ model: StudentAddress }] },
        {
          model: ApplicationAcademicRecord,
          include: [{ model: ApplicationSubjectMark }],
        },
        { model: ApplicationClaim },
        { model: ApplicationDocument },
        {
          model: ApplicationOptionPreference,
          include: [{ model: CollegeCourse, attributes: ['collegeId', 'courseId'] }],
        },
      ],
    });

    const normalizeTo1200 = dto.normalizeOtherBoardsTo1200 !== false;
    const activityBonus = dto.activityBonusMarks ?? 15;
    const exServicemenBonus = dto.exServicemenBonusMarks ?? 15;
    const locationBonus = dto.locationBonusMarks ?? 15;
    const deductionPerAttempt = dto.deductionPerAttempt ?? 10;
    const maxAttemptDeduction = dto.maximumAttemptDeduction ?? 25;
    const excludeBetterment = dto.excludeBetterment !== false;

    // If generating across all applied options, supersede ALL prior current evaluations for these
    // academic-year applications so stale non-applied course evaluations are cleanly removed.
    const allYearAppIds = applications.map((a) => a.id);
    if (isAllCourses && allYearAppIds.length > 0) {
      await this.evaluationModel.update(
        {
          isCurrent: false,
          calculationStatus: CalculationStatus.SUPERSEDED,
        },
        {
          where: {
            applicationId: { [Op.in]: allYearAppIds },
            isCurrent: true,
          },
        },
      );
    }

    let grandTotal = 0;
    let grandSuccess = 0;
    let grandReview = 0;
    let grandFailed = 0;
    const grandFailures: string[] = [];
    let lastBatch: CalculationBatch | null = null;

    for (const { course, commonRule } of targets) {
      // Only calculate index marks for students who actually applied for this course
      // (and this college, if a specific college was selected)
      const courseApplications = applications.filter((app) =>
        (app.optionPreferences ?? []).some(
          (opt) =>
            opt.collegeCourse?.courseId === course.id &&
            (!college || opt.collegeCourse?.collegeId === college.id),
        ),
      );

      if (isAllCourses && courseApplications.length === 0) {
        continue;
      }

      const batch = await this.batchModel.create({
        academicYearId: year.id,
        courseId: course.id,
        ruleSetId: anchorRuleSet.id,
        status: CalculationBatchStatus.PROCESSING,
        totalCount: courseApplications.length,
        processedCount: 0,
        successCount: 0,
        failedCount: 0,
        reviewCount: 0,
        startedBy: actor.id,
        startedAt: new Date(),
      } as unknown as CalculationBatch);

      const baseComponents = this.toEvaluableComponents(commonRule);
      let processedCount = 0;
      let successCount = 0;
      let failedCount = 0;
      let reviewCount = 0;
      const failures: string[] = [];
      const toCreate: Array<Record<string, unknown>> = [];
      const calculatedAppIds: number[] = [];

      for (const app of courseApplications) {
        processedCount += 1;
        try {
          if (!app.academicRecord || !app.academicRecord.subjectMarks?.length) {
            reviewCount += 1;
            continue;
          }

          const subjectMarks = app.academicRecord.subjectMarks.map((m) => ({
            subjectId: m.academicSubjectId,
            subjectCode: m.subjectCodeSnapshot,
            subjectName: m.subjectNameSnapshot,
            maximumMarks: m.maximumMarksSnapshot,
            obtainedMarks: m.obtainedMarks !== null ? Number(m.obtainedMarks) : 0,
            isOptional: Boolean(m.isOptional),
          }));

          // Check total max marks to decide if board normalization to 1200 applies
          const totalMax = subjectMarks.reduce((acc, s) => acc + s.maximumMarks, 0);
          const step1Components: EvaluableIndexComponent[] = baseComponents
            .filter(
              (c) =>
                c.componentType !== IndexComponentType.WEIGHTAGE_BONUS &&
                c.componentType !== IndexComponentType.ATTEMPT_DEDUCTION,
            )
            .map((c) => {
              if (
                normalizeTo1200 &&
                c.componentType === IndexComponentType.QUALIFYING_TOTAL &&
                totalMax > 0 &&
                totalMax !== 1200
              ) {
                return {
                  ...c,
                  componentType: IndexComponentType.NORMALIZED_TOTAL,
                  fixedValue: 1200,
                  configuration: { ...(c.configuration ?? {}), normalizationTarget: 1200 },
                };
              }
              return c;
            });

          // STEP 1: Course-based calculation (Base Index Mark)
          const step1Result = this.evaluator.evaluate(
            step1Components,
            {
              boardId: app.academicRecord.educationBoardId,
              qualificationName: app.academicRecord.qualifyingExamName,
              attemptCount: 1,
              isBettermentExam: false,
              subjectMarks,
              weightageClaims: [],
            },
            commonRule.precisionScale,
            commonRule.roundingMode,
            { treatMissingSubjectAsZero: true },
          );
          const step1BaseIndex = step1Result.finalIndexMark;

          // STEP 2: Global Weightage / Reservation / College-Taluk Location Bonus
          let step2Weightage = 0;
          const weightageBreakdown: Array<{
            claimCode: string;
            name: string;
            combinationGroup: string | null;
            bonusMarksConfigured: number;
            appliedMarks: number;
            status: string;
            reason: string;
          }> = [];

          const docCodes = new Set((app.documents ?? []).map((d) => d.documentCode.toUpperCase()));
          const weightageClaims = (app.claims ?? []).filter(
            (c) => c.claimType === ApplicationClaimType.WEIGHTAGE,
          );

          let activityApplied = false;
          const activityCodes = new Set(['NSS', 'NCC', 'SPC', 'SCOUTS_GUIDES']);
          for (const claim of weightageClaims) {
            const code = claim.claimCode.toUpperCase();
            const hasDoc =
              claim.status === ApplicationClaimStatus.DOCUMENT_UPLOADED ||
              docCodes.has('WEIGHTAGE_CERTIFICATE') ||
              docCodes.has(code);

            if (activityCodes.has(code) && activityBonus > 0) {
              if (!hasDoc) {
                weightageBreakdown.push({
                  claimCode: code,
                  name: `${code} Activity Bonus`,
                  combinationGroup: 'ACTIVITY_GROUP',
                  bonusMarksConfigured: activityBonus,
                  appliedMarks: 0,
                  status: 'PENDING_VERIFICATION',
                  reason: 'Supporting certificate required before bonus can be applied.',
                });
              } else if (activityApplied) {
                weightageBreakdown.push({
                  claimCode: code,
                  name: `${code} Activity Bonus`,
                  combinationGroup: 'ACTIVITY_GROUP',
                  bonusMarksConfigured: activityBonus,
                  appliedMarks: 0,
                  status: 'EXCLUDED_BY_GROUP',
                  reason: 'Mutually exclusive activity bonus already applied.',
                });
              } else {
                activityApplied = true;
                step2Weightage = DecimalMath.add(step2Weightage, activityBonus);
                weightageBreakdown.push({
                  claimCode: code,
                  name: `${code} Activity Bonus`,
                  combinationGroup: 'ACTIVITY_GROUP',
                  bonusMarksConfigured: activityBonus,
                  appliedMarks: activityBonus,
                  status: 'APPLIED',
                  reason: 'Eligible activity bonus applied.',
                });
              }
            } else if (code === 'EX_SERVICEMEN' && exServicemenBonus > 0) {
              if (hasDoc) {
                step2Weightage = DecimalMath.add(step2Weightage, exServicemenBonus);
                weightageBreakdown.push({
                  claimCode: code,
                  name: 'Ex-Servicemen / Dependant Bonus',
                  combinationGroup: null,
                  bonusMarksConfigured: exServicemenBonus,
                  appliedMarks: exServicemenBonus,
                  status: 'APPLIED',
                  reason: 'Eligible Ex-Servicemen weightage applied.',
                });
              } else {
                weightageBreakdown.push({
                  claimCode: code,
                  name: 'Ex-Servicemen / Dependant Bonus',
                  combinationGroup: null,
                  bonusMarksConfigured: exServicemenBonus,
                  appliedMarks: 0,
                  status: 'PENDING_VERIFICATION',
                  reason: 'Supporting certificate required.',
                });
              }
            }
          }

          // College Taluk / District Location Bonus (when college is selected)
          if (college && locationBonus > 0) {
            const studentDistricts = [
              app.academicRecord.institutionDistrict,
              ...(app.studentProfile?.addresses ?? []).map((a) => a.district),
            ]
              .filter(Boolean)
              .map((d) => String(d).trim().toLowerCase());

            const collegeDistrict = college.district?.trim().toLowerCase() || '';
            const collegeTaluk = college.taluk?.trim().toLowerCase() || '';
            const matchedLocation =
              (collegeDistrict && studentDistricts.includes(collegeDistrict)) ||
              (collegeTaluk && studentDistricts.includes(collegeTaluk));

            if (matchedLocation) {
              step2Weightage = DecimalMath.add(step2Weightage, locationBonus);
              weightageBreakdown.push({
                claimCode: 'COLLEGE_LOCATION',
                name: `College District/Taluk Weightage (${college.district}${college.taluk ? ` / ${college.taluk}` : ''})`,
                combinationGroup: 'LOCATION',
                bonusMarksConfigured: locationBonus,
                appliedMarks: locationBonus,
                status: 'APPLIED',
                reason: `Matched college location (${college.name}).`,
              });
            }
          }

          // STEP 3: Global Attempt Deduction
          const attempts = Math.max(1, app.academicRecord.attemptCount ?? 1);
          const isBetterment = Boolean(app.academicRecord.isBettermentExam);
          let step3Deduction = 0;
          let attemptExplanation = 'Passed in first attempt; no deduction.';

          if (isBetterment && excludeBetterment) {
            step3Deduction = 0;
            attemptExplanation = 'Betterment/improvement exam excluded from deduction.';
          } else if (attempts > 1) {
            const extra = attempts - 1;
            const rawDed = DecimalMath.mul(extra, deductionPerAttempt);
            step3Deduction = rawDed > maxAttemptDeduction ? maxAttemptDeduction : rawDed;
            attemptExplanation = `${extra} additional attempt(s) * ${deductionPerAttempt}, capped at ${maxAttemptDeduction}.`;
          }

          // FINAL INDEX MARK = Step 1 + Step 2 - Step 3
          const finalIndexMark = DecimalMath.round(
            DecimalMath.sub(DecimalMath.add(step1BaseIndex, step2Weightage), step3Deduction),
            commonRule.precisionScale,
            commonRule.roundingMode,
          );

          calculatedAppIds.push(app.id);
          toCreate.push({
            applicationId: app.id,
            courseId: course.id,
            ruleSetId: anchorRuleSet.id,
            ruleVersion: commonRule.version,
            evaluationMode: EvaluationMode.OFFICIAL,
            isCurrent: true,
            eligibilityStatus: EligibilityStatus.ELIGIBLE,
            calculationStatus: CalculationStatus.CALCULATED,
            baseIndexMark: step1BaseIndex,
            totalWeightage: step2Weightage,
            attemptDeduction: step3Deduction,
            otherAdjustments: 0,
            finalRankingMark: finalIndexMark,
            admissionTypeId: app.admissionTypeId ?? admissionTypeId ?? commonRule.admissionTypeId ?? null,
            admissionCycleId: app.admissionCycleId ?? null,
            supersedesEvaluationId: null,
            calculatedBy: actor.id,
            resultSnapshot: {
              ruleName: commonRule.ruleName,
              collegeApplied: college
                ? { publicId: college.publicId, name: college.name, district: college.district, taluk: college.taluk }
                : null,
              eligibilityStatus: EligibilityStatus.ELIGIBLE,
              calculationStatus: CalculationStatus.CALCULATED,
              baseIndexMark: step1BaseIndex,
              totalWeightage: step2Weightage,
              attemptDeduction: step3Deduction,
              finalRankingMark: finalIndexMark,
              eligibilityChecks: [],
              indexBreakdown: [
                {
                  componentCode: 'STEP1_BASE',
                  label: step1Result.baseCalculation.label,
                  formula: step1Result.baseCalculation.formula,
                  value: step1Result.baseCalculation.value,
                },
                ...step1Result.subjectContributions.map((sc) => ({
                  componentCode: `SUBJ_${sc.subjectCode}`,
                  label: sc.subject,
                  formula: sc.formula,
                  value: sc.contribution,
                })),
              ],
              weightageBreakdown,
              attemptBreakdown: {
                attemptCount: attempts,
                isBettermentExam: isBetterment,
                deductionApplied: step3Deduction,
                explanation: attemptExplanation,
              },
            },
            calculationCompletedAt: new Date(),
          });

          successCount += 1;
        } catch (err) {
          failedCount += 1;
          failures.push(
            `${app.applicationNumber}: ${err instanceof Error ? err.message : 'Calculation failed'}`,
          );
        }
      }

      if (calculatedAppIds.length > 0) {
        await this.evaluationModel.update(
          {
            isCurrent: false,
            calculationStatus: CalculationStatus.SUPERSEDED,
          },
          {
            where: {
              courseId: course.id,
              applicationId: { [Op.in]: allYearAppIds },
              isCurrent: true,
            },
          },
        );
        await this.evaluationModel.bulkCreate(
          toCreate as unknown as ApplicationCourseEvaluation[],
        );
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

      grandTotal += applications.length;
      grandSuccess += successCount;
      grandReview += reviewCount;
      grandFailed += failedCount;
      if (failures.length > 0 && grandFailures.length < 20) {
        grandFailures.push(...failures.slice(0, 20 - grandFailures.length));
      }
      lastBatch = batch;
    }

    const overallStatus =
      grandFailed === 0
        ? CalculationBatchStatus.COMPLETED
        : grandSuccess > 0 || grandReview > 0
          ? CalculationBatchStatus.PARTIAL_FAILURE
          : CalculationBatchStatus.FAILED;

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: isAllCourses
        ? 'THREE_STEP_INDEX_BATCH_GENERATED_ALL_COURSES'
        : 'THREE_STEP_INDEX_BATCH_GENERATED',
      module: 'eligibility-index',
      resourceType: 'calculation_batch',
      resourcePublicId: lastBatch?.publicId ?? null,
      outcome: grandFailed === 0 ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      summary: {
        academicYear: year.code,
        courseCode: isAllCourses ? 'ALL' : singleCourse?.programmeCode,
        coursesProcessed: targets.length,
        collegeCode: college?.collegeCode ?? 'ALL',
        totalCount: grandTotal,
        successCount: grandSuccess,
        reviewCount: grandReview,
        failedCount: grandFailed,
      },
    });

    return {
      publicId: lastBatch?.publicId ?? '',
      status: overallStatus,
      coursesProcessed: targets.length,
      totalCount: grandTotal,
      successCount: grandSuccess,
      reviewCount: grandReview,
      failedCount: grandFailed,
      failureSummary: grandFailures.length > 0 ? grandFailures.join('\n') : null,
    };
  }
}
