import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import {
  BoardRecognitionStatus,
  BoardStatus,
  BoardType,
  EducationBoard,
} from './models/education-board.model';
import {
  ExaminationScheme,
  ExaminationSchemeStatus,
  SchemeApprovalStatus,
} from './models/examination-scheme.model';
import {
  CreateEducationBoardDto,
  CreateExaminationSchemeDto,
  QueryEducationBoardsDto,
  QueryExaminationSchemesDto,
  UpdateBoardStatusDto,
  UpdateEducationBoardDto,
  UpdateExaminationSchemeDto,
} from './dto/education-boards.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class EducationBoardsService {
  constructor(
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    @InjectModel(ExaminationScheme)
    private readonly schemeModel: typeof ExaminationScheme,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAllBoards(query: QueryEducationBoardsDto) {
    const where: WhereOptions = {};
    if (query.status) where.status = query.status;
    if (query.boardType) where.boardType = query.boardType;
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { boardName: { [Op.like]: p } },
        { boardCode: { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.boardModel.findAndCountAll({
      where,
      include: [{ model: ExaminationScheme, attributes: ['id', 'status'] }],
      distinct: true,
      order: [['boardName', 'ASC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((b) => this.serializeBoard(b)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOneBoard(publicId: string) {
    const board = await this.boardModel.findOne({
      where: { publicId },
      include: [ExaminationScheme],
    });
    if (!board) throw new NotFoundException('Education board not found.');
    return this.serializeBoard(board);
  }

  async createBoard(
    dto: CreateEducationBoardDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const code = dto.boardCode.trim().toUpperCase();
    const exists = await this.boardModel.findOne({ where: { boardCode: code } });
    if (exists) {
      throw new ConflictException(`Education board '${code}' already exists.`);
    }

    const board = await this.boardModel.create({
      boardCode: code,
      boardName: dto.boardName.trim(),
      boardType: dto.boardType ?? BoardType.STATE,
      country: dto.country?.trim() || 'India',
      region: dto.region?.trim() || null,
      officialWebsite: dto.officialWebsite?.trim() || null,
      recognitionStatus:
        dto.recognitionStatus ?? BoardRecognitionStatus.PENDING_VERIFICATION,
      isRecognisedForAdmission: dto.isRecognisedForAdmission ?? false,
      status: dto.status ?? BoardStatus.DRAFT,
      maximumSubjectCount: dto.maximumSubjectCount ?? 6,
      officialReference: dto.officialReference?.trim() || null,
      remarks: dto.remarks?.trim() || null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as EducationBoard);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EDUCATION_BOARD_CREATE',
      module: 'education_boards',
      resourceType: 'education_board',
      resourcePublicId: board.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { boardCode: board.boardCode, boardName: board.boardName },
      meta,
    });

    return this.findOneBoard(board.publicId);
  }

  async updateBoard(
    publicId: string,
    dto: UpdateEducationBoardDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const board = await this.boardModel.findOne({ where: { publicId } });
    if (!board) throw new NotFoundException('Education board not found.');

    if (dto.boardName !== undefined) board.boardName = dto.boardName.trim();
    if (dto.boardType !== undefined) board.boardType = dto.boardType;
    if (dto.country !== undefined) board.country = dto.country.trim();
    if (dto.region !== undefined) board.region = dto.region.trim() || null;
    if (dto.officialWebsite !== undefined) {
      board.officialWebsite = dto.officialWebsite.trim() || null;
    }
    if (dto.recognitionStatus !== undefined) {
      board.recognitionStatus = dto.recognitionStatus;
    }
    if (dto.isRecognisedForAdmission !== undefined) {
      board.isRecognisedForAdmission = dto.isRecognisedForAdmission;
    }
    if (dto.maximumSubjectCount !== undefined) {
      board.maximumSubjectCount = dto.maximumSubjectCount;
    }
    if (dto.officialReference !== undefined) {
      board.officialReference = dto.officialReference.trim() || null;
    }
    if (dto.remarks !== undefined) board.remarks = dto.remarks.trim() || null;
    board.updatedBy = actor.id;
    await board.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EDUCATION_BOARD_UPDATE',
      module: 'education_boards',
      resourceType: 'education_board',
      resourcePublicId: board.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { boardCode: board.boardCode, recognitionStatus: board.recognitionStatus },
      meta,
    });

    return this.findOneBoard(board.publicId);
  }

  async updateBoardStatus(
    publicId: string,
    dto: UpdateBoardStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const board = await this.boardModel.findOne({ where: { publicId } });
    if (!board) throw new NotFoundException('Education board not found.');
    const prev = board.status;
    board.status = dto.status;
    board.updatedBy = actor.id;
    await board.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EDUCATION_BOARD_STATUS_CHANGE',
      module: 'education_boards',
      resourceType: 'education_board',
      resourcePublicId: board.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { before: prev, after: dto.status },
      meta,
    });

    return this.findOneBoard(board.publicId);
  }

  // --- Examination Schemes ---
  async findAllSchemes(query: QueryExaminationSchemesDto) {
    const where: WhereOptions = {};
    if (query.status) where.status = query.status;
    if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
    if (query.boardPublicId) {
      const board = await this.boardModel.findOne({
        where: { publicId: query.boardPublicId },
      });
      if (!board) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      where.educationBoardId = board.id;
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.schemeModel.findAndCountAll({
      where,
      include: [EducationBoard],
      order: [
        ['createdAt', 'DESC'],
        ['versionNumber', 'DESC'],
      ],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((s) => this.serializeScheme(s)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOneScheme(publicId: string) {
    const scheme = await this.schemeModel.findOne({
      where: { publicId },
      include: [EducationBoard],
    });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');
    return this.serializeScheme(scheme);
  }

  async createScheme(
    dto: CreateExaminationSchemeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    this.validateSchemeRanges(
      dto.examYearFrom,
      dto.examYearTo,
      dto.effectiveFrom,
      dto.effectiveTo,
    );

    const board = await this.boardModel.findOne({
      where: { publicId: dto.boardPublicId },
    });
    if (!board) throw new BadRequestException('Selected education board not found.');

    const schemeCode = dto.schemeCode.trim().toUpperCase();
    const latest = await this.schemeModel.findOne({
      where: { schemeCode },
      order: [['versionNumber', 'DESC']],
    });
    const nextVersion = latest ? latest.versionNumber + 1 : 1;

    const scheme = await this.schemeModel.create({
      educationBoardId: board.id,
      schemeCode,
      schemeName: dto.schemeName.trim(),
      examinationType: dto.examinationType.trim(),
      examYearFrom: dto.examYearFrom,
      examYearTo: dto.examYearTo ?? null,
      versionNumber: nextVersion,
      effectiveFrom: dto.effectiveFrom.slice(0, 10),
      effectiveTo: dto.effectiveTo ? dto.effectiveTo.slice(0, 10) : null,
      status: ExaminationSchemeStatus.DRAFT,
      approvalStatus: SchemeApprovalStatus.DRAFT,
      officialReference: dto.officialReference?.trim() || null,
      remarks: dto.remarks?.trim() || null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as ExaminationScheme);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_CREATE',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        boardCode: board.boardCode,
        schemeCode: scheme.schemeCode,
        versionNumber: scheme.versionNumber,
      },
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  async updateScheme(
    publicId: string,
    dto: UpdateExaminationSchemeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const scheme = await this.schemeModel.findOne({ where: { publicId } });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');

    if (scheme.status !== ExaminationSchemeStatus.DRAFT) {
      throw new BadRequestException(
        'Only DRAFT schemes can be modified directly. Create a new scheme version for active or retired schemes.',
      );
    }

    const nextYearFrom = dto.examYearFrom ?? scheme.examYearFrom;
    const nextYearTo = dto.examYearTo !== undefined ? dto.examYearTo : scheme.examYearTo ?? undefined;
    const nextEffFrom = dto.effectiveFrom ? dto.effectiveFrom.slice(0, 10) : scheme.effectiveFrom;
    const nextEffTo = dto.effectiveTo !== undefined ? dto.effectiveTo?.slice(0, 10) : scheme.effectiveTo ?? undefined;

    this.validateSchemeRanges(nextYearFrom, nextYearTo, nextEffFrom, nextEffTo);

    if (dto.schemeName !== undefined) scheme.schemeName = dto.schemeName.trim();
    if (dto.examinationType !== undefined) scheme.examinationType = dto.examinationType.trim();
    scheme.examYearFrom = nextYearFrom;
    scheme.examYearTo = nextYearTo ?? null;
    scheme.effectiveFrom = nextEffFrom;
    scheme.effectiveTo = nextEffTo ?? null;
    if (dto.officialReference !== undefined) {
      scheme.officialReference = dto.officialReference.trim() || null;
    }
    if (dto.remarks !== undefined) scheme.remarks = dto.remarks.trim() || null;
    scheme.updatedBy = actor.id;
    await scheme.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_UPDATE',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { schemeCode: scheme.schemeCode, versionNumber: scheme.versionNumber },
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  async submitScheme(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const scheme = await this.schemeModel.findOne({ where: { publicId } });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');
    if (scheme.status !== ExaminationSchemeStatus.DRAFT) {
      throw new BadRequestException('Only DRAFT schemes can be submitted for approval.');
    }
    scheme.approvalStatus = SchemeApprovalStatus.SUBMITTED;
    scheme.updatedBy = actor.id;
    await scheme.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_SUBMIT',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  async approveScheme(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const scheme = await this.schemeModel.findOne({ where: { publicId } });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');
    if (
      scheme.approvalStatus !== SchemeApprovalStatus.SUBMITTED &&
      scheme.approvalStatus !== SchemeApprovalStatus.DRAFT
    ) {
      throw new BadRequestException('Scheme is not eligible for approval.');
    }
    scheme.approvalStatus = SchemeApprovalStatus.APPROVED;
    scheme.approvedBy = actor.id;
    scheme.approvedAt = new Date();
    scheme.updatedBy = actor.id;
    await scheme.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_APPROVE',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  async activateScheme(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const scheme = await this.schemeModel.findOne({ where: { publicId } });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');
    if (scheme.approvalStatus !== SchemeApprovalStatus.APPROVED) {
      throw new BadRequestException(
        'Examination scheme must be APPROVED before it can be activated.',
      );
    }
    scheme.status = ExaminationSchemeStatus.ACTIVE;
    scheme.updatedBy = actor.id;
    await scheme.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_ACTIVATE',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  async retireScheme(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const scheme = await this.schemeModel.findOne({ where: { publicId } });
    if (!scheme) throw new NotFoundException('Examination scheme not found.');
    scheme.status = ExaminationSchemeStatus.RETIRED;
    scheme.updatedBy = actor.id;
    await scheme.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAMINATION_SCHEME_RETIRE',
      module: 'examination_schemes',
      resourceType: 'examination_scheme',
      resourcePublicId: scheme.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOneScheme(scheme.publicId);
  }

  private validateSchemeRanges(
    yearFrom: number,
    yearTo: number | undefined,
    effFrom: string,
    effTo: string | undefined,
  ): void {
    if (yearTo !== undefined && yearTo < yearFrom) {
      throw new BadRequestException('Exam year "to" cannot be earlier than "from".');
    }
    if (effTo && new Date(effTo) < new Date(effFrom)) {
      throw new BadRequestException('Effective-to date cannot be earlier than effective-from date.');
    }
  }

  private serializeBoard(b: EducationBoard) {
    return {
      publicId: b.publicId,
      boardCode: b.boardCode,
      boardName: b.boardName,
      boardType: b.boardType,
      country: b.country,
      region: b.region,
      officialWebsite: b.officialWebsite,
      recognitionStatus: b.recognitionStatus,
      isRecognisedForAdmission: b.isRecognisedForAdmission,
      status: b.status,
      maximumSubjectCount: b.maximumSubjectCount,
      officialReference: b.officialReference,
      remarks: b.remarks,
      schemeCount: (b.schemes || []).length,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
    };
  }

  private serializeScheme(s: ExaminationScheme) {
    return {
      publicId: s.publicId,
      schemeCode: s.schemeCode,
      schemeName: s.schemeName,
      examinationType: s.examinationType,
      examYearFrom: s.examYearFrom,
      examYearTo: s.examYearTo,
      versionNumber: s.versionNumber,
      effectiveFrom: s.effectiveFrom,
      effectiveTo: s.effectiveTo,
      status: s.status,
      approvalStatus: s.approvalStatus,
      officialReference: s.officialReference,
      approvedAt: s.approvedAt,
      remarks: s.remarks,
      board: s.board
        ? {
            publicId: s.board.publicId,
            boardCode: s.board.boardCode,
            boardName: s.board.boardName,
          }
        : null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }
}
