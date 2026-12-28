import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { AcademicSubject, LanguageType } from './models/academic-subject.model';
import {
  CreateAcademicSubjectDto,
  QueryAcademicSubjectsDto,
  UpdateAcademicSubjectDto,
  UpdateSubjectStatusDto,
} from './dto/subjects.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class SubjectsService {
  constructor(
    @InjectModel(AcademicSubject)
    private readonly subjectModel: typeof AcademicSubject,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: QueryAcademicSubjectsDto) {
    const where: WhereOptions = {};
    if (query.subjectCategory) where.subjectCategory = query.subjectCategory;
    if (query.isLanguage === 'true' || query.isLanguage === 'false') {
      where.isLanguage = query.isLanguage === 'true';
    }
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { subjectName: { [Op.like]: p } },
        { subjectCode: { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.subjectModel.findAndCountAll({
      where,
      order: [
        ['displayOrder', 'ASC'],
        ['subjectName', 'ASC'],
      ],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((s) => this.serialize(s)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string) {
    const subject = await this.subjectModel.findOne({ where: { publicId } });
    if (!subject) throw new NotFoundException('Academic subject not found.');
    return this.serialize(subject);
  }

  async create(
    dto: CreateAcademicSubjectDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    this.validateLanguageClassification(dto.isLanguage, dto.languageType ?? null);

    const code = dto.subjectCode.trim().toUpperCase();
    const exists = await this.subjectModel.findOne({ where: { subjectCode: code } });
    if (exists) {
      throw new ConflictException(`Subject with code '${code}' already exists.`);
    }

    const subject = await this.subjectModel.create({
      subjectCode: code,
      subjectName: dto.subjectName.trim(),
      subjectCategory: dto.subjectCategory,
      isLanguage: dto.isLanguage,
      languageType: dto.isLanguage ? (dto.languageType ?? null) : null,
      description: dto.description?.trim() || null,
      displayOrder: dto.displayOrder ?? 0,
      isActive: true,
    } as AcademicSubject);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_SUBJECT_CREATE',
      module: 'academic_subjects',
      resourceType: 'academic_subject',
      resourcePublicId: subject.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        subjectCode: subject.subjectCode,
        isLanguage: subject.isLanguage,
        languageType: subject.languageType,
      },
      meta,
    });

    return this.serialize(subject);
  }

  async update(
    publicId: string,
    dto: UpdateAcademicSubjectDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const subject = await this.subjectModel.findOne({ where: { publicId } });
    if (!subject) throw new NotFoundException('Academic subject not found.');

    const nextIsLanguage =
      dto.isLanguage !== undefined ? dto.isLanguage : subject.isLanguage;
    const nextLanguageType =
      dto.languageType !== undefined
        ? dto.languageType
        : nextIsLanguage
          ? subject.languageType
          : null;

    this.validateLanguageClassification(nextIsLanguage, nextLanguageType);

    if (dto.subjectName !== undefined) subject.subjectName = dto.subjectName.trim();
    if (dto.subjectCategory !== undefined) subject.subjectCategory = dto.subjectCategory;
    subject.isLanguage = nextIsLanguage;
    subject.languageType = nextIsLanguage ? nextLanguageType : null;
    if (dto.description !== undefined) subject.description = dto.description.trim() || null;
    if (dto.displayOrder !== undefined) subject.displayOrder = dto.displayOrder;
    await subject.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_SUBJECT_UPDATE',
      module: 'academic_subjects',
      resourceType: 'academic_subject',
      resourcePublicId: subject.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        subjectCode: subject.subjectCode,
        isLanguage: subject.isLanguage,
        languageType: subject.languageType,
      },
      meta,
    });

    return this.serialize(subject);
  }

  async updateStatus(
    publicId: string,
    dto: UpdateSubjectStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const subject = await this.subjectModel.findOne({ where: { publicId } });
    if (!subject) throw new NotFoundException('Academic subject not found.');
    subject.isActive = dto.isActive;
    await subject.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_SUBJECT_STATUS_CHANGE',
      module: 'academic_subjects',
      resourceType: 'academic_subject',
      resourcePublicId: subject.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { isActive: dto.isActive },
      meta,
    });

    return this.serialize(subject);
  }

  validateLanguageClassification(
    isLanguage: boolean,
    languageType: LanguageType | null,
  ): void {
    if (!isLanguage && languageType !== null) {
      throw new BadRequestException(
        'languageType must be null when isLanguage is false.',
      );
    }
    if (isLanguage && !languageType) {
      throw new BadRequestException(
        'A valid languageType (e.g., ENGLISH, FIRST_LANGUAGE, OTHER_LANGUAGE) is required when isLanguage is true.',
      );
    }
  }

  private serialize(s: AcademicSubject) {
    return {
      publicId: s.publicId,
      subjectCode: s.subjectCode,
      subjectName: s.subjectName,
      subjectCategory: s.subjectCategory,
      isLanguage: s.isLanguage,
      languageType: s.languageType,
      description: s.description,
      displayOrder: s.displayOrder,
      isActive: s.isActive,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }
}
