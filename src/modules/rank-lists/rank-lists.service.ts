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
import { Course } from '../courses/models/course.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Application, ApplicationStatus } from '../applications/models/application.model';
import { ApplicationOptionPreference } from '../applications/models/application-option-preference.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationClaim, ApplicationClaimStatus } from '../applications/models/application-claim.model';
import { ReservationCategory } from '../applications/models/reservation-category.model';
import {
  ApplicationCourseEvaluation,
  CalculationStatus,
  EligibilityStatus,
} from '../eligibility-index/models/application-course-evaluation.model';
import { SeatMatrix } from '../reservation-seat-matrix/models/seat-matrix.model';
import { SeatMatrixDetail } from '../reservation-seat-matrix/models/seat-matrix-detail.model';
import { SeatMatrixStatus } from '../reservation-seat-matrix/models/reservation-seat-matrix.enums';
import { RankListPolicyVersion } from './models/rank-list-policy-version.model';
import { RankListPolicySet } from './models/rank-list-policy-set.model';
import { RankListBatch } from './models/rank-list-batch.model';
import { RankList } from './models/rank-list.model';
import { RankListEntry } from './models/rank-list-entry.model';
import { RankListExclusion } from './models/rank-list-exclusion.model';
import { RankListPublication } from './models/rank-list-publication.model';
import { RankListAdjustmentRequest } from './models/rank-list-adjustment-request.model';
import { RankListStatusHistory } from './models/rank-list-status-history.model';
import {
  RankListAdjustmentStatus,
  RankListBatchStatus,
  RankListEntryStatus,
  RankListGenerationMode,
  RankListPolicyStatus,
  RankListStatus,
  RankListType,
} from './models/rank-lists.enums';
import {
  DecideRankCorrectionDto,
  GenerateRankListBatchDto,
  RankListActionRemarksDto,
  RequestRankCorrectionDto,
} from './dto/rank-lists.dto';
import { RankListPolicyService } from './rank-list-policy.service';
import {
  RankableCandidate,
  RankListSortingService,
} from './rank-list-sorting.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class RankListsService {
  constructor(
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(Course)
    private readonly courseModel: typeof Course,
    @InjectModel(College)
    private readonly collegeModel: typeof College,
    @InjectModel(CollegeCourse)
    private readonly collegeCourseModel: typeof CollegeCourse,
    @InjectModel(ApplicationCourseEvaluation)
    private readonly evaluationModel: typeof ApplicationCourseEvaluation,
    @InjectModel(SeatMatrix)
    private readonly seatMatrixModel: typeof SeatMatrix,
    @InjectModel(RankListBatch)
    private readonly batchModel: typeof RankListBatch,
    @InjectModel(RankList)
    private readonly rankListModel: typeof RankList,
    @InjectModel(RankListEntry)
    private readonly entryModel: typeof RankListEntry,
    @InjectModel(RankListExclusion)
    private readonly exclusionModel: typeof RankListExclusion,
    @InjectModel(RankListPublication)
    private readonly publicationModel: typeof RankListPublication,
    @InjectModel(RankListAdjustmentRequest)
    private readonly adjustmentModel: typeof RankListAdjustmentRequest,
    @InjectModel(RankListStatusHistory)
    private readonly historyModel: typeof RankListStatusHistory,
    private readonly policyService: RankListPolicyService,
    private readonly sortingService: RankListSortingService,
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
  // GENERATE RANK LIST BATCH (PREVIEW OR OFFICIAL)
  // =========================================================================

  async generateBatch(
    cyclePublicId: string,
    dto: GenerateRankListBatchDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const policy = await this.policyService.getPolicyVersion(dto.policyVersionPublicId);
    const mode = dto.generationMode ?? RankListGenerationMode.PREVIEW;

    if (policy.admissionTypeId !== cycle.admissionTypeId) {
      throw new ForbiddenException(
        'Selected ranking policy belongs to a different admission stream.',
      );
    }
    if (mode === RankListGenerationMode.OFFICIAL && policy.status !== RankListPolicyStatus.PUBLISHED) {
      throw new BadRequestException(
        'Official rank list generation requires a PUBLISHED ranking policy version.',
      );
    }

    // Check published Level 6 Seat Matrix when required by policy
    const publishedMatrices = await this.seatMatrixModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: SeatMatrixStatus.PUBLISHED,
        isCurrent: true,
      },
      include: [
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse }],
        },
        { model: SeatMatrixDetail, include: [{ model: ReservationCategory, as: 'category' }] },
      ],
    });

    if (mode === RankListGenerationMode.OFFICIAL && policy.requirePublishedSeatMatrix && publishedMatrices.length === 0) {
      throw new BadRequestException(
        'Cannot run OFFICIAL rank list generation: no PUBLISHED Level 6 seat matrices exist for this admission cycle.',
      );
    }

    const seatsByCourse = new Map<number, number>();
    for (const m of publishedMatrices) {
      const courseId = m.offering?.collegeCourse?.courseId;
      if (courseId) {
        seatsByCourse.set(courseId, (seatsByCourse.get(courseId) ?? 0) + m.grandTotal);
      }
    }

    // Load Level 5 evaluations for this cycle/stream (trusted source — NEVER recalculate!)
    const evalWhere: Record<string, unknown> = {
      isCurrent: true,
      [Op.or]: [
        { admissionTypeId: cycle.admissionTypeId },
        { admissionTypeId: null },
      ],
    };
    if (dto.coursePublicId) {
      const course = await this.courseModel.findOne({ where: { publicId: dto.coursePublicId } });
      if (!course) throw new NotFoundException('Course not found.');
      evalWhere.courseId = course.id;
    }

    const evaluations = await this.evaluationModel.findAll({
      where: evalWhere,
      include: [
        { model: Course },
        {
          model: Application,
          required: true,
          where: { academicYearId: cycle.academicYearId },
          include: [
            { model: StudentProfile },
            { model: ApplicationAcademicRecord },
            { model: ApplicationClaim },
          ],
        },
      ],
    });

    const batchNumber = `RL-${cycle.code}-${Date.now().toString().slice(-6)}`;
    const batch = await this.batchModel.create({
      admissionCycleId: cycle.id,
      admissionTypeId: cycle.admissionTypeId,
      policyVersionId: policy.id,
      batchNumber,
      generationMode: mode,
      status: RankListBatchStatus.RUNNING,
      generatedBy: actor.id,
      generatedAt: new Date(),
    } as unknown as RankListBatch);

    const exclusionsToSave: Array<{
      batchId: number;
      applicationId: number;
      courseId: number | null;
      reasonCode: string;
      reasonMessage: string;
      sourceStatus: string | null;
    }> = [];

    // Group eligible evaluations by courseId
    const eligibleByCourse = new Map<number, { course: Course; candidates: RankableCandidate[] }>();
    const validAppStatuses = new Set<ApplicationStatus>([
      ApplicationStatus.SUBMITTED,
      ApplicationStatus.AWAITING_PAYMENT,
      ApplicationStatus.COMPLETED,
    ]);

    for (const ev of evaluations) {
      const app = ev.application;
      if (!app) continue;

      if (!validAppStatuses.has(app.status)) {
        exclusionsToSave.push({
          batchId: batch.id,
          applicationId: app.id,
          courseId: ev.courseId,
          reasonCode: 'INACTIVE_APPLICATION',
          reasonMessage: `Application ${app.applicationNumber} is in '${app.status}' status and excluded from ranking.`,
          sourceStatus: app.status,
        });
        continue;
      }

      if (
        ev.eligibilityStatus !== EligibilityStatus.ELIGIBLE &&
        ev.eligibilityStatus !== EligibilityStatus.CONDITIONALLY_ELIGIBLE
      ) {
        exclusionsToSave.push({
          batchId: batch.id,
          applicationId: app.id,
          courseId: ev.courseId,
          reasonCode: 'NOT_ELIGIBLE',
          reasonMessage: `Level 5 eligibility status is '${ev.eligibilityStatus}'.`,
          sourceStatus: ev.eligibilityStatus,
        });
        continue;
      }

      if (
        ev.calculationStatus !== CalculationStatus.CALCULATED ||
        ev.finalRankingMark === null ||
        ev.finalRankingMark === undefined
      ) {
        exclusionsToSave.push({
          batchId: batch.id,
          applicationId: app.id,
          courseId: ev.courseId,
          reasonCode: 'MISSING_FINAL_INDEX',
          reasonMessage: `Missing approved Level 5 final ranking mark (status: ${ev.calculationStatus}).`,
          sourceStatus: ev.calculationStatus,
        });
        continue;
      }

      const snap = (ev.resultSnapshot ?? {}) as Record<string, unknown>;
      const tieVals = (snap.tieBreakValues ?? {}) as Record<string, unknown>;

      const candidate: RankableCandidate = {
        applicationId: app.id,
        evaluationId: ev.id,
        applicationNumber: app.applicationNumber,
        finalIndex: Number(ev.finalRankingMark),
        ruleSetId: ev.ruleSetId,
        ruleVersion: ev.ruleVersion,
        eligibilityStatus: ev.eligibilityStatus,
        tieValues: {
          concernedSubjectMarks:
            tieVals.concernedSubjectMarks !== undefined && tieVals.concernedSubjectMarks !== null
              ? Number(tieVals.concernedSubjectMarks)
              : null,
          englishMarks:
            tieVals.englishMarks !== undefined && tieVals.englishMarks !== null
              ? Number(tieVals.englishMarks)
              : null,
          qualifyingTotal:
            app.academicRecord?.totalObtainedMarks !== undefined &&
            app.academicRecord?.totalObtainedMarks !== null
              ? Number(app.academicRecord.totalObtainedMarks)
              : null,
          baseIndexMark: ev.baseIndexMark !== null ? Number(ev.baseIndexMark) : null,
          dateOfBirth: app.studentProfile?.dateOfBirth ?? null,
          attemptCount: app.academicRecord?.attemptCount ?? null,
        },
        categoryClaims: (app.claims ?? []).map((c) => ({
          code: c.claimCode.toUpperCase(),
          status: c.status,
        })),
      };

      const bucket = eligibleByCourse.get(ev.courseId) ?? {
        course: ev.course,
        candidates: [],
      };
      bucket.candidates.push(candidate);
      eligibleByCourse.set(ev.courseId, bucket);
    }

    const activeTieRules = (policy.tieBreakRules ?? [])
      .filter((r) => r.isActive)
      .map((r) => ({
        sequence: r.sequence,
        fieldCode: r.fieldCode,
        sortDirection: r.sortDirection,
        nullHandling: r.nullHandling,
      }));

    const activeCategoryConfigs = (policy.categories ?? [])
      .filter((c) => c.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    let totalListsGenerated = 0;
    let totalEntriesRanked = 0;
    const comparabilityWarnings: string[] = [];

    await this.sequelize.transaction(async (transaction) => {
      if (exclusionsToSave.length > 0) {
        await this.exclusionModel.bulkCreate(
          exclusionsToSave as unknown as RankListExclusion[],
          { transaction },
        );
      }

      for (const [courseId, { course, candidates }] of eligibleByCourse.entries()) {
        // Comparability Gate
        const compCheck = this.sortingService.validateScoreComparability(candidates);
        if (!compCheck.comparable) {
          comparabilityWarnings.push(`${course.programmeCode}: ${compCheck.error}`);
          continue;
        }

        const listStatus =
          mode === RankListGenerationMode.PREVIEW
            ? RankListStatus.PREVIEW
            : RankListStatus.GENERATED;

        // 1. GENERAL / OPEN MERIT RANK LIST (includes reserved-category candidates when permitted)
        const generalCandidates = policy.includeReservedInGeneral
          ? candidates
          : candidates.filter((c) => c.categoryClaims.length === 0);

        const rankedGeneral = this.sortingService.rankCandidates(
          generalCandidates,
          activeTieRules,
          policy.finalTiePolicy,
        );

        const genList = await this.rankListModel.create(
          {
            batchId: batch.id,
            admissionTypeId: cycle.admissionTypeId,
            admissionCycleId: cycle.id,
            policyVersionId: policy.id,
            rankListCode: `${cycle.code}_${course.programmeCode}_GENERAL`,
            rankListName: `${course.programmeName} — General / Open Merit Rank List`,
            rankListType: RankListType.GENERAL,
            reservationCategoryId: null,
            courseId,
            rankingScope: policy.rankingScope,
            listVersion: 1,
            isCurrent: mode === RankListGenerationMode.OFFICIAL,
            candidateCount: rankedGeneral.length,
            seatMatrixSeats: seatsByCourse.get(courseId) ?? null,
            status: listStatus,
          } as unknown as RankList,
          { transaction },
        );

        if (rankedGeneral.length > 0) {
          await this.entryModel.bulkCreate(
            rankedGeneral.map((r) => ({
              rankListId: genList.id,
              applicationId: r.candidate.applicationId,
              evaluationId: r.candidate.evaluationId,
              rankPosition: r.rankPosition,
              finalIndexSnapshot: r.candidate.finalIndex.toFixed(4),
              tieBreakSnapshot: r.tieBreakSnapshot,
              eligibilitySnapshot: r.candidate.eligibilityStatus,
              categoryClaimSnapshot: { claims: r.candidate.categoryClaims },
              isTie: r.isTie,
              tieGroupNumber: r.tieGroupNumber,
              entryStatus: RankListEntryStatus.ACTIVE,
              createdAt: new Date(),
            })) as unknown as RankListEntry[],
            { transaction },
          );
          totalEntriesRanked += rankedGeneral.length;
        }
        totalListsGenerated++;

        // 2. CATEGORY / SUBCATEGORY / SPECIAL RANK LISTS
        for (const catCfg of activeCategoryConfigs) {
          const catCode = catCfg.category?.code?.toUpperCase();
          if (!catCode) continue;

          const matching = candidates.filter((c) => {
            const matchClaim = c.categoryClaims.find((cl) => cl.code === catCode);
            if (!matchClaim) return false;
            if (
              catCfg.requireVerifiedClaim &&
              !policy.allowProvisionalClaims &&
              matchClaim.status === ApplicationClaimStatus.DECLARED
            ) {
              return false;
            }
            return true;
          });

          if (matching.length === 0) continue;

          const rankedCat = this.sortingService.rankCandidates(
            matching,
            activeTieRules,
            policy.finalTiePolicy,
          );

          const catList = await this.rankListModel.create(
            {
              batchId: batch.id,
              admissionTypeId: cycle.admissionTypeId,
              admissionCycleId: cycle.id,
              policyVersionId: policy.id,
              rankListCode: `${cycle.code}_${course.programmeCode}_${catCode}`,
              rankListName: `${course.programmeName} — ${catCfg.listName}`,
              rankListType: catCfg.listType,
              reservationCategoryId: catCfg.reservationCategoryId,
              courseId,
              rankingScope: policy.rankingScope,
              listVersion: 1,
              isCurrent: mode === RankListGenerationMode.OFFICIAL,
              candidateCount: rankedCat.length,
              seatMatrixSeats: seatsByCourse.get(courseId) ?? null,
              status: listStatus,
            } as unknown as RankList,
            { transaction },
          );

          await this.entryModel.bulkCreate(
            rankedCat.map((r) => ({
              rankListId: catList.id,
              applicationId: r.candidate.applicationId,
              evaluationId: r.candidate.evaluationId,
              rankPosition: r.rankPosition,
              finalIndexSnapshot: r.candidate.finalIndex.toFixed(4),
              tieBreakSnapshot: r.tieBreakSnapshot,
              eligibilitySnapshot: r.candidate.eligibilityStatus,
              categoryClaimSnapshot: {
                matchedCategory: catCode,
                claims: r.candidate.categoryClaims,
              },
              isTie: r.isTie,
              tieGroupNumber: r.tieGroupNumber,
              entryStatus: policy.allowProvisionalClaims
                ? RankListEntryStatus.PROVISIONAL
                : RankListEntryStatus.ACTIVE,
              createdAt: new Date(),
            })) as unknown as RankListEntry[],
            { transaction },
          );

          totalListsGenerated++;
          totalEntriesRanked += rankedCat.length;
        }
      }
    });

    const validationReport = {
      evaluationsConsidered: evaluations.length,
      coursesRanked: eligibleByCourse.size,
      totalListsGenerated,
      totalEntriesRanked,
      totalExclusions: exclusionsToSave.length,
      publishedSeatMatricesFound: publishedMatrices.length,
      comparabilityWarnings,
      exclusionsByReason: exclusionsToSave.reduce<Record<string, number>>((acc, ex) => {
        acc[ex.reasonCode] = (acc[ex.reasonCode] ?? 0) + 1;
        return acc;
      }, {}),
    };

    await batch.update({
      status:
        comparabilityWarnings.length > 0
          ? RankListBatchStatus.NEEDS_REVIEW
          : RankListBatchStatus.COMPLETED,
      totalListsGenerated,
      totalEntriesRanked,
      totalExclusions: exclusionsToSave.length,
      validationReport,
      errorSummary: comparabilityWarnings.length > 0 ? comparabilityWarnings.join('\n') : null,
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_BATCH_GENERATED',
      module: 'rank_lists',
      resourceType: 'rank_list_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        batchNumber,
        mode,
        totalListsGenerated,
        totalEntriesRanked,
        totalExclusions: exclusionsToSave.length,
      },
    });

    return this.getBatch(batch.publicId);
  }

  async listBatches(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    return this.batchModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [{ model: RankListPolicyVersion, include: [RankListPolicySet] }],
      order: [['createdAt', 'DESC']],
    });
  }

  async getBatch(batchPublicId: string) {
    const batch = await this.batchModel.findOne({
      where: { publicId: batchPublicId },
      include: [
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        { model: RankListPolicyVersion, include: [RankListPolicySet] },
        { model: RankList, include: [Course, ReservationCategory] },
        { model: RankListExclusion, include: [Application, Course] },
      ],
    });
    if (!batch) throw new NotFoundException('Rank list batch not found.');
    return batch;
  }

  // =========================================================================
  // BATCH APPROVAL & PUBLICATION LIFECYCLE
  // =========================================================================

  async submitBatch(batchPublicId: string, _dto: RankListActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.generationMode !== RankListGenerationMode.OFFICIAL) {
      throw new BadRequestException('Preview batches cannot be submitted. Generate an OFFICIAL batch.');
    }
    if (batch.status !== RankListBatchStatus.COMPLETED) {
      throw new BadRequestException(`Batch in '${batch.status}' status cannot be submitted.`);
    }

    await this.sequelize.transaction(async (transaction) => {
      await batch.update({ status: RankListBatchStatus.SUBMITTED }, { transaction });
      await this.rankListModel.update(
        { status: RankListStatus.SUBMITTED },
        { where: { batchId: batch.id }, transaction },
      );
    });
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_BATCH_SUBMITTED',
      module: 'rank_lists',
      resourceType: 'rank_list_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { batchNumber: batch.batchNumber },
    });
    return this.getBatch(batchPublicId);
  }

  async approveBatch(batchPublicId: string, _dto: RankListActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.status !== RankListBatchStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED batches can be approved.');
    }
    if (batch.generatedBy && batch.generatedBy === actor.id && !actor.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Separation of duties: batch generator cannot approve their own batch.');
    }

    const now = new Date();
    await this.sequelize.transaction(async (transaction) => {
      await batch.update(
        { status: RankListBatchStatus.APPROVED, approvedBy: actor.id, approvedAt: now },
        { transaction },
      );
      await this.rankListModel.update(
        { status: RankListStatus.APPROVED },
        { where: { batchId: batch.id }, transaction },
      );
    });
    return this.getBatch(batchPublicId);
  }

  async rejectBatch(batchPublicId: string, dto: RankListActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.status !== RankListBatchStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED batches can be rejected.');
    }
    await this.sequelize.transaction(async (transaction) => {
      await batch.update(
        {
          status: RankListBatchStatus.REJECTED,
          errorSummary: dto.remarks || 'Returned for correction by reviewer.',
        },
        { transaction },
      );
      await this.rankListModel.update(
        { status: RankListStatus.REJECTED },
        { where: { batchId: batch.id }, transaction },
      );
    });
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_BATCH_REJECTED',
      module: 'rank_lists',
      resourceType: 'rank_list_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { remarks: dto.remarks ?? null },
    });
    return this.getBatch(batchPublicId);
  }

  async publishBatch(batchPublicId: string, dto: RankListActionRemarksDto, actor: AuthenticatedUser) {
    const batch = await this.getBatch(batchPublicId);
    if (batch.status !== RankListBatchStatus.APPROVED) {
      throw new BadRequestException('Only APPROVED batches can be published.');
    }

    const now = new Date();
    const pubRef = `PUB-${batch.batchNumber}-${Date.now().toString().slice(-4)}`;

    await this.sequelize.transaction(async (transaction) => {
      // Mark prior published current rank lists for this cycle as non-current (preserve history)
      await this.rankListModel.update(
        { isCurrent: false },
        {
          where: {
            admissionCycleId: batch.admissionCycleId,
            status: RankListStatus.PUBLISHED,
            batchId: { [Op.ne]: batch.id },
          },
          transaction,
        },
      );

      await batch.update(
        { status: RankListBatchStatus.PUBLISHED, publishedBy: actor.id, publishedAt: now },
        { transaction },
      );

      await this.rankListModel.update(
        { status: RankListStatus.PUBLISHED, isCurrent: true, publishedAt: now },
        { where: { batchId: batch.id }, transaction },
      );

      await this.publicationModel.create(
        {
          batchId: batch.id,
          publicationReference: pubRef,
          publicationVersion: 1,
          channel: 'PORTAL_OFFICIAL',
          publishedBy: actor.id,
          publishedAt: now,
          isCurrent: true,
          remarks: dto.remarks?.trim() ?? null,
        } as unknown as RankListPublication,
        { transaction },
      );

      for (const rl of batch.rankLists ?? []) {
        await this.historyModel.create(
          {
            rankListId: rl.id,
            fromStatus: RankListStatus.APPROVED,
            toStatus: RankListStatus.PUBLISHED,
            actorUserId: actor.id,
            remarks: `Published under reference ${pubRef}`,
            changedAt: now,
          } as unknown as RankListStatusHistory,
          { transaction },
        );
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'RANK_LIST_BATCH_PUBLISHED',
      module: 'rank_lists',
      resourceType: 'rank_list_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { batchNumber: batch.batchNumber, publicationReference: pubRef },
    });

    return this.getBatch(batchPublicId);
  }

  // =========================================================================
  // LISTS, ENTRIES, CSV EXPORT & CORRECTION REQUESTS
  // =========================================================================

  async listRankLists(
    admissionTypeId?: number,
    cyclePublicId?: string,
    collegePublicId?: string,
    coursePublicId?: string,
  ) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;
    if (cyclePublicId) {
      const cycle = await this.cycleModel.findOne({ where: { publicId: cyclePublicId } });
      if (!cycle) return [];
      where.admissionCycleId = cycle.id;
    }

    let filterCourseId: number | null = null;
    if (coursePublicId) {
      const course = await this.courseModel.findOne({ where: { publicId: coursePublicId } });
      if (!course) return [];
      filterCourseId = course.id;
      where.courseId = course.id;
    }

    if (collegePublicId) {
      const college = await this.collegeModel.findOne({ where: { publicId: collegePublicId } });
      if (!college) return [];

      const ccRows = await this.collegeCourseModel.findAll({
        where: { collegeId: college.id, isActive: true },
        attributes: ['courseId'],
      });
      const offeredCourseIds = ccRows.map((cc) => cc.courseId);

      if (filterCourseId !== null) {
        if (!offeredCourseIds.includes(filterCourseId)) {
          where.collegeId = college.id;
        } else {
          where[Op.or as unknown as string] = [
            { collegeId: college.id },
            { collegeId: null, courseId: filterCourseId },
          ];
        }
      } else if (offeredCourseIds.length > 0) {
        where[Op.or as unknown as string] = [
          { collegeId: college.id },
          { collegeId: null, courseId: { [Op.in]: offeredCourseIds } },
        ];
      } else {
        where.collegeId = college.id;
      }
    }

    return this.rankListModel.findAll({
      where,
      include: [
        { model: Course, attributes: ['publicId', 'programmeCode', 'programmeName'] },
        { model: College, attributes: ['publicId', 'collegeCode', 'name'] },
        { model: ReservationCategory, attributes: ['publicId', 'code', 'name'] },
        { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
  }

  async getRankListWithEntries(rankListPublicId: string) {
    const list = await this.rankListModel.findOne({
      where: { publicId: rankListPublicId },
      include: [
        { model: Course },
        { model: College },
        { model: ReservationCategory },
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
      ],
    });
    if (!list) throw new NotFoundException('Rank list not found.');

    const entries = await this.entryModel.findAll({
      where: { rankListId: list.id },
      include: [
        {
          model: Application,
          include: [{ model: StudentProfile, attributes: ['fullName'] }],
        },
      ],
      order: [['rankPosition', 'ASC']],
    });

    list.setDataValue('entries', entries);
    return list;
  }

  async exportRankListCsv(rankListPublicId: string): Promise<{ fileName: string; csv: string }> {
    const list = await this.getRankListWithEntries(rankListPublicId);
    const header = [
      'Rank',
      'ApplicationNumber',
      'CandidateName',
      'FinalIndex',
      'EligibilityStatus',
      'IsTie',
      'TieGroup',
      'EntryStatus',
    ];
    const rows = (list.entries ?? []).map((e) => [
      String(e.rankPosition),
      e.application?.applicationNumber ?? '',
      `"${(e.application?.studentProfile?.fullName ?? '').replace(/"/g, '""')}"`,
      Number(e.finalIndexSnapshot).toFixed(4),
      e.eligibilitySnapshot,
      e.isTie ? 'YES' : 'NO',
      e.tieGroupNumber ? String(e.tieGroupNumber) : '',
      e.entryStatus,
    ]);
    return {
      fileName: `${list.rankListCode}.csv`,
      csv: [header.join(','), ...rows.map((r) => r.join(','))].join('\n'),
    };
  }

  async requestCorrection(
    entryPublicId: string,
    dto: RequestRankCorrectionDto,
    actor: AuthenticatedUser,
  ) {
    const entry = await this.entryModel.findOne({ where: { publicId: entryPublicId } });
    if (!entry) throw new NotFoundException('Rank list entry not found.');

    return this.adjustmentModel.create({
      rankListEntryId: entry.id,
      requestType: dto.requestType.trim(),
      reason: dto.reason.trim(),
      supportingReference: dto.supportingReference?.trim() ?? null,
      status: RankListAdjustmentStatus.PENDING,
      requestedBy: actor.id,
    } as unknown as RankListAdjustmentRequest);
  }

  async decideCorrection(
    requestPublicId: string,
    approve: boolean,
    dto: DecideRankCorrectionDto,
    actor: AuthenticatedUser,
  ) {
    const req = await this.adjustmentModel.findOne({ where: { publicId: requestPublicId } });
    if (!req) throw new NotFoundException('Correction request not found.');
    if (req.status !== RankListAdjustmentStatus.PENDING) {
      throw new BadRequestException('Correction request already decided.');
    }

    req.status = approve ? RankListAdjustmentStatus.APPROVED : RankListAdjustmentStatus.REJECTED;
    req.reviewedBy = actor.id;
    req.reviewedAt = new Date();
    req.decisionNote = dto.decisionNote?.trim() ?? null;
    await req.save();
    return req;
  }

  // =========================================================================
  // STUDENT PRIVACY-SAFE SELF VIEW (PUBLISHED LISTS ONLY)
  // =========================================================================

  async getStudentMyRankLists(actor: AuthenticatedUser) {
    const entries = await this.entryModel.findAll({
      include: [
        {
          model: RankList,
          required: true,
          where: { status: RankListStatus.PUBLISHED, isCurrent: true },
          include: [
            { model: Course, attributes: ['publicId', 'programmeCode', 'programmeName'] },
            { model: College, attributes: ['publicId', 'collegeCode', 'name'], required: false },
            { model: ReservationCategory, attributes: ['code', 'name'] },
            { model: AdmissionCycle, attributes: ['code', 'name'] },
          ],
        },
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
            {
              model: ApplicationOptionPreference,
              required: false,
              include: [
                {
                  model: CollegeCourse,
                  attributes: ['id', 'collegeId', 'courseId'],
                  include: [
                    {
                      model: College,
                      attributes: ['publicId', 'collegeCode', 'name', 'district'],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
      order: [['rankPosition', 'ASC']],
    });

    // Only show rank lists corresponding to the student's applied options
    const filteredEntries = entries.filter((e) => {
      const prefs = e.application?.optionPreferences || [];
      if (prefs.length === 0) return false;

      const appliedCourseIds = new Set<number>();
      const appliedCollegeCourseKeys = new Set<string>();
      for (const pref of prefs) {
        if (!pref.collegeCourse) continue;
        appliedCourseIds.add(pref.collegeCourse.courseId);
        appliedCollegeCourseKeys.add(
          `${pref.collegeCourse.collegeId}:${pref.collegeCourse.courseId}`,
        );
      }

      if (e.rankList.collegeId) {
        return appliedCollegeCourseKeys.has(
          `${e.rankList.collegeId}:${e.rankList.courseId}`,
        );
      }
      return appliedCourseIds.has(e.rankList.courseId);
    });

    return filteredEntries.map((e) => {
      const prefs = [...(e.application?.optionPreferences || [])].sort(
        (a, b) => a.priorityOrder - b.priorityOrder,
      );
      const matchingColleges = prefs
        .filter((p) => {
          if (!p.collegeCourse || !p.collegeCourse.college) return false;
          if (e.rankList.collegeId) {
            return (
              p.collegeCourse.collegeId === e.rankList.collegeId &&
              p.collegeCourse.courseId === e.rankList.courseId
            );
          }
          return p.collegeCourse.courseId === e.rankList.courseId;
        })
        .map((p) => ({
          publicId: p.collegeCourse.college.publicId,
          collegeCode: p.collegeCourse.college.collegeCode,
          name: p.collegeCourse.college.name,
          district: p.collegeCourse.college.district,
          priorityOrder: p.priorityOrder,
        }));

      const primaryCollege = e.rankList.college
        ? {
            publicId: e.rankList.college.publicId,
            collegeCode: e.rankList.college.collegeCode,
            name: e.rankList.college.name,
          }
        : matchingColleges[0]
          ? {
              publicId: matchingColleges[0].publicId,
              collegeCode: matchingColleges[0].collegeCode,
              name: matchingColleges[0].name,
            }
          : null;

      return {
        rankListPublicId: e.rankList.publicId,
        rankListCode: e.rankList.rankListCode,
        rankListName: e.rankList.rankListName,
        rankListType: e.rankList.rankListType,
        category: e.rankList.category?.code ?? 'GENERAL',
        course: e.rankList.course,
        college: primaryCollege,
        appliedColleges: matchingColleges,
        cycle: e.rankList.admissionCycle,
        applicationNumber: e.application.applicationNumber,
        rankPosition: e.rankPosition,
        finalIndex: Number(e.finalIndexSnapshot),
        isTie: e.isTie,
        entryStatus: e.entryStatus,
        publishedAt: e.rankList.publishedAt,
        disclaimer:
          'Rank position indicates merit order only and does not guarantee seat allotment or admission.',
      };
    });
  }

  // =========================================================================
  // LEVEL 8 READ-ONLY INTEGRATION CONTRACT (PUBLISHED CURRENT LISTS ONLY)
  // =========================================================================

  async getLevel8PublishedRankLists(cyclePublicId: string, expectedAdmissionTypeId?: number) {
    const cycle = await this.resolveCycle(cyclePublicId, expectedAdmissionTypeId);
    const lists = await this.rankListModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: RankListStatus.PUBLISHED,
        isCurrent: true,
      },
      include: [
        { model: Course, attributes: ['publicId', 'programmeCode', 'programmeName'] },
        { model: ReservationCategory, attributes: ['publicId', 'code', 'name'] },
        {
          model: RankListEntry,
          include: [{ model: Application, attributes: ['publicId', 'applicationNumber'] }],
        },
      ],
      order: [
        ['courseId', 'ASC'],
        [{ model: RankListEntry, as: 'entries' }, 'rankPosition', 'ASC'],
      ],
    });

    return {
      contractVersion: '1.0',
      note: 'Level 8 read-only rank list contract. Strictly exposes PUBLISHED current rank lists only.',
      admissionType: {
        publicId: cycle.admissionType?.publicId,
        code: cycle.admissionType?.code,
        name: cycle.admissionType?.name,
      },
      admissionCycle: {
        publicId: cycle.publicId,
        code: cycle.code,
        name: cycle.name,
      },
      publishedListsCount: lists.length,
      rankLists: lists.map((l) => ({
        rankListPublicId: l.publicId,
        rankListCode: l.rankListCode,
        rankListName: l.rankListName,
        rankListType: l.rankListType,
        rankingScope: l.rankingScope,
        categoryCode: l.category?.code ?? 'GENERAL',
        course: l.course,
        candidateCount: l.candidateCount,
        publishedAt: l.publishedAt,
        entries: (l.entries ?? []).map((e) => ({
          rankPosition: e.rankPosition,
          applicationPublicId: e.application?.publicId,
          applicationNumber: e.application?.applicationNumber,
          finalIndex: Number(e.finalIndexSnapshot),
          isTie: e.isTie,
          tieGroupNumber: e.tieGroupNumber,
        })),
      })),
    };
  }
}
