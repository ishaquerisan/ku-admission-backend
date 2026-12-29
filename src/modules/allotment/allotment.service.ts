import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { Application } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { ApplicationClaim } from '../applications/models/application-claim.model';
import { ApplicationOptionPreference } from '../applications/models/application-option-preference.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { SeatMatrixDetail } from '../reservation-seat-matrix/models/seat-matrix-detail.model';
import { ReservationConversionRule } from '../reservation-seat-matrix/models/reservation-conversion-rule.model';
import { SeatMatrixStatus } from '../reservation-seat-matrix/models/reservation-seat-matrix.enums';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListBatch } from '../rank-lists/models/rank-list-batch.model';
import { RankListEntry } from '../rank-lists/models/rank-list-entry.model';
import {
  RankListBatchStatus,
  RankListStatus,
  RankListType,
} from '../rank-lists/models/rank-lists.enums';
import { PreferenceListVersion } from './models/preference-list-version.model';
import { StudentPreferenceEntry } from './models/student-preference-entry.model';
import { AllotmentPolicyVersion } from './models/allotment-policy-version.model';
import { AllotmentRound } from './models/allotment-round.model';
import { AllotmentRun } from './models/allotment-run.model';
import { AllotmentRunPhase } from './models/allotment-run-phase.model';
import { AllotmentResult } from './models/allotment-result.model';
import { StudentAllotment } from './models/student-allotment.model';
import { SeatPoolMovement } from './models/seat-pool-movement.model';
import { AllotmentPublication } from './models/allotment-publication.model';
import {
  AllotmentPolicyStatus,
  AllotmentResultStatus,
  AllotmentRoundStatus,
  AllotmentRoundType,
  AllotmentRunMode,
  AllotmentRunStatus,
  PreferenceListStatus,
  StudentAllotmentStatus,
} from './models/allotment.enums';
import {
  AllotmentActionRemarksDto,
  CreateAllotmentPolicyDto,
  CreateAllotmentRoundDto,
  ExecuteAllotmentRunDto,
} from './dto/allotment.dto';
import {
  IgcvrAllotmentEngineService,
  IgcvrCandidateInput,
  IgcvrConversionRuleInput,
  IgcvrPolicyInput,
  IgcvrSeatPoolInput,
} from './igcvr-allotment-engine.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class AllotmentService {
  constructor(
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(Application)
    private readonly appModel: typeof Application,
    @InjectModel(SeatMatrix)
    private readonly seatMatrixModel: typeof SeatMatrix,
    @InjectModel(ReservationConversionRule)
    private readonly conversionRuleModel: typeof ReservationConversionRule,
    @InjectModel(RankList)
    private readonly rankListModel: typeof RankList,
    @InjectModel(RankListBatch)
    private readonly rankListBatchModel: typeof RankListBatch,
    @InjectModel(PreferenceListVersion)
    private readonly prefVersionModel: typeof PreferenceListVersion,
    @InjectModel(AllotmentPolicyVersion)
    private readonly policyModel: typeof AllotmentPolicyVersion,
    @InjectModel(AllotmentRound)
    private readonly roundModel: typeof AllotmentRound,
    @InjectModel(AllotmentRun)
    private readonly runModel: typeof AllotmentRun,
    @InjectModel(AllotmentRunPhase)
    private readonly phaseModel: typeof AllotmentRunPhase,
    @InjectModel(AllotmentResult)
    private readonly resultModel: typeof AllotmentResult,
    @InjectModel(StudentAllotment)
    private readonly studentAllotmentModel: typeof StudentAllotment,
    @InjectModel(SeatPoolMovement)
    private readonly movementModel: typeof SeatPoolMovement,
    @InjectModel(AllotmentPublication)
    private readonly publicationModel: typeof AllotmentPublication,
    private readonly igcvrEngine: IgcvrAllotmentEngineService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async resolveCycle(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.cycleModel.findOne({
      where: { publicId: cyclePublicId },
      include: [AdmissionType, AcademicYear],
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');
    if (expectedAdmissionTypeId && cycle.admissionTypeId !== expectedAdmissionTypeId) {
      throw new ForbiddenException('Admission cycle does not belong to your active stream.');
    }
    return cycle;
  }

  // =========================================================================
  // ALLOTMENT POLICY CONFIG & ROUNDS
  // =========================================================================

  async listPolicies(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    return this.policyModel.findAll({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });
  }

  async createPolicyVersion(
    cyclePublicId: string,
    dto: CreateAllotmentPolicyDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const latest = await this.policyModel.findOne({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });

    return this.policyModel.create({
      admissionCycleId: cycle.id,
      admissionTypeId: cycle.admissionTypeId,
      versionNumber: latest ? latest.versionNumber + 1 : 1,
      policyName: dto.policyName.trim(),
      includeReservedInGeneral: dto.includeReservedInGeneral ?? true,
      allowCategoryUpgrades: dto.allowCategoryUpgrades ?? true,
      allowOpenUpgrades: dto.allowOpenUpgrades ?? true,
      freezeFirstPreference: dto.freezeFirstPreference ?? true,
      requireLockedPreferences: dto.requireLockedPreferences ?? false,
      enableConversionInRound: dto.enableConversionInRound ?? false,
      categoryProcessingOrder: dto.categoryProcessingOrder ?? null,
      maxReconciliationIterations: dto.maxReconciliationIterations ?? 50,
      status: AllotmentPolicyStatus.PUBLISHED,
      createdBy: actor.id,
    } as unknown as AllotmentPolicyVersion);
  }

  async listRounds(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    return this.roundModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [{ model: AllotmentRun }],
      order: [['roundNumber', 'ASC']],
    });
  }

  async createRound(
    cyclePublicId: string,
    dto: CreateAllotmentRoundDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    return this.roundModel.create({
      admissionCycleId: cycle.id,
      admissionTypeId: cycle.admissionTypeId,
      roundNumber: dto.roundNumber,
      roundCode: dto.roundCode.trim().toUpperCase(),
      roundName: dto.roundName.trim(),
      roundType: dto.roundType ?? AllotmentRoundType.FIRST,
      allowPreferenceEdit: dto.allowPreferenceEdit ?? true,
      allowUpgrades: dto.allowUpgrades ?? true,
      enableVacancyConversion: dto.enableVacancyConversion ?? false,
      status: AllotmentRoundStatus.OPEN,
      createdBy: actor.id,
    } as unknown as AllotmentRound);
  }

  async setRoundStatus(roundPublicId: string, status: AllotmentRoundStatus) {
    const round = await this.roundModel.findOne({ where: { publicId: roundPublicId } });
    if (!round) throw new NotFoundException('Allotment round not found.');
    round.status = status;
    await round.save();
    return round;
  }

  /**
   * Vacancy Seat Matrix for Allotment.
   * For First Allotment (before College Admission / permanent joining is configured),
   * defaults 100% to the current PUBLISHED Level 6 Seat Matrices for the cycle.
   */
  async getVacancySeatMatrix(
    cyclePublicId: string,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const matrices = await this.seatMatrixModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: SeatMatrixStatus.PUBLISHED,
        isCurrent: true,
      },
      include: [
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
      ],
    });

    const items = matrices
      .map((m) => {
        const cc = m.offering?.collegeCourse;
        const college = cc?.college;
        const course = cc?.course;
        const pools = (m.details ?? [])
          .filter((d) => d.allocatedSeatCount > 0)
          .sort((a, b) => a.id - b.id)
          .map((d) => ({
            poolCode: d.poolCode,
            poolName: d.poolName,
            categoryCode: (d.subcategory?.code ?? d.category?.code ?? 'OPEN').toUpperCase(),
            seatType: d.seatType,
            totalSeats: d.allocatedSeatCount,
            vacantSeats: d.allocatedSeatCount,
          }));

        return {
          seatMatrixPublicId: m.publicId,
          collegeCode: college?.collegeCode ?? '—',
          collegeName: college?.name ?? 'Unknown College',
          courseCode: course?.programmeCode ?? '—',
          courseName: course?.programmeName ?? 'Unknown Course',
          sanctionedIntake: m.sanctionedIntake,
          regularTotal: m.regularSeatTotal,
          additionalTotal: m.additionalSeatTotal,
          grandTotal: m.grandTotal,
          vacantTotal: m.grandTotal,
          pools,
        };
      })
      .sort(
        (a, b) =>
          a.collegeName.localeCompare(b.collegeName) ||
          a.courseName.localeCompare(b.courseName),
      );

    return {
      source: 'CURRENT_PUBLISHED_SEAT_MATRIX',
      mode: 'FIRST_ALLOTMENT_DEFAULT',
      note: 'First Allotment mode: Vacancy Seat Matrix is initialized directly from the current published Seat Matrix (all published seats available as vacant).',
      totalOfferings: items.length,
      totalSeats: items.reduce((sum, i) => sum + i.grandTotal, 0),
      totalRegularSeats: items.reduce((sum, i) => sum + i.regularTotal, 0),
      totalAdditionalSeats: items.reduce((sum, i) => sum + i.additionalTotal, 0),
      items,
    };
  }

  // =========================================================================
  // PRE-RUN VALIDATION & IGCVR EXECUTION (TRIAL & OFFICIAL)
  // =========================================================================

  async validateRoundInputs(roundPublicId: string) {
    const round = await this.roundModel.findOne({
      where: { publicId: roundPublicId },
      include: [AdmissionCycle],
    });
    if (!round) throw new NotFoundException('Allotment round not found.');

    const [publishedMatrices, publishedRankLists, approvedRankLists] = await Promise.all([
      this.seatMatrixModel.count({
        where: {
          admissionCycleId: round.admissionCycleId,
          status: SeatMatrixStatus.PUBLISHED,
          isCurrent: true,
        },
      }),
      this.rankListModel.count({
        where: {
          admissionCycleId: round.admissionCycleId,
          status: RankListStatus.PUBLISHED,
          isCurrent: true,
        },
      }),
      this.rankListModel.count({
        where: {
          admissionCycleId: round.admissionCycleId,
          status: RankListStatus.APPROVED,
          isCurrent: true,
        },
      }),
    ]);

    const errors: string[] = [];
    if (publishedMatrices === 0) {
      errors.push('No PUBLISHED Level 6 seat matrices found for this admission cycle.');
    }
    if (publishedRankLists === 0) {
      if (approvedRankLists > 0) {
        errors.push(
          `${approvedRankLists} rank list(s) are APPROVED but not yet PUBLISHED. Go to Rank Lists -> Generation Batches and click Publish (or run Simulation/Trial using approved lists).`,
        );
      } else {
        errors.push('No PUBLISHED Level 7 rank lists found for this admission cycle.');
      }
    }

    return {
      isReady: errors.length === 0,
      publishedMatrices,
      publishedRankLists,
      approvedRankLists,
      errors,
    };
  }

  async executeRun(
    roundPublicId: string,
    mode: AllotmentRunMode,
    dto: ExecuteAllotmentRunDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const round = await this.roundModel.findOne({
      where: { publicId: roundPublicId },
      include: [{ model: AdmissionCycle, include: [AdmissionType, AcademicYear] }],
    });
    if (!round) throw new NotFoundException('Allotment round not found.');
    if (expectedAdmissionTypeId && round.admissionTypeId !== expectedAdmissionTypeId) {
      throw new ForbiddenException('Allotment round does not belong to your active stream.');
    }

    // Load published Level 6 Seat Matrices
    const matrices = await this.seatMatrixModel.findAll({
      where: {
        admissionCycleId: round.admissionCycleId,
        status: SeatMatrixStatus.PUBLISHED,
        isCurrent: true,
      },
      include: [
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
        {
          model: SeatMatrixDetail,
          include: [
            { model: ReservationCategory, as: 'category' },
            { model: ReservationCategory, as: 'subcategory' },
          ],
        },
      ],
    });

    if (matrices.length === 0) {
      throw new BadRequestException(
        'Cannot execute allotment: no PUBLISHED Level 6 seat matrices exist for this cycle.',
      );
    }

    // Load Level 7 Rank Lists + Entries
    // If a specific Rank List Generation Batch is selected, use that batch;
    // otherwise use current PUBLISHED rank lists (with APPROVED fallback for TRIAL).
    let selectedRankListBatch: RankListBatch | null = null;
    let rankLists: RankList[] = [];

    if (dto.rankListBatchPublicId) {
      selectedRankListBatch = await this.rankListBatchModel.findOne({
        where: {
          publicId: dto.rankListBatchPublicId,
          admissionCycleId: round.admissionCycleId,
        },
      });
      if (!selectedRankListBatch) {
        throw new NotFoundException(
          'Selected rank list generation batch was not found for this admission cycle.',
        );
      }

      if (
        mode === AllotmentRunMode.OFFICIAL &&
        selectedRankListBatch.status !== RankListBatchStatus.PUBLISHED
      ) {
        throw new BadRequestException(
          `Rank list batch ${selectedRankListBatch.batchNumber} is ${selectedRankListBatch.status}. Only PUBLISHED rank list batches can be used for an Official Allotment run.`,
        );
      }

      if (
        mode === AllotmentRunMode.TRIAL &&
        selectedRankListBatch.status !== RankListBatchStatus.PUBLISHED &&
        selectedRankListBatch.status !== RankListBatchStatus.APPROVED
      ) {
        throw new BadRequestException(
          `Rank list batch ${selectedRankListBatch.batchNumber} is ${selectedRankListBatch.status}. Select a PUBLISHED (or APPROVED for Trial) rank list batch.`,
        );
      }

      rankLists = await this.rankListModel.findAll({
        where: {
          admissionCycleId: round.admissionCycleId,
          batchId: selectedRankListBatch.id,
        },
        include: [
          { model: ReservationCategory },
          { model: RankListEntry },
        ],
      });
    } else {
      rankLists = await this.rankListModel.findAll({
        where: {
          admissionCycleId: round.admissionCycleId,
          status: RankListStatus.PUBLISHED,
          isCurrent: true,
        },
        include: [
          { model: ReservationCategory },
          { model: RankListEntry },
        ],
      });

      if (rankLists.length === 0 && mode === AllotmentRunMode.TRIAL) {
        rankLists = await this.rankListModel.findAll({
          where: {
            admissionCycleId: round.admissionCycleId,
            status: RankListStatus.APPROVED,
            isCurrent: true,
          },
          include: [
            { model: ReservationCategory },
            { model: RankListEntry },
          ],
        });
      }
    }

    if (rankLists.length === 0) {
      const approvedCount = await this.rankListModel.count({
        where: {
          admissionCycleId: round.admissionCycleId,
          status: RankListStatus.APPROVED,
          isCurrent: true,
        },
      });
      if (approvedCount > 0) {
        throw new BadRequestException(
          `Cannot execute official allotment: ${approvedCount} rank list(s) are currently APPROVED but not PUBLISHED yet. Go to UG Rank Lists → Generation Batches and click Publish first.`,
        );
      }
      throw new BadRequestException(
        'Cannot execute allotment: no PUBLISHED Level 7 rank lists exist for this cycle.',
      );
    }

    // Load or default Allotment Policy Version
    let policyVersion: AllotmentPolicyVersion | null = null;
    if (dto.policyVersionPublicId) {
      policyVersion = await this.policyModel.findOne({
        where: { publicId: dto.policyVersionPublicId },
      });
    } else {
      policyVersion = await this.policyModel.findOne({
        where: { admissionCycleId: round.admissionCycleId },
        order: [['versionNumber', 'DESC']],
      });
    }

    // Build IGCVR Seat Pools from published Level 6 Matrices
    const poolsInput: IgcvrSeatPoolInput[] = [];
    const offeringMeta = new Map<
      number,
      { courseId: number; collegeCourseId: number; collegeName: string; courseName: string }
    >();
    const offeringByCollegeCourseId = new Map<number, number>();
    const policyVersionIds = new Set<number>();

    for (const m of matrices) {
      if (m.policyVersionId) policyVersionIds.add(m.policyVersionId);
      const cc = m.offering?.collegeCourse;
      if (!cc) continue;
      offeringMeta.set(m.courseOfferingId, {
        courseId: cc.courseId,
        collegeCourseId: cc.id,
        collegeName: cc.college?.name ?? 'College',
        courseName: cc.course?.programmeName ?? 'Course',
      });
      offeringByCollegeCourseId.set(cc.id, m.courseOfferingId);

      for (const d of m.details ?? []) {
        if (d.allocatedSeatCount <= 0) continue;
        const catCode = (d.subcategory?.code ?? d.category?.code ?? 'OPEN').toUpperCase();
        const poolKey = `${m.courseOfferingId}:${d.poolCode}:${catCode}:${d.seatType}`;
        poolsInput.push({
          poolKey,
          courseOfferingId: m.courseOfferingId,
          courseId: cc.courseId,
          poolCode: d.poolCode,
          categoryCode: catCode,
          seatType: d.seatType as 'REGULAR' | 'ADDITIONAL',
          capacity: d.allocatedSeatCount,
        });
      }
    }

    // Load Level 6 Conversion Rules if enabled for this round
    const conversionRules: IgcvrConversionRuleInput[] = [];
    if (
      (round.enableVacancyConversion || policyVersion?.enableConversionInRound) &&
      policyVersionIds.size > 0
    ) {
      const dbConv = await this.conversionRuleModel.findAll({
        where: {
          reservationPolicyVersionId: { [Op.in]: [...policyVersionIds] },
          isActive: true,
        },
        include: [
          { model: ReservationCategory, as: 'sourceCategory' },
          { model: ReservationCategory, as: 'targetCategory' },
        ],
        order: [['conversionSequence', 'ASC']],
      });
      for (const r of dbConv) {
        if (r.sourceCategory?.code && r.targetCategory?.code) {
          conversionRules.push({
            sourceCategoryCode: r.sourceCategory.code.toUpperCase(),
            targetCategoryCode: r.targetCategory.code.toUpperCase(),
            sequence: r.conversionSequence,
          });
        }
      }
    }

    // Map published Level 7 Rank entries by applicationId
    const rankedAppIds = new Set<number>();
    const generalRankMap = new Map<number, Record<number, number>>();
    const categoryRankMap = new Map<number, Record<string, number>>();

    for (const rl of rankLists) {
      const catCode = rl.category?.code?.toUpperCase() ?? null;
      for (const entry of rl.entries ?? []) {
        rankedAppIds.add(entry.applicationId);
        if (rl.rankListType === RankListType.GENERAL) {
          const rec = generalRankMap.get(entry.applicationId) ?? {};
          rec[rl.courseId] = entry.rankPosition;
          generalRankMap.set(entry.applicationId, rec);
        } else if (catCode) {
          const rec = categoryRankMap.get(entry.applicationId) ?? {};
          rec[`${rl.courseId}:${catCode}`] = entry.rankPosition;
          categoryRankMap.set(entry.applicationId, rec);
        }
      }
    }

    // Load applications, claims, Level 4 option preferences, Level 8 preference versions, and prior allotments
    // When running First Allotment (default: useCurrentSeatMatrixAsVacancy !== false),
    // treat 100% of current published Seat Matrix seats as vacant (no prior joined-seat deduction).
    const useFreshCurrentSeatMatrix =
      dto.useCurrentSeatMatrixAsVacancy ??
      (round.roundType === AllotmentRoundType.FIRST ||
        round.roundType === AllotmentRoundType.TRIAL);

    const appIds = [...rankedAppIds];
    const [applications, prefVersions, priorAllotments] = await Promise.all([
      appIds.length > 0
        ? this.appModel.findAll({
            where: { id: { [Op.in]: appIds } },
            include: [
              { model: ApplicationClaim },
              { model: ApplicationOptionPreference },
            ],
          })
        : [],
      appIds.length > 0
        ? this.prefVersionModel.findAll({
            where: {
              admissionCycleId: round.admissionCycleId,
              applicationId: { [Op.in]: appIds },
              status: { [Op.in]: [PreferenceListStatus.LOCKED, PreferenceListStatus.SUBMITTED] },
            },
            include: [{ model: StudentPreferenceEntry }],
            order: [['versionNumber', 'DESC']],
          })
        : [],
      appIds.length > 0 && !useFreshCurrentSeatMatrix
        ? this.studentAllotmentModel.findAll({
            where: {
              admissionCycleId: round.admissionCycleId,
              applicationId: { [Op.in]: appIds },
              isCurrent: true,
              status: { [Op.in]: [StudentAllotmentStatus.ACTIVE, StudentAllotmentStatus.ACCEPTED, StudentAllotmentStatus.JOINED] },
            },
          })
        : [],
    ]);

    const latestPrefByApp = new Map<number, PreferenceListVersion>();
    for (const pv of prefVersions) {
      if (!latestPrefByApp.has(pv.applicationId)) {
        latestPrefByApp.set(pv.applicationId, pv);
      }
    }

    const priorByApp = new Map(priorAllotments.map((pa) => [pa.applicationId, pa]));

    // Build IGCVR Candidate Inputs
    const candidatesInput: IgcvrCandidateInput[] = applications.map((app) => {
      const genRanks = generalRankMap.get(app.id) ?? {};
      const catRanks = categoryRankMap.get(app.id) ?? {};
      const claims = [...new Set((app.claims ?? []).map((c) => c.claimCode.toUpperCase()))];

      // Use frozen Level 8 preference version if present, else fall back to Level 4 application_option_preferences
      const lv8Pref = latestPrefByApp.get(app.id);
      const prefs: IgcvrCandidateInput['preferences'] = [];

      if (lv8Pref && (lv8Pref.entries ?? []).length > 0) {
        const sortedEntries = [...lv8Pref.entries].sort((a, b) => a.priorityOrder - b.priorityOrder);
        for (const e of sortedEntries) {
          const meta = offeringMeta.get(e.courseOfferingId);
          if (!meta) continue;
          prefs.push({
            priority: e.priorityOrder,
            courseOfferingId: e.courseOfferingId,
            courseId: meta.courseId,
            collegeName: meta.collegeName,
            courseName: meta.courseName,
            isEligible: genRanks[meta.courseId] !== undefined,
          });
        }
      } else {
        const lv4Opts = [...(app.optionPreferences ?? [])].sort(
          (a, b) => a.priorityOrder - b.priorityOrder,
        );
        for (const opt of lv4Opts) {
          const offId = offeringByCollegeCourseId.get(opt.collegeCourseId);
          if (!offId) continue;
          const meta = offeringMeta.get(offId);
          if (!meta) continue;
          prefs.push({
            priority: opt.priorityOrder,
            courseOfferingId: offId,
            courseId: meta.courseId,
            collegeName: meta.collegeName,
            courseName: meta.courseName,
            isEligible: genRanks[meta.courseId] !== undefined,
          });
        }
      }

      const prior = priorByApp.get(app.id);
      const priorMeta = prior ? offeringMeta.get(prior.courseOfferingId) : undefined;

      return {
        applicationId: app.id,
        applicationNumber: app.applicationNumber,
        generalRankByCourse: genRanks,
        categoryRankByCourseAndCat: catRanks,
        eligibleCategories: claims,
        preferences: prefs,
        priorAllotment:
          prior && priorMeta
            ? {
                courseOfferingId: prior.courseOfferingId,
                courseId: priorMeta.courseId,
                poolKey: `${prior.courseOfferingId}:${prior.poolCode}:${prior.categoryCode}:${prior.seatType}`,
                poolCode: prior.poolCode,
                categoryCode: prior.categoryCode,
                seatType: prior.seatType,
                priority: prior.allottedPriority,
                rankUsed: prior.rankUsed,
                isFrozen: prior.status === StudentAllotmentStatus.JOINED,
              }
            : null,
      };
    });

    const enginePolicy: IgcvrPolicyInput = {
      includeReservedInGeneral: policyVersion?.includeReservedInGeneral ?? true,
      allowCategoryUpgrades:
        round.allowUpgrades && (policyVersion?.allowCategoryUpgrades ?? true),
      allowOpenUpgrades: round.allowUpgrades && (policyVersion?.allowOpenUpgrades ?? true),
      freezeFirstPreference: policyVersion?.freezeFirstPreference ?? true,
      enableVacancyConversion:
        round.enableVacancyConversion || (policyVersion?.enableConversionInRound ?? false),
      categoryProcessingOrder: policyVersion?.categoryProcessingOrder ?? [],
      maxIterations: policyVersion?.maxReconciliationIterations ?? 50,
    };

    const startedAt = new Date();
    const output = this.igcvrEngine.execute(
      candidatesInput,
      poolsInput,
      enginePolicy,
      conversionRules,
    );
    const completedAt = new Date();

    const allottedCount = output.results.filter(
      (r) =>
        r.resultStatus === AllotmentResultStatus.ALLOTTED ||
        r.resultStatus === AllotmentResultStatus.UPGRADED ||
        r.resultStatus === AllotmentResultStatus.RETAINED,
    ).length;
    const upgradedCount = output.results.filter(
      (r) => r.resultStatus === AllotmentResultStatus.UPGRADED,
    ).length;
    const unallottedCount = output.results.filter(
      (r) => r.resultStatus === AllotmentResultStatus.UNALLOTTED,
    ).length;
    const totalSeats = output.poolSummaries.reduce((s, p) => s + p.capacity, 0);
    const vacantSeats = output.poolSummaries.reduce((s, p) => s + p.vacant, 0);

    const runStatus =
      output.invariantErrors.length > 0
        ? AllotmentRunStatus.NEEDS_REVIEW
        : AllotmentRunStatus.VALIDATION_PASSED;

    const runNumber = `${mode === AllotmentRunMode.TRIAL ? 'TRIAL' : 'ALLOT'}-${round.roundCode}-${Date.now().toString().slice(-6)}`;

    // Atomic staged commit of run, phases, results, and seat movement ledger
    // (Trial runs NEVER write to `student_allotments`!)
    const createdRun = await this.sequelize.transaction(async (transaction) => {
      const run = await this.runModel.create(
        {
          admissionCycleId: round.admissionCycleId,
          admissionTypeId: round.admissionTypeId,
          allotmentRoundId: round.id,
          policyVersionId: policyVersion?.id ?? null,
          runNumber,
          runMode: mode,
          status: runStatus,
          iterationsExecuted: output.iterationsExecuted,
          totalCandidates: candidatesInput.length,
          allottedCount,
          upgradedCount,
          unallottedCount,
          totalSeats,
          vacantSeats,
          inputSnapshot: {
            publishedMatricesCount: matrices.length,
            publishedRankListsCount: rankLists.length,
            rankListBatchPublicId: selectedRankListBatch?.publicId ?? null,
            rankListBatchNumber: selectedRankListBatch?.batchNumber ?? null,
            vacancySeatMatrixSource: useFreshCurrentSeatMatrix
              ? 'CURRENT_PUBLISHED_SEAT_MATRIX'
              : 'POST_ADMISSION_VACANCY',
            enginePolicy,
          },
          validationReport: {
            converged: output.converged,
            invariantErrors: output.invariantErrors,
          },
          poolSummarySnapshot: output.poolSummaries as unknown as Array<Record<string, unknown>>,
          errorSummary:
            output.invariantErrors.length > 0 ? output.invariantErrors.join('\n') : null,
          startedAt,
          completedAt,
          executedBy: actor.id,
        } as unknown as AllotmentRun,
        { transaction },
      );

      if (output.phases.length > 0) {
        await this.phaseModel.bulkCreate(
          output.phases.map((p) => ({
            allotmentRunId: run.id,
            iteration: p.iteration,
            phaseCode: p.phaseCode,
            allocationsMade: p.allocationsMade,
            upgradesMade: p.upgradesMade,
            seatsReleased: p.seatsReleased,
            diagnostics: p.diagnostics,
            createdAt: completedAt,
          })) as unknown as AllotmentRunPhase[],
          { transaction },
        );
      }

      if (output.results.length > 0) {
        await this.resultModel.bulkCreate(
          output.results.map((r) => ({
            allotmentRunId: run.id,
            applicationId: r.applicationId,
            courseOfferingId: r.courseOfferingId,
            poolCode: r.poolCode,
            categoryCode: r.categoryCode,
            seatType: r.seatType,
            allottedPriority: r.allottedPriority,
            rankUsed: r.rankUsed,
            rankListTypeUsed: r.rankListTypeUsed,
            allotmentPhase: r.allotmentPhase,
            iteration: r.iteration,
            resultStatus: r.resultStatus,
            previousSeatReleased: r.previousSeatReleased,
            decisionTrace: r.decisionTrace,
            createdAt: completedAt,
          })) as unknown as AllotmentResult[],
          { transaction },
        );
      }

      if (output.movements.length > 0) {
        await this.movementModel.bulkCreate(
          output.movements.map((m) => ({
            allotmentRunId: run.id,
            iteration: m.iteration,
            phaseCode: m.phaseCode,
            courseOfferingId: m.courseOfferingId,
            poolKey: m.poolKey,
            eventType: m.eventType,
            applicationId: m.applicationId,
            availableBefore: m.availableBefore,
            availableAfter: m.availableAfter,
            reasonCode: m.reasonCode,
            createdAt: completedAt,
          })) as unknown as SeatPoolMovement[],
          { transaction },
        );
      }

      return run;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action:
        mode === AllotmentRunMode.TRIAL
          ? 'ALLOTMENT_TRIAL_RUN_EXECUTED'
          : 'ALLOTMENT_OFFICIAL_RUN_EXECUTED',
      module: 'allotment',
      resourceType: 'allotment_run',
      resourcePublicId: createdRun.publicId,
      outcome: output.invariantErrors.length === 0 ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      summary: {
        runNumber,
        mode,
        iterations: output.iterationsExecuted,
        allottedCount,
        upgradedCount,
        vacantSeats,
      },
    });

    return this.getRun(createdRun.publicId);
  }

  // =========================================================================
  // APPROVAL & PUBLICATION (OFFICIAL RUNS ONLY)
  // =========================================================================

  async submitRun(runPublicId: string, actor: AuthenticatedUser) {
    const run = await this.getRun(runPublicId);
    if (run.runMode !== AllotmentRunMode.OFFICIAL) {
      throw new BadRequestException('Trial runs cannot be submitted for official publication.');
    }
    if (run.status !== AllotmentRunStatus.VALIDATION_PASSED) {
      throw new BadRequestException('Only VALIDATION_PASSED official runs can be submitted.');
    }
    run.status = AllotmentRunStatus.SUBMITTED;
    await run.save();
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ALLOTMENT_RUN_SUBMITTED',
      module: 'allotment',
      resourceType: 'allotment_run',
      resourcePublicId: run.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { runNumber: run.runNumber },
    });
    return this.getRun(runPublicId);
  }

  async approveRun(runPublicId: string, actor: AuthenticatedUser) {
    const run = await this.getRun(runPublicId);
    if (run.status !== AllotmentRunStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED official runs can be approved.');
    }
    if (run.executedBy && run.executedBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Separation of duties: run executor cannot approve their own run.');
    }
    run.status = AllotmentRunStatus.APPROVED;
    run.approvedBy = actor.id;
    run.approvedAt = new Date();
    await run.save();
    return this.getRun(runPublicId);
  }

  async rejectRun(runPublicId: string, dto: AllotmentActionRemarksDto) {
    const run = await this.getRun(runPublicId);
    if (run.status !== AllotmentRunStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED runs can be rejected.');
    }
    run.status = AllotmentRunStatus.REJECTED;
    run.errorSummary = dto.remarks?.trim() || 'Returned by reviewer.';
    await run.save();
    return this.getRun(runPublicId);
  }

  async publishRun(
    runPublicId: string,
    dto: AllotmentActionRemarksDto,
    actor: AuthenticatedUser,
  ) {
    const run = await this.getRun(runPublicId);
    if (run.runMode !== AllotmentRunMode.OFFICIAL || run.status !== AllotmentRunStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED OFFICIAL runs can be published.');
    }

    const allottedResults = await this.resultModel.findAll({
      where: {
        allotmentRunId: run.id,
        resultStatus: {
          [Op.in]: [
            AllotmentResultStatus.ALLOTTED,
            AllotmentResultStatus.UPGRADED,
            AllotmentResultStatus.RETAINED,
          ],
        },
      },
    });

    const now = new Date();
    const pubRef = `APUB-${run.runNumber}-${Date.now().toString().slice(-4)}`;

    await this.sequelize.transaction(async (transaction) => {
      // Mark previous current allotments for allotted students as UPGRADED_OUT (preserving history!)
      const affectedAppIds = allottedResults.map((r) => r.applicationId);
      if (affectedAppIds.length > 0) {
        await this.studentAllotmentModel.update(
          { isCurrent: false, status: StudentAllotmentStatus.UPGRADED_OUT },
          {
            where: {
              admissionCycleId: run.admissionCycleId,
              applicationId: { [Op.in]: affectedAppIds },
              isCurrent: true,
            },
            transaction,
          },
        );

        await this.studentAllotmentModel.bulkCreate(
          allottedResults
            .filter((r) => r.courseOfferingId !== null)
            .map((r) => ({
              admissionCycleId: run.admissionCycleId,
              admissionTypeId: run.admissionTypeId,
              allotmentRoundId: run.allotmentRoundId,
              allotmentRunId: run.id,
              applicationId: r.applicationId,
              courseOfferingId: r.courseOfferingId!,
              poolCode: r.poolCode || 'OPEN',
              categoryCode: r.categoryCode || 'OPEN',
              seatType: r.seatType || 'REGULAR',
              allottedPriority: r.allottedPriority || 1,
              rankUsed: r.rankUsed || 1,
              status: StudentAllotmentStatus.ACTIVE,
              isCurrent: true,
              allottedAt: now,
            })) as unknown as StudentAllotment[],
          { transaction },
        );
      }

      await run.update(
        { status: AllotmentRunStatus.PUBLISHED, publishedBy: actor.id, publishedAt: now },
        { transaction },
      );

      await this.roundModel.update(
        { status: AllotmentRoundStatus.PUBLISHED },
        { where: { id: run.allotmentRoundId }, transaction },
      );

      await this.publicationModel.create(
        {
          allotmentRunId: run.id,
          publicationReference: pubRef,
          publicationVersion: 1,
          publishedBy: actor.id,
          publishedAt: now,
          isCurrent: true,
          remarks: dto.remarks?.trim() ?? null,
        } as unknown as AllotmentPublication,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ALLOTMENT_RUN_PUBLISHED',
      module: 'allotment',
      resourceType: 'allotment_run',
      resourcePublicId: run.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { runNumber: run.runNumber, publicationReference: pubRef, allottedCount: allottedResults.length },
    });

    return this.getRun(runPublicId);
  }

  // =========================================================================
  // QUERIES, RESULTS, VACANCIES, MOVEMENTS & STUDENT SELF-VIEW
  // =========================================================================

  async listRuns(admissionTypeId?: number, cyclePublicId?: string) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;
    if (cyclePublicId) {
      const cycle = await this.cycleModel.findOne({ where: { publicId: cyclePublicId } });
      if (!cycle) return [];
      where.admissionCycleId = cycle.id;
    }
    return this.runModel.findAll({
      where,
      include: [{ model: AllotmentRound }, { model: AdmissionCycle }],
      order: [['createdAt', 'DESC']],
    });
  }

  async getRun(runPublicId: string): Promise<AllotmentRun> {
    const run = await this.runModel.findOne({
      where: { publicId: runPublicId },
      include: [
        { model: AllotmentRound },
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        { model: AllotmentPolicyVersion },
      ],
    });
    if (!run) throw new NotFoundException('Allotment run not found.');

    const phases = await this.phaseModel.findAll({
      where: { allotmentRunId: run.id },
      order: [['iteration', 'ASC'], ['id', 'ASC']],
    });
    run.setDataValue('phases', phases);
    return run;
  }

  async getRunResults(runPublicId: string) {
    const run = await this.getRun(runPublicId);
    const results = await this.resultModel.findAll({
      where: { allotmentRunId: run.id },
      include: [
        {
          model: Application,
          include: [{ model: StudentProfile, attributes: ['fullName'] }],
        },
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
      ],
      order: [['resultStatus', 'ASC'], ['rankUsed', 'ASC']],
    });
    return { run, results };
  }

  async getRunMovements(runPublicId: string) {
    const run = await this.getRun(runPublicId);
    return this.movementModel.findAll({
      where: { allotmentRunId: run.id },
      order: [['iteration', 'ASC'], ['id', 'ASC']],
      limit: 500,
    });
  }

  async getStudentMyAllotments(actor: AuthenticatedUser) {
    const officialAllotments = await this.studentAllotmentModel.findAll({
      include: [
        {
          model: Application,
          required: true,
          include: [
            {
              model: StudentProfile,
              required: true,
              where: { userId: actor.id },
              attributes: ['fullName'],
            },
          ],
        },
        { model: AllotmentRound },
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
      ],
      order: [['allottedAt', 'DESC']],
    });

    return officialAllotments.map((a) => ({
      publicId: a.publicId,
      roundCode: a.round?.roundCode,
      roundName: a.round?.roundName,
      applicationNumber: a.application?.applicationNumber,
      collegeName: a.offering?.collegeCourse?.college?.name ?? null,
      courseName: a.offering?.collegeCourse?.course?.programmeName ?? null,
      allottedPriority: a.allottedPriority,
      categoryCode: a.categoryCode,
      seatType: a.seatType,
      rankUsed: a.rankUsed,
      status: a.status,
      isCurrent: a.isCurrent,
      allottedAt: a.allottedAt,
    }));
  }
}
