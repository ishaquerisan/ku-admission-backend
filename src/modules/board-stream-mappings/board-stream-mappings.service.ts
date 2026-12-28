import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BoardStream, MappingStatus } from './models/board-stream.model';
import {
  BoardStreamSubject,
  MappedSubjectType,
  MarksStructureType,
} from './models/board-stream-subject.model';
import {
  CombinationRuleStatus,
  SubjectCombinationRule,
} from './models/subject-combination-rule.model';
import {
  CombinationRequirementType,
  SubjectCombinationRuleItem,
} from './models/subject-combination-rule-item.model';
import {
  BoardStatus,
  EducationBoard,
} from '../education-boards/models/education-board.model';
import {
  ExaminationScheme,
  ExaminationSchemeStatus,
  SchemeApprovalStatus,
} from '../education-boards/models/examination-scheme.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import {
  CreateBoardStreamDto,
  CreateBoardStreamSubjectDto,
  CreateSubjectCombinationRuleDto,
  UpdateBoardStreamDto,
  UpdateBoardStreamSubjectDto,
  ValidateSubjectCombinationDto,
} from './dto/board-stream-mappings.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequestMeta } from '../../common/utils/security.util';

@Injectable()
export class BoardStreamMappingsService {
  constructor(
    @InjectModel(BoardStream)
    private readonly boardStreamModel: typeof BoardStream,
    @InjectModel(BoardStreamSubject)
    private readonly bssModel: typeof BoardStreamSubject,
    @InjectModel(SubjectCombinationRule)
    private readonly ruleModel: typeof SubjectCombinationRule,
    @InjectModel(SubjectCombinationRuleItem)
    private readonly ruleItemModel: typeof SubjectCombinationRuleItem,
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    @InjectModel(ExaminationScheme)
    private readonly schemeModel: typeof ExaminationScheme,
    @InjectModel(AcademicStream)
    private readonly streamModel: typeof AcademicStream,
    @InjectModel(AcademicSubject)
    private readonly subjectModel: typeof AcademicSubject,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // --- Board-Stream Mappings ---
  async listBoardStreams(schemePublicId?: string, boardPublicId?: string) {
    const where: WhereOptions = {};
    const schemeWhere: WhereOptions = {};

    if (schemePublicId) {
      const scheme = await this.schemeModel.findOne({
        where: { publicId: schemePublicId },
      });
      if (!scheme) return [];
      where.examinationSchemeId = scheme.id;
    }

    if (boardPublicId) {
      const board = await this.boardModel.findOne({
        where: { publicId: boardPublicId },
      });
      if (!board) return [];
      schemeWhere.educationBoardId = board.id;
    }

    const rows = await this.boardStreamModel.findAll({
      where,
      include: [
        {
          model: ExaminationScheme,
          where: Object.keys(schemeWhere).length > 0 ? schemeWhere : undefined,
          required: true,
          include: [EducationBoard],
        },
        AcademicStream,
      ],
      order: [['displayOrder', 'ASC'], ['createdAt', 'DESC']],
    });

    return rows.map((bs) => this.serializeBoardStream(bs));
  }

  async getBoardStream(publicId: string) {
    const bs = await this.boardStreamModel.findOne({
      where: { publicId },
      include: [
        { model: ExaminationScheme, include: [EducationBoard] },
        AcademicStream,
      ],
    });
    if (!bs) throw new NotFoundException('Board-stream mapping not found.');
    return this.serializeBoardStream(bs);
  }

  async createBoardStream(
    dto: CreateBoardStreamDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const stream = await this.streamModel.findOne({
      where: { publicId: dto.streamPublicId, isActive: true },
    });
    if (!stream) throw new BadRequestException('Academic stream not found or inactive.');

    let scheme: ExaminationScheme | null = null;
    if (dto.schemePublicId) {
      scheme = await this.schemeModel.findOne({ where: { publicId: dto.schemePublicId } });
      if (!scheme) throw new BadRequestException('Examination scheme not found.');
    } else if (dto.boardPublicId) {
      const board = await this.boardModel.findOne({ where: { publicId: dto.boardPublicId } });
      if (!board) throw new BadRequestException('Education board not found.');

      scheme = await this.schemeModel.findOne({
        where: { educationBoardId: board.id },
        order: [
          ['status', 'ASC'],
          ['versionNumber', 'DESC'],
        ],
      });

      if (!scheme) {
        scheme = await this.schemeModel.create({
          educationBoardId: board.id,
          schemeCode: `${board.boardCode}-DEFAULT`,
          schemeName: `${board.boardName} Standard`,
          examinationType: 'HIGHER_SECONDARY',
          examYearFrom: 2000,
          examYearTo: null,
          versionNumber: 1,
          effectiveFrom: '2000-01-01',
          effectiveTo: null,
          status: ExaminationSchemeStatus.ACTIVE,
          approvalStatus: SchemeApprovalStatus.APPROVED,
          createdBy: actor.id,
          updatedBy: actor.id,
          approvedBy: actor.id,
          approvedAt: new Date(),
        } as unknown as ExaminationScheme);
      }
    } else {
      throw new BadRequestException('boardPublicId or schemePublicId is required.');
    }

    const duplicate = await this.boardStreamModel.findOne({
      where: {
        examinationSchemeId: scheme.id,
        academicStreamId: stream.id,
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'This stream is already mapped to the selected board.',
      );
    }

    const row = await this.boardStreamModel.create({
      examinationSchemeId: scheme.id,
      academicStreamId: stream.id,
      boardStreamCode: dto.boardStreamCode?.trim() || null,
      boardStreamName: dto.boardStreamName?.trim() || null,
      displayOrder: dto.displayOrder ?? 0,
      remarks: dto.remarks?.trim() || null,
      status: MappingStatus.ACTIVE,
    } as BoardStream);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'BOARD_STREAM_CREATE',
      module: 'board_streams',
      resourceType: 'board_stream',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { schemeCode: scheme.schemeCode, streamCode: stream.streamCode },
      meta,
    });

    return this.getBoardStream(row.publicId);
  }

  async updateBoardStream(
    publicId: string,
    dto: UpdateBoardStreamDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const row = await this.boardStreamModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('Board-stream mapping not found.');

    if (dto.boardStreamCode !== undefined) {
      row.boardStreamCode = dto.boardStreamCode.trim() || null;
    }
    if (dto.boardStreamName !== undefined) {
      row.boardStreamName = dto.boardStreamName.trim() || null;
    }
    if (dto.status !== undefined) row.status = dto.status;
    if (dto.displayOrder !== undefined) row.displayOrder = dto.displayOrder;
    if (dto.remarks !== undefined) row.remarks = dto.remarks.trim() || null;
    await row.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'BOARD_STREAM_UPDATE',
      module: 'board_streams',
      resourceType: 'board_stream',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { status: row.status },
      meta,
    });

    return this.getBoardStream(row.publicId);
  }

  // --- Board-Stream Subjects ---
  async listBoardStreamSubjects(boardStreamPublicId?: string) {
    const where: WhereOptions = {};
    if (boardStreamPublicId) {
      const bs = await this.boardStreamModel.findOne({
        where: { publicId: boardStreamPublicId },
      });
      if (!bs) return [];
      where.boardStreamId = bs.id;
    }

    const rows = await this.bssModel.findAll({
      where,
      include: [
        AcademicSubject,
        {
          model: BoardStream,
          include: [
            AcademicStream,
            { model: ExaminationScheme, include: [EducationBoard] },
          ],
        },
      ],
      order: [['displayOrder', 'ASC'], ['boardSubjectName', 'ASC']],
    });

    return rows.map((r) => this.serializeBoardStreamSubject(r));
  }

  async getBoardStreamSubject(publicId: string) {
    const row = await this.bssModel.findOne({
      where: { publicId },
      include: [
        AcademicSubject,
        {
          model: BoardStream,
          include: [
            AcademicStream,
            { model: ExaminationScheme, include: [EducationBoard] },
          ],
        },
      ],
    });
    if (!row) throw new NotFoundException('Board-stream subject mapping not found.');
    return this.serializeBoardStreamSubject(row);
  }

  async createBoardStreamSubject(
    dto: CreateBoardStreamSubjectDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const [boardStream, subject] = await Promise.all([
      this.boardStreamModel.findOne({ where: { publicId: dto.boardStreamPublicId } }),
      this.subjectModel.findOne({
        where: { publicId: dto.subjectPublicId, isActive: true },
      }),
    ]);
    if (!boardStream) throw new BadRequestException('Board-stream mapping not found.');
    if (!subject) throw new BadRequestException('Subject not found or inactive.');

    if (dto.isCompulsory && dto.isOptional) {
      throw new BadRequestException(
        'A subject mapping cannot be both compulsory and optional.',
      );
    }

    const structureType = dto.marksStructureType ?? MarksStructureType.TOTAL_ONLY;
    this.validateMarksStructure(
      structureType,
      dto.totalMaxMarks,
      dto.theoryMaxMarks ?? null,
      dto.practicalMaxMarks ?? null,
      dto.internalMaxMarks ?? null,
      dto.otherComponentMaxMarks ?? null,
    );

    if (dto.isLanguageOverride === false && dto.languageTypeOverride) {
      throw new BadRequestException(
        'languageTypeOverride must be null when isLanguageOverride is false.',
      );
    }

    const duplicate = await this.bssModel.findOne({
      where: {
        boardStreamId: boardStream.id,
        academicSubjectId: subject.id,
      },
    });
    if (duplicate) {
      throw new ConflictException(
        'This subject is already mapped to the selected board-stream.',
      );
    }

    const row = await this.bssModel.create({
      boardStreamId: boardStream.id,
      academicSubjectId: subject.id,
      boardSubjectCode: dto.boardSubjectCode.trim(),
      boardSubjectName: dto.boardSubjectName.trim(),
      subjectType: dto.subjectType ?? MappedSubjectType.ELECTIVE,
      isLanguageOverride: dto.isLanguageOverride ?? null,
      languageTypeOverride:
        dto.isLanguageOverride === false ? null : (dto.languageTypeOverride ?? null),
      marksStructureType: structureType,
      theoryMaxMarks: dto.theoryMaxMarks ?? null,
      practicalMaxMarks: dto.practicalMaxMarks ?? null,
      internalMaxMarks: dto.internalMaxMarks ?? null,
      otherComponentMaxMarks: dto.otherComponentMaxMarks ?? null,
      totalMaxMarks: dto.totalMaxMarks,
      isCompulsory: dto.isCompulsory ?? false,
      isOptional: dto.isOptional ?? false,
      isVocational: dto.isVocational ?? false,
      displayOrder: dto.displayOrder ?? 0,
      status: MappingStatus.ACTIVE,
      officialReference: dto.officialReference?.trim() || null,
      remarks: dto.remarks?.trim() || null,
    } as BoardStreamSubject);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'BOARD_STREAM_SUBJECT_CREATE',
      module: 'board_stream_subjects',
      resourceType: 'board_stream_subject',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        boardSubjectCode: row.boardSubjectCode,
        totalMaxMarks: row.totalMaxMarks,
        marksStructureType: row.marksStructureType,
      },
      meta,
    });

    return this.getBoardStreamSubject(row.publicId);
  }

  async updateBoardStreamSubject(
    publicId: string,
    dto: UpdateBoardStreamSubjectDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const row = await this.bssModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('Board-stream subject mapping not found.');

    const nextCompulsory = dto.isCompulsory ?? row.isCompulsory;
    const nextOptional = dto.isOptional ?? row.isOptional;
    if (nextCompulsory && nextOptional) {
      throw new BadRequestException(
        'A subject mapping cannot be both compulsory and optional.',
      );
    }

    const nextStructure = dto.marksStructureType ?? row.marksStructureType;
    const nextTotal = dto.totalMaxMarks ?? row.totalMaxMarks;
    const nextTheory =
      dto.theoryMaxMarks !== undefined ? dto.theoryMaxMarks : row.theoryMaxMarks;
    const nextPractical =
      dto.practicalMaxMarks !== undefined
        ? dto.practicalMaxMarks
        : row.practicalMaxMarks;
    const nextInternal =
      dto.internalMaxMarks !== undefined
        ? dto.internalMaxMarks
        : row.internalMaxMarks;
    const nextOther =
      dto.otherComponentMaxMarks !== undefined
        ? dto.otherComponentMaxMarks
        : row.otherComponentMaxMarks;

    this.validateMarksStructure(
      nextStructure,
      nextTotal,
      nextTheory,
      nextPractical,
      nextInternal,
      nextOther,
    );

    if (dto.boardSubjectCode !== undefined) row.boardSubjectCode = dto.boardSubjectCode.trim();
    if (dto.boardSubjectName !== undefined) row.boardSubjectName = dto.boardSubjectName.trim();
    if (dto.subjectType !== undefined) row.subjectType = dto.subjectType;
    if (dto.isLanguageOverride !== undefined) row.isLanguageOverride = dto.isLanguageOverride;
    if (dto.languageTypeOverride !== undefined) {
      row.languageTypeOverride = dto.languageTypeOverride;
    }
    if (row.isLanguageOverride === false) {
      row.languageTypeOverride = null;
    }
    row.marksStructureType = nextStructure;
    row.theoryMaxMarks = nextTheory;
    row.practicalMaxMarks = nextPractical;
    row.internalMaxMarks = nextInternal;
    row.otherComponentMaxMarks = nextOther;
    row.totalMaxMarks = nextTotal;
    row.isCompulsory = nextCompulsory;
    row.isOptional = nextOptional;
    if (dto.isVocational !== undefined) row.isVocational = dto.isVocational;
    if (dto.displayOrder !== undefined) row.displayOrder = dto.displayOrder;
    if (dto.status !== undefined) row.status = dto.status;
    if (dto.officialReference !== undefined) {
      row.officialReference = dto.officialReference.trim() || null;
    }
    if (dto.remarks !== undefined) row.remarks = dto.remarks.trim() || null;
    await row.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'BOARD_STREAM_SUBJECT_UPDATE',
      module: 'board_stream_subjects',
      resourceType: 'board_stream_subject',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { totalMaxMarks: row.totalMaxMarks, status: row.status },
      meta,
    });

    return this.getBoardStreamSubject(row.publicId);
  }

  validateMarksStructure(
    structureType: MarksStructureType,
    totalMaxMarks: number,
    theoryMax: number | null,
    practicalMax: number | null,
    internalMax: number | null,
    otherMax: number | null,
  ): void {
    if (totalMaxMarks <= 0) {
      throw new BadRequestException('Total maximum marks must be greater than zero.');
    }

    if (structureType === MarksStructureType.TOTAL_ONLY) {
      return;
    }

    if (structureType === MarksStructureType.THEORY_PRACTICAL) {
      const sum = (theoryMax ?? 0) + (practicalMax ?? 0) + (otherMax ?? 0);
      if (theoryMax === null || practicalMax === null) {
        throw new BadRequestException(
          'Theory and practical maximum marks are required for THEORY_PRACTICAL structure.',
        );
      }
      if (sum !== totalMaxMarks) {
        throw new BadRequestException(
          `Component maximums sum (${sum}) must equal totalMaxMarks (${totalMaxMarks}).`,
        );
      }
    }

    if (structureType === MarksStructureType.THEORY_PRACTICAL_INTERNAL) {
      if (theoryMax === null || practicalMax === null || internalMax === null) {
        throw new BadRequestException(
          'Theory, practical, and internal maximum marks are required for THEORY_PRACTICAL_INTERNAL structure.',
        );
      }
      const sum = theoryMax + practicalMax + internalMax + (otherMax ?? 0);
      if (sum !== totalMaxMarks) {
        throw new BadRequestException(
          `Component maximums sum (${sum}) must equal totalMaxMarks (${totalMaxMarks}).`,
        );
      }
    }
  }

  // --- Subject Combination Rules ---
  async listCombinationRules(boardStreamPublicId?: string) {
    const where: WhereOptions = {};
    if (boardStreamPublicId) {
      const bs = await this.boardStreamModel.findOne({
        where: { publicId: boardStreamPublicId },
      });
      if (!bs) return [];
      where.boardStreamId = bs.id;
    }

    const rules = await this.ruleModel.findAll({
      where,
      include: [
        { model: SubjectCombinationRuleItem, include: [AcademicSubject] },
        {
          model: BoardStream,
          include: [
            AcademicStream,
            { model: ExaminationScheme, include: [EducationBoard] },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rules.map((r) => this.serializeRule(r));
  }

  async createCombinationRule(
    dto: CreateSubjectCombinationRuleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (dto.maxSubjectCount < dto.minSubjectCount) {
      throw new BadRequestException(
        'maxSubjectCount cannot be less than minSubjectCount.',
      );
    }

    const bs = await this.boardStreamModel.findOne({
      where: { publicId: dto.boardStreamPublicId },
    });
    if (!bs) throw new BadRequestException('Board-stream mapping not found.');

    const ruleCode = dto.ruleCode.trim().toUpperCase();
    const exists = await this.ruleModel.findOne({ where: { ruleCode } });
    if (exists) throw new ConflictException(`Rule code '${ruleCode}' already exists.`);

    const subjectPublicIds = (dto.items || [])
      .map((i) => i.subjectPublicId)
      .filter((id): id is string => Boolean(id));
    const subjects =
      subjectPublicIds.length > 0
        ? await this.subjectModel.findAll({ where: { publicId: subjectPublicIds } })
        : [];
    const subjMap = new Map(subjects.map((s) => [s.publicId, s.id]));

    const created = await this.sequelize.transaction(async (transaction) => {
      const rule = await this.ruleModel.create(
        {
          boardStreamId: bs.id,
          ruleCode,
          ruleName: dto.ruleName.trim(),
          description: dto.description?.trim() || null,
          minSubjectCount: dto.minSubjectCount,
          maxSubjectCount: dto.maxSubjectCount,
          requiresSeparateApplication: dto.requiresSeparateApplication ?? false,
          effectiveExamYearFrom: dto.effectiveExamYearFrom ?? null,
          effectiveExamYearTo: dto.effectiveExamYearTo ?? null,
          status: dto.status ?? CombinationRuleStatus.ACTIVE,
          officialReference: dto.officialReference?.trim() || null,
        } as SubjectCombinationRule,
        { transaction },
      );

      if (dto.items && dto.items.length > 0) {
        await this.ruleItemModel.bulkCreate(
          dto.items.map((item, idx) => ({
            subjectCombinationRuleId: rule.id,
            academicSubjectId: item.subjectPublicId
              ? (subjMap.get(item.subjectPublicId) ?? null)
              : null,
            subjectGroupCode: item.subjectGroupCode?.trim() || null,
            requirementType: item.requirementType,
            minCount: item.minCount ?? 1,
            maxCount: item.maxCount ?? 1,
            displayOrder: item.displayOrder ?? idx,
          })) as SubjectCombinationRuleItem[],
          { transaction },
        );
      }

      return rule;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SUBJECT_COMBINATION_RULE_CREATE',
      module: 'subject_combination_rules',
      resourceType: 'subject_combination_rule',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { ruleCode: created.ruleCode, ruleName: created.ruleName },
      meta,
    });

    const loaded = await this.ruleModel.findByPk(created.id, {
      include: [
        { model: SubjectCombinationRuleItem, include: [AcademicSubject] },
        {
          model: BoardStream,
          include: [
            AcademicStream,
            { model: ExaminationScheme, include: [EducationBoard] },
          ],
        },
      ],
    });
    return this.serializeRule(loaded!);
  }

  async validateCombination(
    rulePublicId: string,
    dto: ValidateSubjectCombinationDto,
  ) {
    const rule = await this.ruleModel.findOne({
      where: { publicId: rulePublicId },
      include: [{ model: SubjectCombinationRuleItem, include: [AcademicSubject] }],
    });
    if (!rule) throw new NotFoundException('Subject combination rule not found.');

    const selectedSet = new Set(dto.subjectPublicIds);
    const errors: string[] = [];

    if (selectedSet.size < rule.minSubjectCount) {
      errors.push(
        `At least ${rule.minSubjectCount} subject(s) must be selected (selected: ${selectedSet.size}).`,
      );
    }
    if (selectedSet.size > rule.maxSubjectCount) {
      errors.push(
        `At most ${rule.maxSubjectCount} subject(s) may be selected (selected: ${selectedSet.size}).`,
      );
    }

    for (const item of rule.items || []) {
      const subjId = item.subject?.publicId;
      if (!subjId) continue;
      if (
        item.requirementType === CombinationRequirementType.REQUIRED &&
        !selectedSet.has(subjId)
      ) {
        errors.push(`Required subject '${item.subject?.subjectName}' is missing.`);
      }
      if (
        item.requirementType === CombinationRequirementType.EXCLUDED &&
        selectedSet.has(subjId)
      ) {
        errors.push(`Excluded subject '${item.subject?.subjectName}' cannot be selected.`);
      }
    }

    return {
      valid: errors.length === 0,
      requiresSeparateApplication: rule.requiresSeparateApplication,
      errors,
    };
  }

  // --- Public / Student-Facing Admission Config (Approved & Active ONLY) ---
  async getPublicBoards() {
    const boards = await this.boardModel.findAll({
      where: {
        status: BoardStatus.ACTIVE,
        isRecognisedForAdmission: true,
      },
      order: [['boardName', 'ASC']],
    });

    return boards.map((b) => ({
      publicId: b.publicId,
      boardCode: b.boardCode,
      boardName: b.boardName,
      boardType: b.boardType,
      country: b.country,
      region: b.region,
      maximumSubjectCount: b.maximumSubjectCount,
    }));
  }

  async getPublicSchemesForBoard(boardPublicId: string, examYear?: number) {
    const board = await this.boardModel.findOne({
      where: {
        publicId: boardPublicId,
        status: BoardStatus.ACTIVE,
        isRecognisedForAdmission: true,
      },
    });
    if (!board) throw new NotFoundException('Recognised education board not found.');

    const where: WhereOptions = {
      educationBoardId: board.id,
      status: ExaminationSchemeStatus.ACTIVE,
      approvalStatus: SchemeApprovalStatus.APPROVED,
    };

    if (examYear) {
      where.examYearFrom = { [Op.lte]: examYear };
      where[Op.or as unknown as string] = [
        { examYearTo: null },
        { examYearTo: { [Op.gte]: examYear } },
      ];
    }

    const schemes = await this.schemeModel.findAll({
      where,
      order: [['versionNumber', 'DESC']],
    });

    return schemes.map((s) => ({
      publicId: s.publicId,
      schemeCode: s.schemeCode,
      schemeName: s.schemeName,
      examinationType: s.examinationType,
      examYearFrom: s.examYearFrom,
      examYearTo: s.examYearTo,
      versionNumber: s.versionNumber,
    }));
  }

  async getPublicStreamsForScheme(schemePublicId: string) {
    const scheme = await this.schemeModel.findOne({
      where: {
        publicId: schemePublicId,
        status: ExaminationSchemeStatus.ACTIVE,
        approvalStatus: SchemeApprovalStatus.APPROVED,
      },
    });
    if (!scheme) {
      throw new NotFoundException('Active approved examination scheme not found.');
    }

    const boardStreams = await this.boardStreamModel.findAll({
      where: {
        examinationSchemeId: scheme.id,
        status: MappingStatus.ACTIVE,
      },
      include: [{ model: AcademicStream, where: { isActive: true }, required: true }],
      order: [['displayOrder', 'ASC']],
    });

    if (boardStreams.length > 0) {
      // Deduplicate by academicStreamId, keeping the latest mapped boardStream (higher id)
      const byStreamId = new Map<number, BoardStream>();
      for (const bs of boardStreams) {
        const prev = byStreamId.get(bs.academicStreamId);
        if (!prev || bs.id > prev.id) {
          byStreamId.set(bs.academicStreamId, bs);
        }
      }
      return Array.from(byStreamId.values())
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((bs) => ({
          publicId: bs.publicId,
          streamCode: bs.boardStreamCode || bs.stream.streamCode,
          streamName: bs.boardStreamName || bs.stream.streamName,
          commonStreamCode: bs.stream.streamCode,
        }));
    }

    // Fallback: list active streams directly from academic_streams when no board-stream mapping exists yet
    const activeStreams = await this.streamModel.findAll({
      where: { isActive: true },
      order: [
        ['displayOrder', 'ASC'],
        ['streamName', 'ASC'],
      ],
    });

    return activeStreams.map((s) => ({
      publicId: s.publicId,
      streamCode: s.streamCode,
      streamName: s.streamName,
      commonStreamCode: s.streamCode,
    }));
  }

  async getPublicStreamsForBoard(boardPublicId: string) {
    const board = await this.boardModel.findOne({
      where: {
        publicId: boardPublicId,
        status: BoardStatus.ACTIVE,
        isRecognisedForAdmission: true,
      },
    });
    if (!board) throw new NotFoundException('Recognised education board not found.');

    const boardStreams = await this.boardStreamModel.findAll({
      where: { status: MappingStatus.ACTIVE },
      include: [
        {
          model: ExaminationScheme,
          where: {
            educationBoardId: board.id,
            status: ExaminationSchemeStatus.ACTIVE,
            approvalStatus: SchemeApprovalStatus.APPROVED,
          },
          required: true,
        },
        { model: AcademicStream, where: { isActive: true }, required: true },
      ],
      order: [['displayOrder', 'ASC']],
    });

    if (boardStreams.length > 0) {
      // Deduplicate by academicStreamId, keeping the latest mapped boardStream (higher id)
      const byStreamId = new Map<number, BoardStream>();
      for (const bs of boardStreams) {
        const prev = byStreamId.get(bs.academicStreamId);
        if (!prev || bs.id > prev.id) {
          byStreamId.set(bs.academicStreamId, bs);
        }
      }
      return Array.from(byStreamId.values())
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((bs) => ({
          publicId: bs.publicId,
          streamCode: bs.boardStreamCode || bs.stream.streamCode,
          streamName: bs.boardStreamName || bs.stream.streamName,
          commonStreamCode: bs.stream.streamCode,
        }));
    }

    // Fallback: list active streams directly from academic_streams when no board-stream mapping exists yet
    const activeStreams = await this.streamModel.findAll({
      where: { isActive: true },
      order: [
        ['displayOrder', 'ASC'],
        ['streamName', 'ASC'],
      ],
    });

    return activeStreams.map((s) => ({
      publicId: s.publicId,
      streamCode: s.streamCode,
      streamName: s.streamName,
      commonStreamCode: s.streamCode,
    }));
  }

  async getPublicSubjectsForBoardStream(boardStreamPublicId: string) {
    const bs = await this.boardStreamModel.findOne({
      where: { publicId: boardStreamPublicId, status: MappingStatus.ACTIVE },
      include: [
        {
          model: ExaminationScheme,
          where: {
            status: ExaminationSchemeStatus.ACTIVE,
            approvalStatus: SchemeApprovalStatus.APPROVED,
          },
          required: true,
        },
      ],
    });
    if (!bs) {
      throw new NotFoundException(
        'Active board-stream configuration not found.',
      );
    }

    const subjects = await this.bssModel.findAll({
      where: { boardStreamId: bs.id, status: MappingStatus.ACTIVE },
      include: [{ model: AcademicSubject, where: { isActive: true }, required: true }],
      order: [['displayOrder', 'ASC'], ['boardSubjectName', 'ASC']],
    });

    return subjects.map((row) => {
      const effectiveIsLanguage =
        row.isLanguageOverride !== null
          ? row.isLanguageOverride
          : row.subject.isLanguage;
      const effectiveLanguageType = effectiveIsLanguage
        ? (row.languageTypeOverride ?? row.subject.languageType)
        : null;

      return {
        publicId: row.publicId,
        subjectPublicId: row.subject.publicId,
        boardSubjectCode: row.boardSubjectCode,
        boardSubjectName: row.boardSubjectName,
        commonSubjectCode: row.subject.subjectCode,
        subjectCategory: row.subject.subjectCategory,
        subjectType: row.subjectType,
        isLanguage: effectiveIsLanguage,
        languageType: effectiveLanguageType,
        marksStructureType: row.marksStructureType,
        theoryMaxMarks: row.theoryMaxMarks,
        practicalMaxMarks: row.practicalMaxMarks,
        internalMaxMarks: row.internalMaxMarks,
        otherComponentMaxMarks: row.otherComponentMaxMarks,
        totalMaxMarks: row.totalMaxMarks,
        isCompulsory: row.isCompulsory,
        isOptional: row.isOptional,
        isVocational: row.isVocational,
      };
    });
  }

  private serializeBoardStream(bs: BoardStream) {
    return {
      publicId: bs.publicId,
      boardStreamCode: bs.boardStreamCode,
      boardStreamName: bs.boardStreamName,
      status: bs.status,
      displayOrder: bs.displayOrder,
      remarks: bs.remarks,
      stream: bs.stream
        ? {
            publicId: bs.stream.publicId,
            streamCode: bs.stream.streamCode,
            streamName: bs.stream.streamName,
          }
        : null,
      scheme: bs.scheme
        ? {
            publicId: bs.scheme.publicId,
            schemeCode: bs.scheme.schemeCode,
            schemeName: bs.scheme.schemeName,
            versionNumber: bs.scheme.versionNumber,
            status: bs.scheme.status,
            board: bs.scheme.board
              ? {
                  publicId: bs.scheme.board.publicId,
                  boardCode: bs.scheme.board.boardCode,
                  boardName: bs.scheme.board.boardName,
                }
              : null,
          }
        : null,
    };
  }

  private serializeBoardStreamSubject(row: BoardStreamSubject) {
    const effectiveIsLanguage =
      row.isLanguageOverride !== null
        ? row.isLanguageOverride
        : (row.subject?.isLanguage ?? false);
    const effectiveLanguageType = effectiveIsLanguage
      ? (row.languageTypeOverride ?? row.subject?.languageType ?? null)
      : null;

    return {
      publicId: row.publicId,
      boardSubjectCode: row.boardSubjectCode,
      boardSubjectName: row.boardSubjectName,
      subjectType: row.subjectType,
      isLanguageOverride: row.isLanguageOverride,
      languageTypeOverride: row.languageTypeOverride,
      effectiveIsLanguage,
      effectiveLanguageType,
      marksStructureType: row.marksStructureType,
      theoryMaxMarks: row.theoryMaxMarks,
      practicalMaxMarks: row.practicalMaxMarks,
      internalMaxMarks: row.internalMaxMarks,
      otherComponentMaxMarks: row.otherComponentMaxMarks,
      totalMaxMarks: row.totalMaxMarks,
      isCompulsory: row.isCompulsory,
      isOptional: row.isOptional,
      isVocational: row.isVocational,
      displayOrder: row.displayOrder,
      status: row.status,
      officialReference: row.officialReference,
      remarks: row.remarks,
      subject: row.subject
        ? {
            publicId: row.subject.publicId,
            subjectCode: row.subject.subjectCode,
            subjectName: row.subject.subjectName,
            subjectCategory: row.subject.subjectCategory,
            isLanguage: row.subject.isLanguage,
            languageType: row.subject.languageType,
          }
        : null,
      boardStreamPublicId: row.boardStream?.publicId ?? null,
    };
  }

  private serializeRule(r: SubjectCombinationRule) {
    return {
      publicId: r.publicId,
      ruleCode: r.ruleCode,
      ruleName: r.ruleName,
      description: r.description,
      minSubjectCount: r.minSubjectCount,
      maxSubjectCount: r.maxSubjectCount,
      requiresSeparateApplication: r.requiresSeparateApplication,
      effectiveExamYearFrom: r.effectiveExamYearFrom,
      effectiveExamYearTo: r.effectiveExamYearTo,
      status: r.status,
      officialReference: r.officialReference,
      boardStreamPublicId: r.boardStream?.publicId ?? null,
      items: (r.items || []).map((i) => ({
        requirementType: i.requirementType,
        subjectGroupCode: i.subjectGroupCode,
        minCount: i.minCount,
        maxCount: i.maxCount,
        subject: i.subject
          ? {
              publicId: i.subject.publicId,
              subjectCode: i.subject.subjectCode,
              subjectName: i.subject.subjectName,
            }
          : null,
      })),
    };
  }
}
