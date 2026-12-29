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
import { ProgrammeStructure } from '../admissions-platform/models/programme-structure.model';
import { CollegeType } from '../colleges/models/college-type.model';
import { ManagementType } from '../colleges/models/management-type.model';
import { MinorityType } from '../colleges/models/minority-type.model';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { ReservationPolicySet } from './models/reservation-policy-set.model';
import { ReservationPolicyVersion } from './models/reservation-policy-version.model';
import { ReservationPolicyApplicability } from './models/reservation-policy-applicability.model';
import { ReservationPolicyPool } from './models/reservation-policy-pool.model';
import { ReservationPoolAllocation } from './models/reservation-pool-allocation.model';
import { ReservationConversionRule } from './models/reservation-conversion-rule.model';
import { AdditionalSeatRule } from './models/additional-seat-rule.model';
import {
  PolicyScopeLevel,
  PoolCalculationBase,
  PoolSeatScope,
  ReservationCategoryType,
  ReservationPolicyStatus,
  SeatRoundingMethod,
  SeatType,
} from './models/reservation-seat-matrix.enums';
import {
  AddPolicyApplicabilityDto,
  CreateAdditionalSeatRuleDto,
  CreateConversionRuleDto,
  CreatePolicyPoolDto,
  CreatePolicySetDto,
  CreatePolicyVersionDto,
  CreatePoolAllocationDto,
  CreateReservationCategoryDto,
  PolicyActionRemarksDto,
  SimulatePolicyVersionDto,
  UpdatePolicyVersionDto,
} from './dto/reservation-seat-matrix.dto';
import {
  CalcPolicyInput,
  SeatMatrixCalculationService,
} from './seat-matrix-calculation.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

export interface PolicyResolutionResult {
  policyVersion: ReservationPolicyVersion | null;
  conflict: boolean;
  conflictMessage: string | null;
  matchedScore: number;
  trace: string[];
}

@Injectable()
export class ReservationPolicyService {
  constructor(
    @InjectModel(ReservationCategory)
    private readonly categoryModel: typeof ReservationCategory,
    @InjectModel(ReservationPolicySet)
    private readonly policySetModel: typeof ReservationPolicySet,
    @InjectModel(ReservationPolicyVersion)
    private readonly policyVersionModel: typeof ReservationPolicyVersion,
    @InjectModel(ReservationPolicyApplicability)
    private readonly applicabilityModel: typeof ReservationPolicyApplicability,
    @InjectModel(ReservationPolicyPool)
    private readonly poolModel: typeof ReservationPolicyPool,
    @InjectModel(ReservationPoolAllocation)
    private readonly allocationModel: typeof ReservationPoolAllocation,
    @InjectModel(ReservationConversionRule)
    private readonly conversionModel: typeof ReservationConversionRule,
    @InjectModel(AdditionalSeatRule)
    private readonly additionalRuleModel: typeof AdditionalSeatRule,
    @InjectModel(AdmissionType)
    private readonly admissionTypeModel: typeof AdmissionType,
    @InjectModel(AdmissionCycle)
    private readonly admissionCycleModel: typeof AdmissionCycle,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(CollegeType)
    private readonly collegeTypeModel: typeof CollegeType,
    @InjectModel(ManagementType)
    private readonly managementTypeModel: typeof ManagementType,
    @InjectModel(MinorityType)
    private readonly minorityTypeModel: typeof MinorityType,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(ProgrammeStructure)
    private readonly structureModel: typeof ProgrammeStructure,
    private readonly calcService: SeatMatrixCalculationService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // =========================================================================
  // CATEGORIES & SUBCATEGORIES
  // =========================================================================

  async listCategories() {
    return this.categoryModel.findAll({
      include: [{ model: ReservationCategory, as: 'subcategories' }],
      order: [['displayOrder', 'ASC'], ['name', 'ASC']],
    });
  }

  async createCategory(dto: CreateReservationCategoryDto, actor: AuthenticatedUser) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.categoryModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Reservation category '${code}' already exists.`);

    let parentId: number | null = null;
    if (dto.parentPublicId) {
      const parent = await this.categoryModel.findOne({ where: { publicId: dto.parentPublicId } });
      if (!parent) throw new NotFoundException('Parent reservation category not found.');
      parentId = parent.id;
    }

    const created = await this.categoryModel.create({
      code,
      name: dto.name.trim(),
      rankListName: dto.rankListName?.trim() || dto.name.trim(),
      parentId,
      categoryType: dto.categoryType ?? ReservationCategoryType.SOCIAL,
      seatTypeDefault: dto.seatTypeDefault ?? SeatType.REGULAR,
      displayOrder: dto.displayOrder ?? 100,
      description: dto.description?.trim() ?? null,
      isActive: true,
    } as unknown as ReservationCategory);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_CATEGORY_CREATED',
      module: 'reservation',
      resourceType: 'reservation_category',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, name: created.name },
    });

    return created;
  }

  // =========================================================================
  // POLICY SETS & VERSIONS
  // =========================================================================

  async listPolicySets(admissionTypeId?: number) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;

    return this.policySetModel.findAll({
      where,
      include: [
        { model: AdmissionType, attributes: ['publicId', 'code', 'name'] },
        {
          model: ReservationPolicyVersion,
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
          model: ReservationPolicyVersion,
          include: [
            { model: AcademicYear, attributes: ['publicId', 'code', 'name'] },
            { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
          ],
        },
      ],
    });
    if (!set) throw new NotFoundException('Reservation policy set not found.');
    return set;
  }

  async createPolicySet(
    dto: CreatePolicySetDto,
    actor: AuthenticatedUser,
    activeAdmissionTypeId?: number,
  ) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.policySetModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Policy set '${code}' already exists.`);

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
      scopeLevel: dto.scopeLevel ?? PolicyScopeLevel.INSTITUTION_CLASSIFICATION,
      isActive: true,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as ReservationPolicySet);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_POLICY_SET_CREATED',
      module: 'reservation',
      resourceType: 'reservation_policy_set',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: created.code, admissionTypeId },
    });

    return created;
  }

  async createPolicyVersion(
    policySetPublicId: string,
    dto: CreatePolicyVersionDto,
    actor: AuthenticatedUser,
  ) {
    const set = await this.policySetModel.findOne({ where: { publicId: policySetPublicId } });
    if (!set) throw new NotFoundException('Reservation policy set not found.');

    const year = await this.academicYearModel.findOne({
      where: { publicId: dto.academicYearPublicId },
    });
    if (!year) throw new BadRequestException('Academic year not found.');

    let cycleId: number | null = null;
    if (dto.admissionCyclePublicId) {
      const cycle = await this.admissionCycleModel.findOne({
        where: { publicId: dto.admissionCyclePublicId },
      });
      if (!cycle || cycle.admissionTypeId !== set.admissionTypeId) {
        throw new BadRequestException('Admission cycle is invalid or belongs to another stream.');
      }
      cycleId = cycle.id;
    }

    const latest = await this.policyVersionModel.findOne({
      where: { reservationPolicySetId: set.id },
      order: [['versionNumber', 'DESC']],
    });
    const nextVersion = latest ? latest.versionNumber + 1 : 1;

    const created = await this.policyVersionModel.create({
      reservationPolicySetId: set.id,
      versionNumber: nextVersion,
      admissionTypeId: set.admissionTypeId,
      admissionCycleId: cycleId,
      academicYearId: year.id,
      roundingMethod: dto.roundingMethod ?? SeatRoundingMethod.UNCONFIGURED,
      roundingConfig: dto.roundingConfig ?? null,
      effectiveFrom: dto.effectiveFrom ?? null,
      effectiveTo: dto.effectiveTo ?? null,
      status: ReservationPolicyStatus.DRAFT,
      sourceReference: dto.sourceReference?.trim() ?? null,
      sourceDocumentRef: dto.sourceDocumentRef?.trim() ?? null,
      policyNotes: dto.policyNotes?.trim() ?? null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as unknown as ReservationPolicyVersion);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_POLICY_VERSION_CREATED',
      module: 'reservation',
      resourceType: 'reservation_policy_version',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { policySetCode: set.code, versionNumber: created.versionNumber },
    });

    return this.getPolicyVersion(created.publicId);
  }

  async getPolicyVersion(publicId: string): Promise<ReservationPolicyVersion> {
    const ver = await this.policyVersionModel.findOne({
      where: { publicId },
      include: [
        { model: ReservationPolicySet },
        { model: AdmissionType, attributes: ['publicId', 'code', 'name'] },
        { model: AcademicYear, attributes: ['publicId', 'code', 'name'] },
        { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
        {
          model: ReservationPolicyApplicability,
          include: [CollegeType, ManagementType, MinorityType, Course, ProgrammeStructure],
        },
        {
          model: ReservationPolicyPool,
          include: [
            {
              model: ReservationPoolAllocation,
              include: [
                { model: ReservationCategory, as: 'category' },
                { model: ReservationCategory, as: 'subcategory' },
              ],
            },
          ],
        },
        {
          model: ReservationConversionRule,
          include: [
            { model: ReservationCategory, as: 'sourceCategory' },
            { model: ReservationCategory, as: 'targetCategory' },
          ],
        },
        {
          model: AdditionalSeatRule,
          include: [ReservationCategory],
        },
      ],
    });
    if (!ver) throw new NotFoundException('Reservation policy version not found.');
    return ver;
  }

  private assertMutableVersion(ver: ReservationPolicyVersion) {
    if (ver.status !== ReservationPolicyStatus.DRAFT) {
      throw new BadRequestException(
        `Policy version is '${ver.status}' and immutable. Create a new version to make changes.`,
      );
    }
  }

  async updatePolicyVersion(
    publicId: string,
    dto: UpdatePolicyVersionDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    this.assertMutableVersion(ver);

    if (dto.roundingMethod !== undefined) ver.roundingMethod = dto.roundingMethod;
    if (dto.roundingConfig !== undefined) ver.roundingConfig = dto.roundingConfig;
    if (dto.effectiveFrom !== undefined) ver.effectiveFrom = dto.effectiveFrom;
    if (dto.effectiveTo !== undefined) ver.effectiveTo = dto.effectiveTo;
    if (dto.sourceReference !== undefined) ver.sourceReference = dto.sourceReference.trim() || null;
    if (dto.sourceDocumentRef !== undefined) ver.sourceDocumentRef = dto.sourceDocumentRef.trim() || null;
    if (dto.policyNotes !== undefined) ver.policyNotes = dto.policyNotes.trim() || null;
    ver.updatedBy = actor.id;
    await ver.save();

    return this.getPolicyVersion(publicId);
  }

  // =========================================================================
  // APPLICABILITY, POOLS, ALLOCATIONS, ADDITIONAL SEATS, CONVERSION RULES
  // =========================================================================

  async addApplicability(
    versionPublicId: string,
    dto: AddPolicyApplicabilityDto,
  ) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutableVersion(ver);

    const [ct, mt, minT, course, offering, structure] = await Promise.all([
      dto.collegeTypePublicId
        ? this.collegeTypeModel.findOne({ where: { publicId: dto.collegeTypePublicId } })
        : null,
      dto.managementTypePublicId
        ? this.managementTypeModel.findOne({ where: { publicId: dto.managementTypePublicId } })
        : null,
      dto.minorityTypePublicId
        ? this.minorityTypeModel.findOne({ where: { publicId: dto.minorityTypePublicId } })
        : null,
      dto.coursePublicId
        ? this.courseModel.findOne({ where: { publicId: dto.coursePublicId } })
        : null,
      dto.offeringPublicId
        ? this.offeringModel.findOne({ where: { publicId: dto.offeringPublicId } })
        : null,
      dto.programmeStructurePublicId
        ? this.structureModel.findOne({ where: { publicId: dto.programmeStructurePublicId } })
        : null,
    ]);

    return this.applicabilityModel.create({
      reservationPolicyVersionId: ver.id,
      collegeTypeId: ct?.id ?? null,
      managementTypeId: mt?.id ?? null,
      minorityStatus: dto.minorityStatus ?? null,
      minorityTypeId: minT?.id ?? null,
      institutionCategory: dto.institutionCategory?.trim() ?? null,
      district: dto.district?.trim() ?? null,
      courseId: course?.id ?? null,
      collegeCourseOfferingId: offering?.id ?? null,
      programmeStructureId: structure?.id ?? null,
      priorityRank: dto.priorityRank ?? 100,
      isActive: true,
    } as unknown as ReservationPolicyApplicability);
  }

  async addPool(versionPublicId: string, dto: CreatePolicyPoolDto) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutableVersion(ver);

    return this.poolModel.create({
      reservationPolicyVersionId: ver.id,
      poolCode: dto.poolCode.trim().toUpperCase(),
      poolName: dto.poolName.trim(),
      poolType: dto.poolType,
      seatScope: dto.seatScope ?? PoolSeatScope.WITHIN_SANCTIONED,
      baseCalculationScope: dto.baseCalculationScope ?? PoolCalculationBase.SANCTIONED_INTAKE,
      basePercentage: dto.basePercentage !== undefined ? dto.basePercentage.toFixed(4) : null,
      fixedSeatCount: dto.fixedSeatCount ?? null,
      sequence: dto.sequence ?? (ver.pools?.length ?? 0) + 1,
      isAdditional: dto.isAdditional ?? false,
      isActive: true,
    } as unknown as ReservationPolicyPool);
  }

  async addPoolAllocation(poolPublicId: string, dto: CreatePoolAllocationDto) {
    const pool = await this.poolModel.findOne({
      where: { publicId: poolPublicId },
      include: [ReservationPolicyVersion],
    });
    if (!pool) throw new NotFoundException('Policy pool not found.');
    this.assertMutableVersion(pool.policyVersion);

    const cat = await this.categoryModel.findOne({ where: { publicId: dto.categoryPublicId } });
    if (!cat) throw new BadRequestException('Reservation category not found.');

    let subId: number | null = null;
    if (dto.subcategoryPublicId) {
      const sub = await this.categoryModel.findOne({ where: { publicId: dto.subcategoryPublicId } });
      if (!sub) throw new BadRequestException('Reservation subcategory not found.');
      subId = sub.id;
    }

    return this.allocationModel.create({
      reservationPolicyPoolId: pool.id,
      reservationCategoryId: cat.id,
      reservationSubcategoryId: subId,
      allocationMethod: dto.allocationMethod,
      allocationValue: dto.allocationValue !== undefined ? dto.allocationValue.toFixed(4) : null,
      percentageBase: dto.percentageBase ?? 'SANCTIONED_INTAKE',
      priorityOrder: dto.priorityOrder ?? 1,
      isActive: true,
    } as unknown as ReservationPoolAllocation);
  }

  async addConversionRule(versionPublicId: string, dto: CreateConversionRuleDto) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutableVersion(ver);

    const [src, tgt] = await Promise.all([
      this.categoryModel.findOne({ where: { publicId: dto.sourceCategoryPublicId } }),
      this.categoryModel.findOne({ where: { publicId: dto.targetCategoryPublicId } }),
    ]);
    if (!src || !tgt) throw new BadRequestException('Source or target reservation category not found.');
    if (src.id === tgt.id) throw new BadRequestException('Source and target categories cannot be the same.');

    return this.conversionModel.create({
      reservationPolicyVersionId: ver.id,
      sourceCategoryId: src.id,
      targetCategoryId: tgt.id,
      conversionSequence: dto.conversionSequence ?? (ver.conversionRules?.length ?? 0) + 1,
      conversionCondition: dto.conversionCondition?.trim() ?? null,
      requiresSpecialAllotment: dto.requiresSpecialAllotment ?? false,
      requiresPublicNotification: dto.requiresPublicNotification ?? false,
      effectiveStage: dto.effectiveStage?.trim() || 'ALLOTMENT_VACANCY',
      sourceReference: dto.sourceReference?.trim() ?? null,
      isActive: true,
    } as unknown as ReservationConversionRule);
  }

  async addAdditionalSeatRule(versionPublicId: string, dto: CreateAdditionalSeatRuleDto) {
    const ver = await this.getPolicyVersion(versionPublicId);
    this.assertMutableVersion(ver);

    const cat = await this.categoryModel.findOne({ where: { publicId: dto.categoryPublicId } });
    if (!cat) throw new BadRequestException('Reservation category not found.');

    return this.additionalRuleModel.create({
      reservationPolicyVersionId: ver.id,
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      reservationCategoryId: cat.id,
      seatBasis: dto.seatBasis,
      seatValue: dto.seatValue.toFixed(4),
      calculationBase: dto.calculationBase || (dto.seatBasis === 'PERCENTAGE' ? 'SANCTIONED_INTAKE' : 'FIXED'),
      unitScope: dto.unitScope ?? 'PER_PROGRAMME',
      isReassignable: dto.isReassignable ?? false,
      requiresUniversityApproval: dto.requiresUniversityApproval ?? false,
      priorityOrder: dto.priorityOrder ?? (ver.additionalSeatRules?.length ?? 0) + 1,
      sourceReference: dto.sourceReference?.trim() ?? null,
      notes: dto.notes?.trim() ?? null,
      isActive: true,
    } as unknown as AdditionalSeatRule);
  }

  // =========================================================================
  // VALIDATION, SIMULATION & LIFECYCLE (SUBMIT -> APPROVE -> PUBLISH)
  // =========================================================================

  toCalcPolicyInput(ver: ReservationPolicyVersion): CalcPolicyInput {
    return {
      policyVersionId: ver.id,
      policyCode: ver.policySet?.code ?? `POL-${ver.id}`,
      versionNumber: ver.versionNumber,
      roundingMethod: ver.roundingMethod,
      roundingConfig: ver.roundingConfig,
      pools: (ver.pools ?? [])
        .filter((p) => p.isActive && !p.isAdditional)
        .map((p) => ({
          poolCode: p.poolCode,
          poolName: p.poolName,
          basePercentage: p.basePercentage !== null ? Number(p.basePercentage) : null,
          fixedSeatCount: p.fixedSeatCount,
          sequence: p.sequence,
          allocations: (p.allocations ?? [])
            .filter((a) => a.isActive)
            .map((a) => ({
              categoryId: a.reservationCategoryId,
              categoryCode: a.category?.code ?? String(a.reservationCategoryId),
              categoryName: a.category?.name ?? 'Category',
              subcategoryId: a.reservationSubcategoryId,
              subcategoryCode: a.subcategory?.code ?? null,
              subcategoryName: a.subcategory?.name ?? null,
              allocationMethod: a.allocationMethod,
              allocationValue: a.allocationValue !== null ? Number(a.allocationValue) : null,
              percentageBase: a.percentageBase,
              priorityOrder: a.priorityOrder,
            })),
        })),
      additionalSeatRules: (ver.additionalSeatRules ?? [])
        .filter((r) => r.isActive)
        .map((r) => ({
          code: r.code,
          name: r.name,
          categoryId: r.reservationCategoryId,
          categoryCode: r.category?.code ?? String(r.reservationCategoryId),
          categoryName: r.category?.name ?? 'Category',
          seatBasis: r.seatBasis,
          seatValue: Number(r.seatValue),
          unitScope: r.unitScope,
          priorityOrder: r.priorityOrder,
          sourceReference: r.sourceReference,
        })),
    };
  }

  async validatePolicyVersion(publicId: string) {
    const ver = await this.getPolicyVersion(publicId);
    const errors: string[] = [];
    const warnings: string[] = [];

    const activePools = (ver.pools ?? []).filter((p) => p.isActive && !p.isAdditional);
    if (activePools.length === 0) {
      errors.push('Policy must define at least one active regular seat pool.');
    }

    for (const pool of activePools) {
      const allocs = (pool.allocations ?? []).filter((a) => a.isActive);
      if (allocs.length === 0) {
        errors.push(`Pool '${pool.poolCode}' has no active category allocations.`);
      }
    }

    if (ver.roundingMethod === SeatRoundingMethod.UNCONFIGURED) {
      errors.push(
        'Fractional-seat rounding method is UNCONFIGURED. Configure an approved rounding/remainder policy before publication.',
      );
    }

    const convErrors = this.calcService.validateConversionGraph(
      (ver.conversionRules ?? [])
        .filter((c) => c.isActive)
        .map((c) => ({
          sourceCategoryCode: c.sourceCategory?.code ?? String(c.sourceCategoryId),
          targetCategoryCode: c.targetCategory?.code ?? String(c.targetCategoryId),
          conversionSequence: c.conversionSequence,
          requiresSpecialAllotment: c.requiresSpecialAllotment,
          requiresPublicNotification: c.requiresPublicNotification,
          condition: c.conversionCondition,
        })),
    );
    errors.push(...convErrors);

    if ((ver.applicabilities ?? []).filter((a) => a.isActive).length === 0) {
      warnings.push('No institution applicability criteria configured; policy will act as a stream-wide default.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      status: ver.status,
      roundingMethod: ver.roundingMethod,
    };
  }

  async simulatePolicyVersion(publicId: string, dto: SimulatePolicyVersionDto) {
    const ver = await this.getPolicyVersion(publicId);
    const input = this.toCalcPolicyInput(ver);
    return this.calcService.calculate(dto.sanctionedIntake, input);
  }

  async submitPolicyVersion(
    publicId: string,
    _dto: PolicyActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    this.assertMutableVersion(ver);

    const validation = await this.validatePolicyVersion(publicId);
    if (!validation.isValid) {
      throw new BadRequestException({
        message: 'Policy version failed validation and cannot be submitted.',
        errors: validation.errors,
      });
    }

    ver.status = ReservationPolicyStatus.SUBMITTED;
    ver.submittedBy = actor.id;
    ver.submittedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_POLICY_SUBMITTED',
      module: 'reservation',
      resourceType: 'reservation_policy_version',
      resourcePublicId: ver.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { versionNumber: ver.versionNumber },
    });

    return this.getPolicyVersion(publicId);
  }

  async approvePolicyVersion(
    publicId: string,
    _dto: PolicyActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    if (ver.status !== ReservationPolicyStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED policy versions can be approved.');
    }
    if (ver.submittedBy && ver.submittedBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException(
        'Separation of duties: submitter cannot approve their own policy version.',
      );
    }

    ver.status = ReservationPolicyStatus.APPROVED;
    ver.approvedBy = actor.id;
    ver.approvedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_POLICY_APPROVED',
      module: 'reservation',
      resourceType: 'reservation_policy_version',
      resourcePublicId: ver.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { versionNumber: ver.versionNumber },
    });

    return this.getPolicyVersion(publicId);
  }

  async publishPolicyVersion(
    publicId: string,
    _dto: PolicyActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const ver = await this.getPolicyVersion(publicId);
    if (ver.status !== ReservationPolicyStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED policy versions can be published.');
    }

    // Supersede any previously published version in the same policy set
    await this.policyVersionModel.update(
      { status: ReservationPolicyStatus.SUPERSEDED },
      {
        where: {
          reservationPolicySetId: ver.reservationPolicySetId,
          status: ReservationPolicyStatus.PUBLISHED,
          id: { [Op.ne]: ver.id },
        },
      },
    );

    ver.status = ReservationPolicyStatus.PUBLISHED;
    ver.publishedBy = actor.id;
    ver.publishedAt = new Date();
    ver.updatedBy = actor.id;
    await ver.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RESERVATION_POLICY_PUBLISHED',
      module: 'reservation',
      resourceType: 'reservation_policy_version',
      resourcePublicId: ver.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { versionNumber: ver.versionNumber },
    });

    return this.getPolicyVersion(publicId);
  }

  // =========================================================================
  // POLICY RESOLUTION ENGINE (SPECIFICITY PRECEDENCE + CONFLICT DETECTION)
  // =========================================================================

  async resolvePolicyForOffering(params: {
    admissionTypeId: number;
    admissionCycleId: number;
    academicYearId: number;
    offeringId: number;
    courseId: number;
    programmeStructureId: number | null;
    collegeTypeId: number;
    managementTypeId: number | null;
    minorityStatus: boolean;
    minorityTypeId: number | null;
    district: string | null;
    allowDraftForPreview?: boolean;
  }): Promise<PolicyResolutionResult> {
    const allowedStatuses = params.allowDraftForPreview
      ? [ReservationPolicyStatus.PUBLISHED, ReservationPolicyStatus.APPROVED, ReservationPolicyStatus.DRAFT]
      : [ReservationPolicyStatus.PUBLISHED];

    const candidates = await this.policyVersionModel.findAll({
      where: {
        admissionTypeId: params.admissionTypeId,
        academicYearId: params.academicYearId,
        status: { [Op.in]: allowedStatuses },
        [Op.or]: [
          { admissionCycleId: params.admissionCycleId },
          { admissionCycleId: null },
        ],
      },
      include: [
        { model: ReservationPolicySet },
        { model: ReservationPolicyApplicability },
        {
          model: ReservationPolicyPool,
          include: [
            {
              model: ReservationPoolAllocation,
              include: [
                { model: ReservationCategory, as: 'category' },
                { model: ReservationCategory, as: 'subcategory' },
              ],
            },
          ],
        },
        { model: AdditionalSeatRule, include: [ReservationCategory] },
      ],
    });

    const matches: Array<{ ver: ReservationPolicyVersion; score: number; reason: string }> = [];

    for (const ver of candidates) {
      const apps = (ver.applicabilities ?? []).filter((a) => a.isActive);
      if (apps.length === 0) {
        // Stream/cycle default
        const score = ver.admissionCycleId ? 20 : 10;
        matches.push({ ver, score, reason: ver.admissionCycleId ? 'CYCLE_DEFAULT' : 'STREAM_DEFAULT' });
        continue;
      }

      for (const app of apps) {
        if (app.collegeCourseOfferingId && app.collegeCourseOfferingId !== params.offeringId) continue;
        if (app.courseId && app.courseId !== params.courseId) continue;
        if (app.programmeStructureId && app.programmeStructureId !== params.programmeStructureId) continue;
        if (app.collegeTypeId && app.collegeTypeId !== params.collegeTypeId) continue;
        if (app.managementTypeId && app.managementTypeId !== params.managementTypeId) continue;
        if (app.minorityStatus !== null && app.minorityStatus !== params.minorityStatus) continue;
        if (app.minorityTypeId && app.minorityTypeId !== params.minorityTypeId) continue;
        if (
          app.district &&
          (!params.district || app.district.trim().toLowerCase() !== params.district.trim().toLowerCase())
        ) {
          continue;
        }

        // Specificity score: offering exception > course > district + institution > institution > cycle > stream
        let score = 10;
        if (ver.admissionCycleId) score += 10;
        if (app.collegeTypeId) score += 100;
        if (app.managementTypeId) score += 50;
        if (app.minorityStatus !== null) score += 40;
        if (app.minorityTypeId) score += 30;
        if (app.district) score += 60;
        if (app.programmeStructureId) score += 40;
        if (app.courseId) score += 200;
        if (app.collegeCourseOfferingId) score += 1000;
        // Published beats draft when previewing
        if (ver.status === ReservationPolicyStatus.PUBLISHED) score += 5;

        matches.push({
          ver,
          score,
          reason: `Matched applicability #${app.id} (score=${score})`,
        });
      }
    }

    if (matches.length === 0) {
      return {
        policyVersion: null,
        conflict: false,
        conflictMessage: null,
        matchedScore: 0,
        trace: ['No applicable reservation policy version found for this offering and admission stream.'],
      };
    }

    matches.sort((a, b) => b.score - a.score);
    const topScore = matches[0].score;
    const tiedTop = matches.filter((m) => m.score === topScore);
    const uniqueTopVersions = new Map(tiedTop.map((m) => [m.ver.id, m.ver]));

    if (uniqueTopVersions.size > 1) {
      const codes = [...uniqueTopVersions.values()].map(
        (v) => `${v.policySet?.code ?? v.id} v${v.versionNumber}`,
      );
      return {
        policyVersion: null,
        conflict: true,
        conflictMessage: `Policy conflict: multiple equally specific policies matched (${codes.join(', ')}).`,
        matchedScore: topScore,
        trace: tiedTop.map((m) => `${m.ver.policySet?.code}: ${m.reason}`),
      };
    }

    return {
      policyVersion: matches[0].ver,
      conflict: false,
      conflictMessage: null,
      matchedScore: topScore,
      trace: [matches[0].reason],
    };
  }
}
