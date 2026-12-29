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
import { Course } from '../courses/models/course.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import { BoardStream } from '../board-stream-mappings/models/board-stream.model';
import { BoardStreamSubject } from '../board-stream-mappings/models/board-stream-subject.model';
import { Application } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../applications/models/application-subject-mark.model';
import { ApplicationClaim, ApplicationClaimType } from '../applications/models/application-claim.model';
import { CourseEligibilityRule } from './models/course-eligibility-rule.model';
import { CourseEligibilityCondition } from './models/course-eligibility-condition.model';
import {
  ConditionStatus,
  CourseEligibilityRuleStatus,
  EligibilityConditionType,
} from './models/course-eligibility.enums';
import {
  CONDITION_TYPE_REGISTRY,
  CUSTOM_TEMPLATES,
  EligibilityConditionEvaluatorService,
  StudentAcademicProfileInput,
} from './eligibility-condition-evaluator.service';
import {
  CreateCourseEligibilityRuleDto,
  EligibilityConditionInputDto,
  FindEligibleCoursesDto,
  QueryCourseEligibilityRulesDto,
  UpdateCourseEligibilityRuleDto,
} from './dto/course-eligibility-rules.dto';

@Injectable()
export class CourseEligibilityRulesService {
  constructor(
    @InjectModel(CourseEligibilityRule)
    private readonly ruleModel: typeof CourseEligibilityRule,
    @InjectModel(CourseEligibilityCondition)
    private readonly conditionModel: typeof CourseEligibilityCondition,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    @InjectModel(AcademicStream)
    private readonly streamModel: typeof AcademicStream,
    @InjectModel(AcademicSubject)
    private readonly subjectModel: typeof AcademicSubject,
    @InjectModel(BoardStream)
    private readonly boardStreamModel: typeof BoardStream,
    @InjectModel(BoardStreamSubject)
    private readonly bssModel: typeof BoardStreamSubject,
    @InjectModel(Application)
    private readonly applicationModel: typeof Application,
    private readonly evaluator: EligibilityConditionEvaluatorService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  getConditionTypes() {
    return {
      conditionTypes: CONDITION_TYPE_REGISTRY,
      customTemplates: CUSTOM_TEMPLATES,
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

  private async validateConditions(
    conditions: EligibilityConditionInputDto[],
    strictForActivation = false,
  ): Promise<
    Array<{
      conditionGroup: number;
      conditionType: EligibilityConditionType;
      operator: EligibilityConditionInputDto['operator'];
      subjectId: number | null;
      expectedValue: string | null;
      configuration: Record<string, unknown> | null;
      sequence: number;
      status: ConditionStatus;
    }>
  > {
    const resolved: Array<{
      conditionGroup: number;
      conditionType: EligibilityConditionType;
      operator: EligibilityConditionInputDto['operator'];
      subjectId: number | null;
      expectedValue: string | null;
      configuration: Record<string, unknown> | null;
      sequence: number;
      status: ConditionStatus;
    }> = [];

    for (let i = 0; i < conditions.length; i += 1) {
      const c = conditions[i];
      if (!this.evaluator.isConditionTypeRegistered(c.conditionType)) {
        throw new BadRequestException(`Unsupported condition type: ${c.conditionType}`);
      }

      const subjectId = await this.resolveSubjectId(c.subjectId, c.subjectPublicId);

      // Condition-specific parameter validation
      if (
        (c.conditionType === EligibilityConditionType.SUBJECT_EXISTS ||
          c.conditionType === EligibilityConditionType.SUBJECT_PASSED ||
          c.conditionType === EligibilityConditionType.SUBJECT_MARK ||
          c.conditionType === EligibilityConditionType.SUBJECT_PERCENTAGE) &&
        !subjectId
      ) {
        throw new BadRequestException(
          `Condition #${i + 1} (${c.conditionType}) requires a valid subject.`,
        );
      }

      if (
        (c.conditionType === EligibilityConditionType.SUBJECT_MARK ||
          c.conditionType === EligibilityConditionType.SUBJECT_PERCENTAGE ||
          c.conditionType === EligibilityConditionType.TOTAL_MARK ||
          c.conditionType === EligibilityConditionType.TOTAL_PERCENTAGE ||
          c.conditionType === EligibilityConditionType.SUBJECT_COUNT) &&
        (c.expectedValue === undefined ||
          c.expectedValue === null ||
          c.expectedValue === '' ||
          Number.isNaN(Number(c.expectedValue)))
      ) {
        throw new BadRequestException(
          `Condition #${i + 1} (${c.conditionType}) requires a numeric expectedValue.`,
        );
      }

      if (c.conditionType === EligibilityConditionType.CUSTOM) {
        const templateCode = String(c.configuration?.templateCode || '');
        if (!templateCode || !this.evaluator.isCustomTemplateRegistered(templateCode)) {
          throw new BadRequestException(
            `Condition #${i + 1} (CUSTOM) requires a registered templateCode.`,
          );
        }
      }

      if (strictForActivation && c.conditionType === EligibilityConditionType.BOARD) {
        const codes = Array.isArray(c.configuration?.boardCodes)
          ? (c.configuration?.boardCodes as string[])
          : c.expectedValue
            ? c.expectedValue.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        if (codes.length === 0) {
          throw new BadRequestException(`Condition #${i + 1} (BOARD) requires at least one board.`);
        }
      }

      if (strictForActivation && c.conditionType === EligibilityConditionType.STREAM) {
        const codes = Array.isArray(c.configuration?.streamCodes)
          ? (c.configuration?.streamCodes as string[])
          : c.expectedValue
            ? c.expectedValue.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
        if (codes.length === 0) {
          throw new BadRequestException(`Condition #${i + 1} (STREAM) requires at least one stream.`);
        }
      }

      resolved.push({
        conditionGroup: c.conditionGroup,
        conditionType: c.conditionType,
        operator: c.operator,
        subjectId,
        expectedValue: c.expectedValue ?? null,
        configuration: c.configuration ?? null,
        sequence: c.sequence ?? i + 1,
        status: c.status ?? ConditionStatus.ACTIVE,
      });
    }

    if (strictForActivation) {
      const activeConds = resolved.filter((c) => c.status === ConditionStatus.ACTIVE);
      if (activeConds.length === 0) {
        throw new BadRequestException(
          'Cannot activate rule: at least one active condition group with at least one condition is required.',
        );
      }
    }

    return resolved;
  }

  async listRules(
    query: QueryCourseEligibilityRulesDto,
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

    if (query.status) {
      where.status = query.status;
    }

    return this.ruleModel.findAll({
      where,
      include: [
        { model: Course, attributes: ['id', 'publicId', 'programmeCode', 'programmeName'] },
        {
          model: CourseEligibilityCondition,
          include: [{ model: AcademicSubject, attributes: ['id', 'publicId', 'subjectCode', 'subjectName'] }],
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
        {
          model: CourseEligibilityCondition,
          include: [{ model: AcademicSubject, attributes: ['id', 'publicId', 'subjectCode', 'subjectName'] }],
        },
      ],
    });
    if (!rule) throw new NotFoundException('Course eligibility rule not found.');
    return rule;
  }

  async createRule(
    dto: CreateCourseEligibilityRuleDto,
    actor: AuthenticatedUser,
    admissionTypeId?: number,
  ) {
    const course = await this.resolveCourse(dto.courseId, dto.coursePublicId);

    const validatedConditions = await this.validateConditions(dto.conditions ?? [], false);

    const latest = await this.ruleModel.findOne({
      where: {
        courseId: course.id,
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
          ruleName: dto.ruleName.trim(),
          description: dto.description?.trim() ?? null,
          version: nextVersion,
          status: CourseEligibilityRuleStatus.DRAFT,
          createdBy: actor.id,
          updatedBy: actor.id,
        } as unknown as CourseEligibilityRule,
        { transaction },
      );

      for (const cond of validatedConditions) {
        await this.conditionModel.create(
          {
            eligibilityRuleId: rule.id,
            conditionGroup: cond.conditionGroup,
            conditionType: cond.conditionType,
            operator: cond.operator,
            subjectId: cond.subjectId,
            expectedValue: cond.expectedValue,
            logicalOperator: 'AND',
            configuration: cond.configuration,
            sequence: cond.sequence,
            status: cond.status,
          } as unknown as CourseEligibilityCondition,
          { transaction },
        );
      }

      return rule;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_ELIGIBILITY_RULE_CREATED',
      module: 'eligibility-index',
      resourceType: 'course_eligibility_rule',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        courseCode: course.programmeCode,
        version: created.version,
        conditionsCount: validatedConditions.length,
      },
    });

    return this.getRule(created.publicId);
  }

  async updateRule(
    publicId: string,
    dto: UpdateCourseEligibilityRuleDto,
    actor: AuthenticatedUser,
  ) {
    const rule = await this.getRule(publicId);
    const validatedConditions =
      dto.conditions !== undefined
        ? await this.validateConditions(
            dto.conditions,
            rule.status === CourseEligibilityRuleStatus.ACTIVE,
          )
        : null;

    await this.sequelize.transaction(async (transaction) => {
      await rule.update(
        {
          ...(dto.ruleName !== undefined ? { ruleName: dto.ruleName.trim() } : {}),
          ...(dto.description !== undefined ? { description: dto.description?.trim() ?? null } : {}),
          updatedBy: actor.id,
        },
        { transaction },
      );

      if (validatedConditions !== null) {
        await this.conditionModel.destroy({
          where: { eligibilityRuleId: rule.id },
          transaction,
        });
        for (const cond of validatedConditions) {
          await this.conditionModel.create(
            {
              eligibilityRuleId: rule.id,
              conditionGroup: cond.conditionGroup,
              conditionType: cond.conditionType,
              operator: cond.operator,
              subjectId: cond.subjectId,
              expectedValue: cond.expectedValue,
              logicalOperator: 'AND',
              configuration: cond.configuration,
              sequence: cond.sequence,
              status: cond.status,
            } as unknown as CourseEligibilityCondition,
            { transaction },
          );
        }
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_ELIGIBILITY_RULE_UPDATED',
      module: 'eligibility-index',
      resourceType: 'course_eligibility_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  async activateRule(publicId: string, actor: AuthenticatedUser) {
    const rule = await this.getRule(publicId);

    const conditions = (rule.conditions ?? []).map((c) => ({
      conditionGroup: c.conditionGroup,
      conditionType: c.conditionType,
      operator: c.operator,
      subjectId: c.subjectId,
      expectedValue: c.expectedValue,
      configuration: c.configuration,
      sequence: c.sequence,
      status: c.status,
    }));

    await this.validateConditions(conditions, true);

    await this.sequelize.transaction(async (transaction) => {
      // Deactivate any previously active version for the same courseId
      await this.ruleModel.update(
        { status: CourseEligibilityRuleStatus.INACTIVE, updatedBy: actor.id },
        {
          where: {
            courseId: rule.courseId,
            status: CourseEligibilityRuleStatus.ACTIVE,
            id: { [Op.ne]: rule.id },
          },
          transaction,
        },
      );

      await rule.update(
        { status: CourseEligibilityRuleStatus.ACTIVE, updatedBy: actor.id },
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_ELIGIBILITY_RULE_ACTIVATED',
      module: 'eligibility-index',
      resourceType: 'course_eligibility_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  async deactivateRule(publicId: string, actor: AuthenticatedUser) {
    const rule = await this.getRule(publicId);
    await rule.update({
      status: CourseEligibilityRuleStatus.INACTIVE,
      updatedBy: actor.id,
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_ELIGIBILITY_RULE_DEACTIVATED',
      module: 'eligibility-index',
      resourceType: 'course_eligibility_rule',
      resourcePublicId: rule.publicId,
      outcome: AuditOutcome.SUCCESS,
    });

    return this.getRule(publicId);
  }

  /**
   * Student pre-application eligible course lookup.
   * - Uses saved application academic record (verifying student ownership), OR
   * - Uses submitted pre-application board/stream/marks while loading authoritative
   *   subject maximum marks strictly from the database (never trusting client max marks).
   */
  async findEligibleCourses(dto: FindEligibleCoursesDto, actor: AuthenticatedUser) {
    let profile: StudentAcademicProfileInput;

    if (dto.applicationPublicId) {
      const app = await this.applicationModel.findOne({
        where: { publicId: dto.applicationPublicId },
        include: [
          { model: StudentProfile },
          {
            model: ApplicationAcademicRecord,
            include: [
              { model: EducationBoard },
              { model: AcademicStream },
              { model: ApplicationSubjectMark },
            ],
          },
          { model: ApplicationClaim },
        ],
      });

      if (!app) throw new NotFoundException('Application not found.');
      if (app.studentProfile?.userId !== actor.id) {
        throw new ForbiddenException(
          'You can only check course eligibility for your own academic profile.',
        );
      }
      if (!app.academicRecord || !app.academicRecord.subjectMarks?.length) {
        throw new BadRequestException(
          'Please complete your qualifying examination and subject marks before checking eligible courses.',
        );
      }

      profile = {
        qualification: app.academicRecord.qualifyingExamName,
        boardId: app.academicRecord.educationBoardId,
        boardPublicId: app.academicRecord.board?.publicId,
        boardCode: app.academicRecord.board?.boardCode ?? '',
        streamId: app.academicRecord.academicStreamId,
        streamPublicId: app.academicRecord.stream?.publicId ?? null,
        streamCode: app.academicRecord.stream?.streamCode ?? null,
        resultStatus: app.academicRecord.resultStatus,
        subjectMarks: app.academicRecord.subjectMarks.map((m) => ({
          subjectId: m.academicSubjectId,
          subjectCode: m.subjectCodeSnapshot,
          subjectName: m.subjectNameSnapshot,
          isLanguage: m.isLanguageSnapshot,
          languageType: m.languageTypeSnapshot,
          maximumMarks: m.maximumMarksSnapshot,
          obtainedMarks: m.obtainedMarks !== null ? Number(m.obtainedMarks) : 0,
        })),
        reservationClaims: (app.claims ?? [])
          .filter((c) => c.claimType === ApplicationClaimType.RESERVATION)
          .map((c) => c.claimCode),
      };
    } else {
      // Pre-application academic details lookup (server validates authoritative max marks!)
      if (!dto.boardPublicId || !dto.boardStreamPublicId || !dto.subjectMarks?.length) {
        throw new BadRequestException(
          'Please provide education board, stream, and subject marks to find eligible courses.',
        );
      }

      const [board, boardStream] = await Promise.all([
        this.boardModel.findOne({ where: { publicId: dto.boardPublicId } }),
        this.boardStreamModel.findOne({
          where: { publicId: dto.boardStreamPublicId },
          include: [AcademicStream],
        }),
      ]);
      if (!board) throw new BadRequestException('Education board not found.');
      if (!boardStream) throw new BadRequestException('Selected board-stream mapping not found.');

      const bssPublicIds = dto.subjectMarks.map((m) => m.boardStreamSubjectPublicId);
      const authoritativeSubjects = await this.bssModel.findAll({
        where: {
          boardStreamId: boardStream.id,
          publicId: { [Op.in]: bssPublicIds },
        },
        include: [AcademicSubject],
      });

      const bssMap = new Map(authoritativeSubjects.map((row) => [row.publicId, row]));
      const validatedSubjectMarks = dto.subjectMarks.map((entry) => {
        const authRow = bssMap.get(entry.boardStreamSubjectPublicId);
        if (!authRow) {
          throw new BadRequestException(
            `Subject mapping '${entry.boardStreamSubjectPublicId}' does not belong to the selected board and stream.`,
          );
        }
        if (entry.obtainedMarks < 0 || entry.obtainedMarks > authRow.totalMaxMarks) {
          throw new BadRequestException(
            `Obtained marks for ${authRow.boardSubjectName} (${entry.obtainedMarks}) must be between 0 and ${authRow.totalMaxMarks}.`,
          );
        }
        const effectiveIsLanguage =
          authRow.isLanguageOverride !== null
            ? authRow.isLanguageOverride
            : authRow.subject.isLanguage;
        return {
          subjectId: authRow.academicSubjectId,
          subjectPublicId: authRow.subject.publicId,
          subjectCode: authRow.subject.subjectCode,
          subjectName: authRow.boardSubjectName,
          isLanguage: effectiveIsLanguage,
          languageType: authRow.languageTypeOverride ?? authRow.subject.languageType,
          maximumMarks: authRow.totalMaxMarks, // Always authoritative from DB
          obtainedMarks: entry.obtainedMarks,
        };
      });

      profile = {
        qualification: dto.qualification?.trim() || 'Higher Secondary (Plus Two)',
        boardId: board.id,
        boardPublicId: board.publicId,
        boardCode: board.boardCode,
        streamId: boardStream.academicStreamId,
        streamPublicId: boardStream.stream?.publicId ?? null,
        streamCode: boardStream.stream?.streamCode ?? null,
        resultStatus: dto.resultStatus || 'PASSED',
        subjectMarks: validatedSubjectMarks,
        reservationClaims: dto.reservationClaims ?? [],
      };
    }

    // Load all ACTIVE rules in one query (avoiding N+1)
    const activeRules = await this.ruleModel.findAll({
      where: {
        status: CourseEligibilityRuleStatus.ACTIVE,
      },
      include: [
        { model: Course, where: { status: 'ACTIVE' }, required: true },
        {
          model: CourseEligibilityCondition,
          where: { status: ConditionStatus.ACTIVE },
          required: false,
          include: [{ model: AcademicSubject, attributes: ['id', 'subjectCode', 'subjectName'] }],
        },
      ],
      order: [['courseId', 'ASC']],
    });

    const eligibleCourses: Array<{
      courseId: number;
      coursePublicId: string;
      courseCode: string;
      courseName: string;
      programmeLevel: string;
      ruleName: string;
      matchedGroup: number;
      eligibilityStatus: 'ELIGIBLE';
    }> = [];

    for (const rule of activeRules) {
      const evaluableConditions = (rule.conditions ?? []).map((c) => ({
        conditionGroup: c.conditionGroup,
        conditionType: c.conditionType,
        operator: c.operator,
        subjectId: c.subjectId,
        subjectCode: c.subject?.subjectCode ?? null,
        expectedValue: c.expectedValue,
        configuration: c.configuration,
        sequence: c.sequence,
        status: c.status,
      }));

      const outcome = this.evaluator.evaluateRule(evaluableConditions, profile);
      if (outcome.eligible && outcome.matchedGroup !== null) {
        eligibleCourses.push({
          courseId: rule.course.id,
          coursePublicId: rule.course.publicId,
          courseCode: rule.course.programmeCode,
          courseName: rule.course.programmeName,
          programmeLevel: rule.course.programmeLevel,
          ruleName: rule.ruleName,
          matchedGroup: outcome.matchedGroup,
          eligibilityStatus: 'ELIGIBLE',
        });
      }
    }

    return {
      eligibleCourses,
      activeRulesEvaluated: activeRules.length,
      checkedAt: new Date().toISOString(),
    };
  }
}
