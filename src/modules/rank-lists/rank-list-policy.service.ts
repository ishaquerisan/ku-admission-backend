import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { RankListPolicySet } from './models/rank-list-policy-set.model';
import { RankListPolicyVersion } from './models/rank-list-policy-version.model';
import { RankListPolicyCategory } from './models/rank-list-policy-category.model';
import { RankListTieBreakRule } from './models/rank-list-tie-break-rule.model';
import {
  FinalTiePolicy,
  NullHandling,
  RankingScope,
  RankListPolicyStatus,
  RankListType,
  SortDirection,
  TieBreakFieldCode,
} from './models/rank-lists.enums';
import {
  AddPolicyCategoryListDto,
  AddTieBreakRuleDto,
  CreateRankListPolicySetDto,
  CreateRankListPolicyVersionDto,
  RankListActionRemarksDto,
  UpdateRankListPolicyVersionDto,
} from './dto/rank-lists.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class RankListPolicyService {
  constructor(
    @InjectModel(RankListPolicySet)
    private readonly policySetModel: typeof RankListPolicySet,
    @InjectModel(RankListPolicyVersion)
    private readonly policyVersionModel: typeof RankListPolicyVersion,
    @InjectModel(RankListPolicyCategory)
    private readonly policyCategoryModel: typeof RankListPolicyCategory,
    @InjectModel(RankListTieBreakRule)
    private readonly tieBreakRuleModel: typeof RankListTieBreakRule,
    @InjectModel(AdmissionType)
    private readonly admissionTypeModel: typeof AdmissionType,
    @InjectModel(AdmissionCycle)
    private readonly admissionCycleModel: typeof AdmissionCycle,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(ReservationCategory)
    private readonly categoryModel: typeof ReservationCategory,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listPolicySets(admissionTypeId?: number) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;

    return this.policySetModel.findAll({
      where,
      include: [
        { model: AdmissionType, attributes: ['publicId', 'code', 'name'] },
        {
          model: RankListPolicyVersion,
          include: [
            { model: AcademicYear, attributes: ['publicId', 'code', 'name'] },
            { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
  }

  async getPolicySet(publicId: string) {
    const set = await this.policySetModel.findOne({
      where: { publicId },
      include: [
        { model: AdmissionType, attributes: ['publicId', 'code', 'name'] },
        {
          model: RankListPolicyVersion,
          include: [
            { model: AcademicYear, attributes: ['publicId', 'code', 'name'] },
            { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
          ],
        },
      ],
    });
    if (!set) throw new NotFoundException('Rank list policy set not found.');
    return set;
  }

  async createPolicySet(
    dto: CreateRankListPolicySetDto,
    actor: AuthenticatedUser,
    activeAdmissionTypeId?: number,
  ) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.policySetModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Rank list policy set '${code}' already exists.`);

    let admissionTypeId = activeAdmissionTypeId;
    if (dto.admissionTypePublicId) {
      const at = await this.admissionTypeModel.findOne({
        where: { publicId: dto.admissionTypePublicId, isActive: true },
      });
      if (!at) throw new BadRequestException('Invalid admission type.');
      admissionTypeId = at.id;
    }
    if (!admissionTypeId) {
      throw new BadRequestException('An active admission stream/type is required.');
    }

    const created = await this.policySetModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      admissionTypeId,
      isActive: true,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as RankListPolicySet);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_POLICY_SET_CREATED',
      module: 'rank_lists',
      resourceType: 'rank_list_policy_set',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, admissionTypeId },
    });

    // Automatically create initial v1 DRAFT version with default tie-breaks & categories
    // so the new policy set can be configured, submitted, approved, and published immediately.
    await this.createPolicyVersion(created.publicId, {}, actor);

    return this.getPolicySet(created.publicId);
  }

  async createPolicyVersion(
    setPublicId: string,
    dto: CreateRankListPolicyVersionDto,
    actor: AuthenticatedUser,
  ) {
    const set = await this.policySetModel.findOne({ where: { publicId: setPublicId } });
    if (!set) throw new NotFoundException('Rank list policy set not found.');

    const year = dto.academicYearPublicId
      ? await this.academicYearModel.findOne({
          where: { publicId: dto.academicYearPublicId },
        })
      : (await this.academicYearModel.findOne({ where: { status: 'ACTIVE' } })) ||
        (await this.academicYearModel.findOne({ order: [['id', 'DESC']] }));
    if (!year) throw new BadRequestException('Academic year not found.');

    let cycleId: number | null = null;
    if (dto.admissionCyclePublicId) {
      const cycle = await this.admissionCycleModel.findOne({
        where: { publicId: dto.admissionCyclePublicId },
      });
      if (!cycle || cycle.admissionTypeId !== set.admissionTypeId) {
        throw new BadRequestException('Admission cycle does not belong to this stream.');
      }
      cycleId = cycle.id;
    } else {
      const matchingCycle = await this.admissionCycleModel.findOne({
        where: { admissionTypeId: set.admissionTypeId, academicYearId: year.id },
      });
      cycleId = matchingCycle?.id ?? null;
    }

    const latest = await this.policyVersionModel.findOne({
      where: { rankListPolicySetId: set.id },
      order: [['versionNumber', 'DESC']],
    });

    const created = await this.policyVersionModel.create({
      rankListPolicySetId: set.id,
      versionNumber: latest ? latest.versionNumber + 1 : 1,
      admissionTypeId: set.admissionTypeId,
      admissionCycleId: cycleId,
      academicYearId: year.id,
      rankingScope: dto.rankingScope ?? RankingScope.COLLEGE_COURSE,
      includeReservedInGeneral: dto.includeReservedInGeneral ?? true,
      requirePublishedSeatMatrix: dto.requirePublishedSeatMatrix ?? true,
      allowProvisionalClaims: dto.allowProvisionalClaims ?? true,
      finalTiePolicy: dto.finalTiePolicy ?? FinalTiePolicy.UNIVERSITY_DEFINED_FINAL_RULE,
      allowStudentSelfView: dto.allowStudentSelfView ?? true,
      showScoreInPublicList: dto.showScoreInPublicList ?? true,
      sourceReference: dto.sourceReference?.trim() ?? null,
      status: RankListPolicyStatus.DRAFT,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as RankListPolicyVersion);

    // Seed default tie-break rules
    const defaultTieBreaks = [
      { sequence: 1, fieldCode: TieBreakFieldCode.QUALIFYING_TOTAL, sortDirection: SortDirection.DESC },
      { sequence: 2, fieldCode: TieBreakFieldCode.ENGLISH_MARKS, sortDirection: SortDirection.DESC },
      { sequence: 3, fieldCode: TieBreakFieldCode.DATE_OF_BIRTH, sortDirection: SortDirection.ASC },
      { sequence: 4, fieldCode: TieBreakFieldCode.ATTEMPT_COUNT, sortDirection: SortDirection.ASC },
    ];
    await this.tieBreakRuleModel.bulkCreate(
      defaultTieBreaks.map((tb) => ({
        rankListPolicyVersionId: created.id,
        sequence: tb.sequence,
        fieldCode: tb.fieldCode,
        sortDirection: tb.sortDirection,
        nullHandling: NullHandling.NULLS_LAST,
        isActive: true,
      })) as unknown as RankListTieBreakRule[],
    );

    // Seed default reservation category rank lists (General/Open Merit is always generated automatically)
    const defaultCodes = ['ETB', 'MU', 'LC', 'OBX', 'OBH', 'SC', 'ST', 'EWS'];
    const cats = await this.categoryModel.findAll({
      where: { code: { [Op.in]: defaultCodes } },
    });
    const catByCode = new Map(cats.map((c) => [c.code.toUpperCase(), c]));
    const catRows = defaultCodes
      .map((code, idx) => {
        const cat = catByCode.get(code);
        if (!cat) return null;
        return {
          rankListPolicyVersionId: created.id,
          reservationCategoryId: cat.id,
          listCode: code,
          listName: cat.name,
          listType: cat.parentId ? RankListType.SUBCATEGORY : RankListType.CATEGORY,
          requireVerifiedClaim: false,
          displayOrder: idx + 1,
          isActive: true,
        };
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    if (catRows.length > 0) {
      await this.policyCategoryModel.bulkCreate(
        catRows as unknown as RankListPolicyCategory[],
      );
    }

    return this.getPolicyVersion(created.publicId);
  }

  async getPolicyVersion(publicId: string): Promise<RankListPolicyVersion> {
    const ver = await this.policyVersionModel.findOne({
      where: { publicId },
      include: [
        { model: RankListPolicySet },
        { model: AdmissionType, attributes: ['publicId', 'code', 'name'] },
        { model: AcademicYear, attributes: ['publicId', 'code', 'name'] },
        { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
        { model: RankListPolicyCategory, include: [ReservationCategory] },
        { model: RankListTieBreakRule },
      ],
    });
    if (!ver) throw new NotFoundException('Rank list policy version not found.');
    return ver;
  }

  private assertMutable(ver: RankListPolicyVersion) {
    if (ver.status !== RankListPolicyStatus.DRAFT) {
      throw new BadRequestException(
        `Ranking policy version is '${ver.status}' and immutable. Create a new version for changes.`,
      );
    }
  }

  async updatePolicyVersion(
    publicId: string,
    dto: UpdateRankListPolicyVersionDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    this.assertMutable(ver);

    if (dto.rankingScope !== undefined) ver.rankingScope = dto.rankingScope;
    if (dto.includeReservedInGeneral !== undefined)
      ver.includeReservedInGeneral = dto.includeReservedInGeneral;
    if (dto.requirePublishedSeatMatrix !== undefined)
      ver.requirePublishedSeatMatrix = dto.requirePublishedSeatMatrix;
    if (dto.allowProvisionalClaims !== undefined)
      ver.allowProvisionalClaims = dto.allowProvisionalClaims;
    if (dto.finalTiePolicy !== undefined) ver.finalTiePolicy = dto.finalTiePolicy;
    if (dto.allowStudentSelfView !== undefined)
      ver.allowStudentSelfView = dto.allowStudentSelfView;
    if (dto.showScoreInPublicList !== undefined)
      ver.showScoreInPublicList = dto.showScoreInPublicList;
    if (dto.sourceReference !== undefined)
      ver.sourceReference = dto.sourceReference.trim() || null;

    ver.updatedBy = actor.id;
    await ver.save();
    return this.getPolicyVersion(publicId);
  }

  async addCategoryList(versionPublicId: string, dto: AddPolicyCategoryListDto) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutable(ver);

    const cat = await this.categoryModel.findOne({ where: { publicId: dto.categoryPublicId } });
    if (!cat) throw new BadRequestException('Reservation category not found.');

    return this.policyCategoryModel.create({
      rankListPolicyVersionId: ver.id,
      reservationCategoryId: cat.id,
      listCode: dto.listCode.trim().toUpperCase(),
      listName: dto.listName.trim(),
      listType: dto.listType ?? RankListType.CATEGORY,
      requireVerifiedClaim: dto.requireVerifiedClaim ?? false,
      displayOrder: dto.displayOrder ?? (ver.categories?.length ?? 0) + 1,
      isActive: true,
    } as unknown as RankListPolicyCategory);
  }

  async addTieBreakRule(versionPublicId: string, dto: AddTieBreakRuleDto) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutable(ver);

    return this.tieBreakRuleModel.create({
      rankListPolicyVersionId: ver.id,
      sequence: dto.sequence,
      fieldCode: dto.fieldCode,
      sortDirection: dto.sortDirection,
      nullHandling: dto.nullHandling ?? NullHandling.NULLS_LAST,
      sourceReference: dto.sourceReference?.trim() ?? null,
      isActive: true,
    } as unknown as RankListTieBreakRule);
  }

  async validatePolicyVersion(publicId: string) {
    const ver = await this.getPolicyVersion(publicId);
    const errors: string[] = [];
    const warnings: string[] = [];

    const activeTieRules = (ver.tieBreakRules ?? []).filter((r) => r.isActive);
    if (activeTieRules.length === 0) {
      warnings.push('No tie-break fields configured; equal final index scores will go directly to final tie policy.');
    }

    const seqs = activeTieRules.map((r) => r.sequence);
    if (new Set(seqs).size !== seqs.length) {
      errors.push('Duplicate sequence numbers found in tie-break rules.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      status: ver.status,
      rankingScope: ver.rankingScope,
      finalTiePolicy: ver.finalTiePolicy,
    };
  }

  async submitPolicyVersion(
    publicId: string,
    _dto: RankListActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    this.assertMutable(ver);
    const validation = await this.validatePolicyVersion(publicId);
    if (!validation.isValid) {
      throw new BadRequestException({ message: 'Policy validation failed.', errors: validation.errors });
    }

    ver.status = RankListPolicyStatus.SUBMITTED;
    ver.submittedBy = actor.id;
    ver.submittedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    return this.getPolicyVersion(publicId);
  }

  async approvePolicyVersion(
    publicId: string,
    _dto: RankListActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    if (ver.status !== RankListPolicyStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED ranking policies can be approved.');
    }
    if (ver.submittedBy && ver.submittedBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Separation of duties: submitter cannot approve their own policy.');
    }

    ver.status = RankListPolicyStatus.APPROVED;
    ver.approvedBy = actor.id;
    ver.approvedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    return this.getPolicyVersion(publicId);
  }

  async publishPolicyVersion(
    publicId: string,
    _dto: RankListActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    if (ver.status !== RankListPolicyStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED ranking policies can be published.');
    }

    await this.policyVersionModel.update(
      { status: RankListPolicyStatus.SUPERSEDED },
      {
        where: {
          rankListPolicySetId: ver.rankListPolicySetId,
          status: RankListPolicyStatus.PUBLISHED,
          id: { [Op.ne]: ver.id },
        },
      },
    );

    ver.status = RankListPolicyStatus.PUBLISHED;
    ver.publishedBy = actor.id;
    ver.publishedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_POLICY_PUBLISHED',
      module: 'rank_lists',
      resourceType: 'rank_list_policy_version',
      resourcePublicId: ver.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { versionNumber: ver.versionNumber, rankingScope: ver.rankingScope },
    });

    return this.getPolicyVersion(publicId);
  }
}
