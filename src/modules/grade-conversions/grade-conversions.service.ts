import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions } from 'sequelize';
import {
  GradeConversionApprovalStatus,
  GradeConversionRule,
  GradeConversionType,
  GradeRuleStatus,
} from './models/grade-conversion-rule.model';
import { ExaminationScheme } from '../education-boards/models/examination-scheme.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import {
  CreateGradeConversionRuleDto,
  UpdateGradeConversionRuleDto,
} from './dto/grade-conversions.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequestMeta } from '../../common/utils/security.util';

@Injectable()
export class GradeConversionsService {
  constructor(
    @InjectModel(GradeConversionRule)
    private readonly ruleModel: typeof GradeConversionRule,
    @InjectModel(ExaminationScheme)
    private readonly schemeModel: typeof ExaminationScheme,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(schemePublicId?: string) {
    const where: WhereOptions = {};
    if (schemePublicId) {
      const scheme = await this.schemeModel.findOne({
        where: { publicId: schemePublicId },
      });
      if (!scheme) return [];
      where.examinationSchemeId = scheme.id;
    }

    const rows = await this.ruleModel.findAll({
      where,
      include: [{ model: ExaminationScheme, include: [EducationBoard] }],
      order: [['gradeCode', 'ASC']],
    });

    return rows.map((r) => this.serialize(r));
  }

  async create(
    dto: CreateGradeConversionRuleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const scheme = await this.schemeModel.findOne({
      where: { publicId: dto.schemePublicId },
    });
    if (!scheme) throw new BadRequestException('Examination scheme not found.');

    if (
      dto.conversionType !== GradeConversionType.MANUAL_REVIEW &&
      dto.convertedValue === undefined
    ) {
      throw new BadRequestException(
        'convertedValue is required unless conversionType is MANUAL_REVIEW.',
      );
    }

    const row = await this.ruleModel.create({
      examinationSchemeId: scheme.id,
      gradeCode: dto.gradeCode.trim().toUpperCase(),
      minimumGradePoint:
        dto.minimumGradePoint !== undefined
          ? dto.minimumGradePoint.toFixed(2)
          : null,
      maximumGradePoint:
        dto.maximumGradePoint !== undefined
          ? dto.maximumGradePoint.toFixed(2)
          : null,
      conversionType: dto.conversionType,
      convertedValue:
        dto.convertedValue !== undefined ? dto.convertedValue.toFixed(2) : null,
      effectiveExamYearFrom: dto.effectiveExamYearFrom ?? null,
      effectiveExamYearTo: dto.effectiveExamYearTo ?? null,
      officialReference: dto.officialReference?.trim() || null,
      approvalStatus: GradeConversionApprovalStatus.DRAFT,
      status: GradeRuleStatus.ACTIVE,
    } as GradeConversionRule);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'GRADE_CONVERSION_RULE_CREATE',
      module: 'grade_conversion_rules',
      resourceType: 'grade_conversion_rule',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { gradeCode: row.gradeCode, conversionType: row.conversionType },
      meta,
    });

    const loaded = await this.ruleModel.findByPk(row.id, {
      include: [{ model: ExaminationScheme, include: [EducationBoard] }],
    });
    return this.serialize(loaded!);
  }

  async update(
    publicId: string,
    dto: UpdateGradeConversionRuleDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const row = await this.ruleModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('Grade conversion rule not found.');

    if (dto.conversionType !== undefined) row.conversionType = dto.conversionType;
    if (dto.convertedValue !== undefined) {
      row.convertedValue = dto.convertedValue.toFixed(2);
    }
    if (dto.officialReference !== undefined) {
      row.officialReference = dto.officialReference.trim() || null;
    }
    if (dto.approvalStatus !== undefined) row.approvalStatus = dto.approvalStatus;
    if (dto.status !== undefined) row.status = dto.status;
    await row.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'GRADE_CONVERSION_RULE_UPDATE',
      module: 'grade_conversion_rules',
      resourceType: 'grade_conversion_rule',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { approvalStatus: row.approvalStatus, status: row.status },
      meta,
    });

    const loaded = await this.ruleModel.findByPk(row.id, {
      include: [{ model: ExaminationScheme, include: [EducationBoard] }],
    });
    return this.serialize(loaded!);
  }

  private serialize(r: GradeConversionRule) {
    return {
      publicId: r.publicId,
      gradeCode: r.gradeCode,
      minimumGradePoint: r.minimumGradePoint ? Number(r.minimumGradePoint) : null,
      maximumGradePoint: r.maximumGradePoint ? Number(r.maximumGradePoint) : null,
      conversionType: r.conversionType,
      convertedValue: r.convertedValue ? Number(r.convertedValue) : null,
      effectiveExamYearFrom: r.effectiveExamYearFrom,
      effectiveExamYearTo: r.effectiveExamYearTo,
      officialReference: r.officialReference,
      approvalStatus: r.approvalStatus,
      status: r.status,
      scheme: r.scheme
        ? {
            publicId: r.scheme.publicId,
            schemeCode: r.scheme.schemeCode,
            schemeName: r.scheme.schemeName,
            boardName: r.scheme.board?.boardName ?? null,
          }
        : null,
    };
  }
}
