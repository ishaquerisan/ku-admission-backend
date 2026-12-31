import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import * as crypto from 'crypto';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { DefectMemo } from '../admission-confirmation/models/defect-memo.model';
import {
  AdmissionPaymentStatus,
  AllotmentResponseStatus,
  CollegeReportingStatus,
  DefectMemoStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
} from '../admission-confirmation/models/admission-confirmation.enums';
import { Application } from '../applications/models/application.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../applications/models/application-subject-mark.model';
import { ApplicationClaim } from '../applications/models/application-claim.model';
import {
  ApplicationDocument,
  ApplicationDocumentStatus,
} from '../applications/models/application-document.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { User } from '../users/models/user.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { College } from '../colleges/models/college.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Course } from '../courses/models/course.model';
import { CollegesService } from '../colleges/colleges.service';
import { CollegeVacancyService } from '../college-operations/college-vacancy.service';
import { SpotAdmissionAllocation } from '../college-operations/models/spot-admission-allocation.model';
import { SpotAllocationStatus } from '../college-operations/models/college-operations.enums';
import { SpecialAdmissionRoute } from '../section-admin/models/special-admission-route.model';
import { SpecialRouteStatus } from '../section-admin/models/section-admin.enums';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListEntry } from '../rank-lists/models/rank-list-entry.model';
import { RankListStatus } from '../rank-lists/models/rank-lists.enums';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import { RequestMeta } from '../../common/utils/security.util';
import { PostAllotmentCloseout } from './models/post-allotment-closeout.model';
import { CollegeQuotaProposal } from './models/college-quota-proposal.model';
import { FinalCollegeSubmission } from './models/final-college-submission.model';
import { FinalAdmissionDataset } from './models/final-admission-dataset.model';
import { FinalJoinedStudentRecord } from './models/final-joined-student-record.model';
import { PostLockAmendment } from './models/post-lock-amendment.model';
import { ExamHandoffBatch } from './models/exam-handoff-batch.model';
import {
  CloseoutStatus,
  ExamHandoffFormat,
  FinalAdmissionSource,
  FinalCollegeSubmissionStatus,
  FinalDatasetStatus,
  PostLockAmendmentStatus,
  QuotaProposalStatus,
  ReconciliationBucket,
} from './models/post-allotment.enums';
import {
  ApproveOrLockDatasetDto,
  ConfirmCloseoutDto,
  CreatePostLockAmendmentDto,
  CreateQuotaProposalDto,
  DecidePostLockAmendmentDto,
  DecideQuotaProposalDto,
  ExportExamHandoffDto,
  ReviewFinalCollegeRegisterDto,
  SubmitFinalCollegeRegisterDto,
} from './dto/post-allotment.dto';

@Injectable()
export class PostAllotmentService {
  constructor(
    @InjectModel(AdmissionCycle) private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(AdmissionType) private readonly typeModel: typeof AdmissionType,
    @InjectModel(AllotmentRound) private readonly roundModel: typeof AllotmentRound,
    @InjectModel(StudentAllotment) private readonly allotmentModel: typeof StudentAllotment,
    @InjectModel(AdmissionConfirmation)
    private readonly confirmationModel: typeof AdmissionConfirmation,
    @InjectModel(Application) private readonly applicationModel: typeof Application,
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(SpotAdmissionAllocation)
    private readonly spotAllocationModel: typeof SpotAdmissionAllocation,
    @InjectModel(SpecialAdmissionRoute)
    private readonly specialRouteModel: typeof SpecialAdmissionRoute,
    @InjectModel(RankList)
    private readonly rankListModel: typeof RankList,
    @InjectModel(RankListEntry)
    private readonly rankListEntryModel: typeof RankListEntry,
    @InjectModel(PostAllotmentCloseout)
    private readonly closeoutModel: typeof PostAllotmentCloseout,
    @InjectModel(CollegeQuotaProposal)
    private readonly quotaProposalModel: typeof CollegeQuotaProposal,
    @InjectModel(FinalCollegeSubmission)
    private readonly collegeSubmissionModel: typeof FinalCollegeSubmission,
    @InjectModel(FinalAdmissionDataset)
    private readonly datasetModel: typeof FinalAdmissionDataset,
    @InjectModel(FinalJoinedStudentRecord)
    private readonly joinedRecordModel: typeof FinalJoinedStudentRecord,
    @InjectModel(PostLockAmendment)
    private readonly amendmentModel: typeof PostLockAmendment,
    @InjectModel(ExamHandoffBatch)
    private readonly handoffBatchModel: typeof ExamHandoffBatch,
    private readonly collegesService: CollegesService,
    private readonly vacancyService: CollegeVacancyService,
    private readonly auditLogsService: AuditLogsService,
    private readonly sequelize: Sequelize,
  ) {}

  private async resolveCycle(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }): Promise<AdmissionCycle> {
    let cycle: AdmissionCycle | null = null;
    if (headers.admissionCycleId) {
      cycle = await this.cycleModel.findOne({ where: { publicId: headers.admissionCycleId } });
    }
    if (!cycle && headers.admissionTypeId) {
      const at = await this.typeModel.findOne({ where: { publicId: headers.admissionTypeId } });
      if (at) {
        cycle = await this.cycleModel.findOne({
          where: { admissionTypeId: at.id },
          order: [['isActive', 'DESC'], ['createdAt', 'DESC']],
        });
      }
    }
    if (!cycle) {
      cycle = await this.cycleModel.findOne({
        order: [['isActive', 'DESC'], ['createdAt', 'DESC']],
      });
    }
    if (!cycle) throw new BadRequestException('No active admission cycle configured.');
    return cycle;
  }

  // ── 1. Configured Final Central Allotment Close-Out & Vacancy Summary ─────
  async previewCentralCloseout(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);
    const rounds = await this.roundModel.findAll({
      where: { admissionCycleId: cycle.id },
      order: [['roundNumber', 'DESC']],
    });
    const latestRound = rounds[0] || null;

    const allotments = await this.allotmentModel.findAll({
      where: { admissionCycleId: cycle.id, isCurrent: true },
    });
    const confirmations = await this.confirmationModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [DefectMemo],
    });

    const summary = {
      cyclePublicId: cycle.publicId,
      cycleName: cycle.name,
      configuredFinalRound: latestRound
        ? {
            publicId: latestRound.publicId,
            roundNumber: latestRound.roundNumber,
            roundName: latestRound.roundName,
            status: latestRound.status,
          }
        : null,
      activeAllotments: allotments.length,
      acceptedAllotments: confirmations.filter(
        (c) => c.responseStatus === AllotmentResponseStatus.ACCEPTED,
      ).length,
      declinedOrExpired: confirmations.filter(
        (c) =>
          c.responseStatus === AllotmentResponseStatus.DECLINED ||
          c.responseStatus === AllotmentResponseStatus.EXPIRED,
      ).length,
      reportedAtCollege: confirmations.filter(
        (c) => c.reportingStatus === CollegeReportingStatus.REPORTED,
      ).length,
      paymentConfirmed: confirmations.filter(
        (c) => c.paymentStatus === AdmissionPaymentStatus.SUCCESS,
      ).length,
      paymentPending: confirmations.filter(
        (c) =>
          c.responseStatus === AllotmentResponseStatus.ACCEPTED &&
          c.paymentStatus !== AdmissionPaymentStatus.SUCCESS,
      ).length,
      documentsVerified: confirmations.filter(
        (c) => c.documentVerificationStatus === OverallDocumentVerificationStatus.VERIFIED,
      ).length,
      temporaryJoined: confirmations.filter(
        (c) => c.joiningStatus === JoiningStatus.TEMPORARILY_JOINED,
      ).length,
      permanentJoined: confirmations.filter(
        (c) => c.joiningStatus === JoiningStatus.PERMANENTLY_JOINED,
      ).length,
      cancelledOrNotJoined: confirmations.filter(
        (c) =>
          c.joiningStatus === JoiningStatus.JOINING_CANCELLED ||
          c.joiningStatus === JoiningStatus.NOT_JOINED,
      ).length,
      openBlockingDefects: confirmations.filter((c) =>
        (c.defectMemos || []).some(
          (d) =>
            d.isBlockingJoining &&
            d.status !== DefectMemoStatus.RESOLVED &&
            d.status !== DefectMemoStatus.CANCELLED,
        ),
      ).length,
      previewGeneratedAt: new Date().toISOString(),
    };

    const existingCloseouts = await this.closeoutModel.findAll({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
      limit: 5,
    });

    return {
      preview: summary,
      previousCloseouts: existingCloseouts.map((co) => ({
        publicId: co.publicId,
        closeoutReference: co.closeoutReference,
        versionNumber: co.versionNumber,
        status: co.status,
        closedAt: co.closedAt,
        reason: co.reason,
      })),
    };
  }

  async confirmCentralCloseout(
    dto: ConfirmCloseoutDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const { preview } = await this.previewCentralCloseout(headers);

    let roundId: number | null = null;
    if (dto.finalRoundPublicId) {
      const round = await this.roundModel.findOne({
        where: { publicId: dto.finalRoundPublicId, admissionCycleId: cycle.id },
      });
      if (!round) throw new NotFoundException('Specified allotment round not found.');
      roundId = round.id;
    }

    const latest = await this.closeoutModel.findOne({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });
    const nextVersion = latest ? latest.versionNumber + 1 : 1;
    const closeoutReference = `CLS-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.sequelize.transaction(async (transaction) => {
      if (latest && latest.status === CloseoutStatus.CONFIRMED) {
        latest.status = CloseoutStatus.SUPERSEDED;
        await latest.save({ transaction });
      }
      return this.closeoutModel.create(
        {
          closeoutReference,
          admissionTypeId: cycle.admissionTypeId,
          admissionCycleId: cycle.id,
          finalAllotmentRoundId: roundId,
          versionNumber: nextVersion,
          snapshotSummaryJson: preview as unknown as Record<string, unknown>,
          status: CloseoutStatus.CONFIRMED,
          closedBy: actor.id,
          closedAt: new Date(),
          reason: dto.reason.trim(),
        } as unknown as PostAllotmentCloseout,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CENTRAL_ALLOTMENT_CLOSEOUT_CONFIRM',
      module: 'post_allotment',
      resourceType: 'post_allotment_closeout',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { closeoutReference, versionNumber: nextVersion },
      meta,
    });

    return created;
  }

  // ── 2. College Quota-Based Admission Proposals & Section Approval ─────────
  async listQuotaProposals(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const cycle = await this.resolveCycle(headers);
    const where: Record<string, unknown> = { admissionCycleId: cycle.id };

    if (isCollegeScopedActor(actor)) {
      const assigned = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (assigned.length === 0) return [];
      where.collegeId = { [Op.in]: assigned };
    } else if (collegePublicId) {
      const col = await this.collegeModel.findOne({ where: { publicId: collegePublicId } });
      if (col) where.collegeId = col.id;
    }

    const rows = await this.quotaProposalModel.findAll({
      where,
      include: [
        { model: College },
        { model: Application, include: [StudentProfile] },
        { model: CollegeCourseOffering, include: [{ model: CollegeCourse, include: [Course] }] },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((p) => ({
      publicId: p.publicId,
      proposalReference: p.proposalReference,
      collegeName: p.college?.name || '—',
      programmeName: p.courseOffering?.collegeCourse?.course?.programmeName || '—',
      applicationPublicId: p.application?.publicId || null,
      applicationNumber: p.application?.applicationNumber || '—',
      studentName: p.application?.studentProfile?.fullName || '—',
      poolCode: p.poolCode,
      categoryCode: p.categoryCode,
      seatType: p.seatType,
      policyOrderReference: p.policyOrderReference,
      studentConsentRecorded: p.studentConsentRecorded,
      status: p.status,
      decisionRemarks: p.decisionRemarks,
      submittedAt: p.submittedAt,
      decidedAt: p.decidedAt,
    }));
  }

  async listActiveSpecialRoutes(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);
    const routes = await this.specialRouteModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: SpecialRouteStatus.ACTIVE,
      },
      order: [['createdAt', 'DESC']],
    });

    return routes.map((r) => ({
      publicId: r.publicId,
      routeCode: r.routeCode,
      routeName: r.routeName,
      routeCategory: r.routeCategory,
      policyOrderReference: r.policyOrderReference,
      seatPoolCode: r.seatPoolCode || r.routeCategory,
      isAdditionalOverIntake: r.isAdditionalOverIntake,
      responsibleSection: r.responsibleSection,
      status: r.status,
    }));
  }

  async searchQuotaCandidates(
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: { courseOfferingPublicId?: string; search?: string },
  ) {
    if (!query.courseOfferingPublicId) {
      return [];
    }

    const cycle = await this.resolveCycle(headers);
    const offering = await this.offeringModel.findOne({
      where: { publicId: query.courseOfferingPublicId },
      include: [CollegeCourse],
    });
    if (!offering?.collegeCourse) {
      return [];
    }

    // 1. Exclude students who are ALREADY permanently joined, spot-allocated, or have an active quota proposal
    const [permJoined, activeSpots, activeQuotas] = await Promise.all([
      this.confirmationModel.findAll({
        where: {
          admissionCycleId: cycle.id,
          joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
        },
        attributes: ['applicationId'],
      }),
      this.spotAllocationModel.findAll({
        where: {
          admissionCycleId: cycle.id,
          status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
        },
        attributes: ['applicationId'],
      }),
      this.quotaProposalModel.findAll({
        where: {
          admissionCycleId: cycle.id,
          status: { [Op.in]: [QuotaProposalStatus.SUBMITTED, QuotaProposalStatus.APPROVED] },
        },
        attributes: ['applicationId'],
      }),
    ]);

    const excludedAppIds = new Set<number>([
      ...permJoined.map((c) => c.applicationId),
      ...activeSpots.map((s) => s.applicationId),
      ...activeQuotas.map((q) => q.applicationId),
    ]);

    // 2. Load ONLY eligible ranked students for the selected course (published rank list entries)
    const rankLists = await this.rankListModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        courseId: offering.collegeCourse.courseId,
        isCurrent: true,
        status: RankListStatus.PUBLISHED,
      },
      attributes: ['id'],
    });

    if (rankLists.length === 0) {
      return [];
    }

    const entries = await this.rankListEntryModel.findAll({
      where: {
        rankListId: { [Op.in]: rankLists.map((r) => r.id) },
      },
      include: [
        {
          model: Application,
          include: [{ model: StudentProfile, attributes: ['fullName'] }],
        },
      ],
      order: [['rankPosition', 'ASC']],
      limit: 500,
    });

    // Deduplicate by applicationId (keep best rank)
    const seenAppIds = new Set<number>();
    const q = (query.search || '').trim().toLowerCase();
    const results: Array<{
      applicationPublicId: string;
      applicationNumber: string;
      studentName: string;
      rankPosition: number;
      finalScore: string;
      categoryClaimCode: string | null;
    }> = [];

    for (const e of entries) {
      if (!e.application || excludedAppIds.has(e.applicationId) || seenAppIds.has(e.applicationId)) {
        continue;
      }
      seenAppIds.add(e.applicationId);

      const appNo = e.application.applicationNumber || '—';
      const fullName = e.application.studentProfile?.fullName || '—';
      if (q && !appNo.toLowerCase().includes(q) && !fullName.toLowerCase().includes(q)) {
        continue;
      }

      results.push({
        applicationPublicId: e.application.publicId,
        applicationNumber: appNo,
        studentName: fullName,
        rankPosition: e.rankPosition,
        finalScore: e.finalIndexSnapshot,
        categoryClaimCode:
          (e.categoryClaimSnapshot as { categoryCode?: string } | null)?.categoryCode || null,
      });

      if (results.length >= 100) break;
    }

    return results;
  }

  async getQuotaCandidateDossier(applicationPublicId: string) {
    const app = await this.applicationModel.findOne({
      where: { publicId: applicationPublicId },
      include: [
        {
          model: StudentProfile,
          include: [{ model: User, attributes: ['email', 'mobile'] }],
        },
        {
          model: ApplicationAcademicRecord,
          include: [
            { model: EducationBoard, attributes: ['boardName', 'boardCode'] },
            { model: AcademicStream, attributes: ['streamName'] },
            { model: ApplicationSubjectMark },
          ],
        },
        { model: ApplicationClaim },
        { model: ApplicationDocument },
      ],
    });
    if (!app) throw new NotFoundException('Candidate application not found.');

    const profile = app.studentProfile;
    const academic = app.academicRecord;
    const docs = (app.documents || []).filter(
      (d) => d.documentStatus === ApplicationDocumentStatus.UPLOADED,
    );

    return {
      student: {
        applicationPublicId: app.publicId,
        applicationNumber: app.applicationNumber,
        applicationStatus: app.status,
        fullName: profile?.fullName || '—',
        dateOfBirth: profile?.dateOfBirth || null,
        gender: profile?.gender || null,
        nationality: profile?.nationality || null,
        guardianName: profile?.guardianName || null,
        guardianMobile: profile?.guardianMobile || null,
        email: profile?.user?.email || null,
        mobile: profile?.user?.mobile || null,
      },
      academic: academic
        ? {
            boardName: academic.board?.boardName || '—',
            streamName: academic.stream?.streamName || '—',
            qualifyingExamName: academic.qualifyingExamName,
            registerNumber: academic.registerNumber,
            passingYear: academic.passingYear,
            resultStatus: academic.resultStatus,
            attemptCount: academic.attemptCount ?? 1,
            totalObtainedMarks: academic.totalObtainedMarks,
            totalMaximumMarks: academic.totalMaximumMarks,
            subjects: (academic.subjectMarks || []).map((sm) => ({
              subjectName: sm.subjectNameSnapshot || 'Subject',
              obtainedMarks: sm.obtainedMarks,
              maximumMarks: String(sm.maximumMarksSnapshot),
            })),
          }
        : null,
      claims: (app.claims || []).map((c) => ({
        publicId: c.publicId,
        claimType: c.claimType,
        claimCode: c.claimCode,
        certificateNumber: c.certificateNumber,
        issuingAuthority: c.issuingAuthority,
        status: c.status,
      })),
      documents: docs.map((d) => ({
        publicId: d.publicId,
        documentCode: d.documentCode,
        originalFileName: d.originalFileName,
        mimeType: d.mimeType,
        fileSizeBytes: d.fileSizeBytes,
        uploadedAt: d.uploadedAt,
      })),
    };
  }

  async createQuotaProposal(
    dto: CreateQuotaProposalDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    if (!dto.studentConsentRecorded) {
      throw new BadRequestException(
        'Student consent must be recorded before proposing a college quota admission.',
      );
    }
    const cycle = await this.resolveCycle(headers);

    const offering = await this.offeringModel.findOne({
      where: { publicId: dto.courseOfferingPublicId },
      include: [CollegeCourse],
    });
    if (!offering || !offering.collegeCourse) {
      throw new NotFoundException('Course offering not found.');
    }
    const collegeId = offering.collegeCourse.collegeId;
    await this.collegesService.assertCollegeAccess(actor, collegeId);

    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
    });
    if (!app) throw new NotFoundException('Candidate application not found.');

    const existingPerm = await this.confirmationModel.findOne({
      where: {
        applicationId: app.id,
        admissionCycleId: cycle.id,
        joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
      },
    });
    if (existingPerm) {
      throw new ConflictException(
        'Candidate already holds a permanent admission in this cycle.',
      );
    }

    const existingSpot = await this.spotAllocationModel.findOne({
      where: {
        applicationId: app.id,
        admissionCycleId: cycle.id,
        status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
      },
    });
    if (existingSpot) {
      throw new ConflictException(
        `Candidate already holds a spot admission allocation (${existingSpot.allocationReference}).`,
      );
    }

    const dupProposal = await this.quotaProposalModel.findOne({
      where: {
        applicationId: app.id,
        admissionCycleId: cycle.id,
        status: { [Op.in]: [QuotaProposalStatus.SUBMITTED, QuotaProposalStatus.APPROVED] },
      },
    });
    if (dupProposal) {
      throw new ConflictException(
        `Candidate already has an active quota proposal (${dupProposal.proposalReference}).`,
      );
    }

    const vacancies = await this.vacancyService.computeCollegeVacancies({
      collegeId,
      admissionCycleId: cycle.id,
      courseOfferingId: offering.id,
    });
    const matrixSummary = vacancies[0];
    if (!matrixSummary) {
      throw new BadRequestException('No approved Level 6 seat matrix found for this offering.');
    }

    const reqPoolCode = dto.poolCode.trim().toUpperCase();
    const categoryCode = (dto.categoryCode || reqPoolCode).trim().toUpperCase();

    const expandQuotaAliases = (code: string): string[] => {
      const c = code.trim().toUpperCase();
      if (c === 'SPORTS' || c === 'ADD_SPORTS') return ['SPORTS', 'ADD_SPORTS'];
      if (c === 'COMMUNITY' || c === 'COMMUNITY_MINORITY') {
        return ['COMMUNITY', 'COMMUNITY_MINORITY'];
      }
      if (c === 'MANAGEMENT') return ['MANAGEMENT'];
      if (c === 'DISABILITY' || c === 'PWBD' || c === 'ADD_PWBD') {
        return ['DISABILITY', 'PWBD', 'ADD_PWBD'];
      }
      if (c === 'ISLAND_REMOTE' || c === 'ISLAND_NOMINEE' || c === 'ADD_ISLAND') {
        return ['ISLAND_REMOTE', 'ISLAND_NOMINEE', 'ADD_ISLAND'];
      }
      if (c === 'EWS' || c === 'ADD_EWS') return ['EWS', 'ADD_EWS'];
      if (c === 'TRANSGENDER' || c === 'ADD_TRANSGENDER') {
        return ['TRANSGENDER', 'ADD_TRANSGENDER'];
      }
      return [c];
    };

    const reqAliases = new Set([
      ...expandQuotaAliases(reqPoolCode),
      ...expandQuotaAliases(categoryCode),
    ]);

    // Enforce Super Admin's Active Special Routes (/section-administration?tab=special-routes)
    const activeRoutes = await this.specialRouteModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        status: SpecialRouteStatus.ACTIVE,
      },
    });
    const matchedActiveRoute = activeRoutes.find((r) => {
      const cat = String(r.routeCategory || '').toUpperCase();
      const pool = String(r.seatPoolCode || '').toUpperCase();
      const code = String(r.routeCode || '').toUpperCase();
      const routeAliases = [
        ...expandQuotaAliases(cat),
        ...(pool ? expandQuotaAliases(pool) : []),
        code,
      ];
      return routeAliases.some((a) => reqAliases.has(a));
    });

    if (!matchedActiveRoute) {
      throw new BadRequestException(
        `Quota route '${reqPoolCode}' is not currently ACTIVE. Super Admin must activate it in Section Administration -> Special Routes first.`,
      );
    }

    const activeRouteCat = String(matchedActiveRoute.routeCategory || '').toUpperCase();
    const activeRoutePool = String(matchedActiveRoute.seatPoolCode || '').toUpperCase();
    const allMatchAliases = new Set([
      ...reqAliases,
      ...expandQuotaAliases(activeRouteCat),
      ...(activeRoutePool ? expandQuotaAliases(activeRoutePool) : []),
    ]);

    const matchedPool = matrixSummary.pools.find((p) => {
      const pPool = p.poolCode.toUpperCase();
      const pCat = p.categoryCode.toUpperCase();
      return allMatchAliases.has(pPool) || allMatchAliases.has(pCat);
    });

    // Strict Seat Matrix Enforcement for ALL quotas (Sports, Management, Community, etc.):
    // College can only apply if the course's approved Seat Matrix has seats > 0 for this quota pool.
    if (!matchedPool || matchedPool.approvedSeats <= 0) {
      throw new ConflictException(
        `This college/course does not have approved '${reqPoolCode}' quota seats in its Seat Matrix.`,
      );
    }

    const existingActiveQuotaCount = await this.quotaProposalModel.count({
      where: {
        admissionCycleId: cycle.id,
        collegeId,
        courseOfferingId: offering.id,
        poolCode: matchedPool.poolCode,
        status: { [Op.in]: [QuotaProposalStatus.SUBMITTED, QuotaProposalStatus.APPROVED] },
      },
    });

    const effectiveRemaining = matchedPool.vacancy - existingActiveQuotaCount;
    if (effectiveRemaining <= 0) {
      throw new ConflictException(
        `No remaining Seat Matrix vacancy in '${matchedPool.poolCode}' (${matchedPool.approvedSeats} approved, ${existingActiveQuotaCount} proposed/approved).`,
      );
    }

    const finalPoolCode = matchedPool.poolCode;
    const finalCategoryCode = matchedPool.categoryCode;
    const finalSeatType = matchedPool.seatType;

    const proposalReference = `QTA-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.quotaProposalModel.create({
      proposalReference,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      collegeId,
      courseOfferingId: offering.id,
      seatMatrixId: matrixSummary.seatMatrixId,
      applicationId: app.id,
      poolCode: finalPoolCode,
      categoryCode: finalCategoryCode,
      seatType: finalSeatType,
      policyOrderReference:
        dto.policyOrderReference?.trim() || matchedActiveRoute.policyOrderReference,
      studentConsentRecorded: true,
      evidenceReference: dto.evidenceReference?.trim() || null,
      status: QuotaProposalStatus.SUBMITTED,
      proposedBy: actor.id,
      submittedAt: new Date(),
    } as unknown as CollegeQuotaProposal);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_QUOTA_PROPOSAL_SUBMIT',
      module: 'post_allotment',
      resourceType: 'college_quota_proposal',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { proposalReference, poolCode: created.poolCode },
      meta,
    });

    return created;
  }

  async decideQuotaProposal(
    proposalPublicId: string,
    dto: DecideQuotaProposalDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException(
        'Only University Administration / Section Staff can approve or reject quota proposals.',
      );
    }
    const proposal = await this.quotaProposalModel.findOne({
      where: { publicId: proposalPublicId },
    });
    if (!proposal) throw new NotFoundException('Quota proposal not found.');
    if (proposal.status !== QuotaProposalStatus.SUBMITTED) {
      throw new ConflictException(`Proposal is already '${proposal.status}'.`);
    }

    await this.sequelize.transaction(async (transaction) => {
      if (dto.action === 'APPROVE') {
        const vacancies = await this.vacancyService.computeCollegeVacancies({
          collegeId: proposal.collegeId,
          admissionCycleId: proposal.admissionCycleId,
          courseOfferingId: proposal.courseOfferingId,
          transaction,
          lockMatrix: true,
        });
        const activeRoutes = await this.specialRouteModel.findAll({
          where: {
            admissionCycleId: proposal.admissionCycleId,
            status: SpecialRouteStatus.ACTIVE,
          },
          transaction,
        });
        const hasActiveRoute = activeRoutes.some((r) => {
          const cat = String(r.routeCategory || '').toUpperCase();
          const pCode = String(r.seatPoolCode || '').toUpperCase();
          const propPool = proposal.poolCode.toUpperCase();
          const propCat = proposal.categoryCode.toUpperCase();
          return cat === propPool || cat === propCat || (pCode && pCode === propPool);
        });
        const pool = vacancies[0]?.pools.find(
          (p) =>
            p.poolCode.toUpperCase() === proposal.poolCode.toUpperCase() ||
            p.categoryCode.toUpperCase() === proposal.categoryCode.toUpperCase(),
        );
        const isSportsProposal = proposal.poolCode.toUpperCase() === 'SPORTS';

        if (!pool && !isSportsProposal) {
          throw new ConflictException(
            `Cannot approve quota proposal: '${proposal.poolCode}' is not in this course's Level 6 Seat Matrix.`,
          );
        }

        const alreadyApprovedCount = await this.quotaProposalModel.count({
          where: {
            admissionCycleId: proposal.admissionCycleId,
            collegeId: proposal.collegeId,
            courseOfferingId: proposal.courseOfferingId,
            poolCode: proposal.poolCode,
            status: QuotaProposalStatus.APPROVED,
          },
          transaction,
        });

        if (pool) {
          if (pool.vacancy - alreadyApprovedCount <= 0) {
            throw new ConflictException(
              `Cannot approve quota proposal: no remaining Seat Matrix vacancy in '${pool.poolCode}' (${pool.approvedSeats} approved).`,
            );
          }
        } else if (isSportsProposal) {
          const SPORTS_PER_COURSE_LIMIT = 2;
          if (!hasActiveRoute) {
            throw new ConflictException(
              'Cannot approve Sports Quota proposal: Sports Special Route is not active.',
            );
          }
          if (alreadyApprovedCount >= SPORTS_PER_COURSE_LIMIT) {
            throw new ConflictException(
              `Cannot approve Sports Quota proposal: maximum ${SPORTS_PER_COURSE_LIMIT} Sports seats per course already filled.`,
            );
          }
        }
        proposal.status = QuotaProposalStatus.APPROVED;
      } else {
        proposal.status = QuotaProposalStatus.REJECTED;
      }
      proposal.decidedBy = actor.id;
      proposal.decidedAt = new Date();
      proposal.decisionRemarks = dto.remarks.trim();
      await proposal.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `COLLEGE_QUOTA_PROPOSAL_${proposal.status}`,
      module: 'post_allotment',
      resourceType: 'college_quota_proposal',
      resourcePublicId: proposal.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { proposalReference: proposal.proposalReference, status: proposal.status },
      meta,
    });

    return proposal;
  }

  // ── 3. Final College Admission Register Submission & Section Review ───────
  async getCollegeRegisterPreview(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    requestedCollegePublicId?: string,
  ) {
    const cycle = await this.resolveCycle(headers);
    let collegeId: number;
    if (isCollegeScopedActor(actor)) {
      const assigned = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (assigned.length === 0) throw new ForbiddenException('No college assigned.');
      collegeId = assigned[0];
    } else if (requestedCollegePublicId) {
      const col = await this.collegeModel.findOne({ where: { publicId: requestedCollegePublicId } });
      if (!col) throw new NotFoundException('College not found.');
      collegeId = col.id;
    } else {
      throw new BadRequestException('collegePublicId is required.');
    }

    const college = await this.collegeModel.findByPk(collegeId);
    const confirmations = await this.confirmationModel.findAll({
      where: { admissionCycleId: cycle.id, collegeId },
      include: [
        DefectMemo,
        { model: Application, include: [{ model: StudentProfile, attributes: ['fullName'] }] },
        {
          model: StudentAllotment,
          include: [
            {
              model: CollegeCourseOffering,
              include: [{ model: CollegeCourse, include: [Course] }],
            },
          ],
        },
      ],
    });
    const approvedQuotaRows = await this.quotaProposalModel.findAll({
      where: { admissionCycleId: cycle.id, collegeId, status: QuotaProposalStatus.APPROVED },
      include: [
        { model: Application, include: [{ model: StudentProfile, attributes: ['fullName'] }] },
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [Course] }],
        },
      ],
    });
    const spotRows = await this.spotAllocationModel.findAll({
      where: {
        admissionCycleId: cycle.id,
        collegeId,
        status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
      },
      include: [
        { model: Application, include: [{ model: StudentProfile, attributes: ['fullName'] }] },
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [Course] }],
        },
      ],
    });
    const approvedQuotas = approvedQuotaRows.length;
    const spotAllocations = spotRows.length;
    const vacancies = await this.vacancyService.computeCollegeVacancies({
      collegeId,
      admissionCycleId: cycle.id,
    });

    const spotConfirmationIds = new Set(
      spotRows
        .map((s) => s.admissionConfirmationId)
        .filter((id): id is number => Boolean(id)),
    );

    const admittedStudents: Array<{
      recordKey: string;
      applicationNumber: string;
      studentName: string;
      programmeCode: string;
      programmeName: string;
      admissionSource: 'ALLOTMENT' | 'SPOT' | 'QUOTA';
      quotaOrPool: string;
      joiningStatus: string;
      admittedAt: string | null;
    }> = [];

    for (const c of confirmations) {
      if (
        c.joiningStatus !== JoiningStatus.PERMANENTLY_JOINED &&
        c.joiningStatus !== JoiningStatus.TEMPORARILY_JOINED
      ) {
        continue;
      }
      if (spotConfirmationIds.has(c.id)) continue;
      const course = c.studentAllotment?.offering?.collegeCourse?.course;
      admittedStudents.push({
        recordKey: `ALLOTMENT-${c.publicId}`,
        applicationNumber: c.application?.applicationNumber || '—',
        studentName: c.application?.studentProfile?.fullName || '—',
        programmeCode: course?.programmeCode || '—',
        programmeName: course?.programmeName || '—',
        admissionSource: 'ALLOTMENT',
        quotaOrPool: c.studentAllotment?.categoryCode || c.studentAllotment?.poolCode || 'OPEN',
        joiningStatus: c.joiningStatus,
        admittedAt: c.updatedAt ? new Date(c.updatedAt).toISOString() : null,
      });
    }

    for (const s of spotRows) {
      const course = s.courseOffering?.collegeCourse?.course;
      admittedStudents.push({
        recordKey: `SPOT-${s.publicId}`,
        applicationNumber: s.application?.applicationNumber || '—',
        studentName: s.application?.studentProfile?.fullName || '—',
        programmeCode: course?.programmeCode || '—',
        programmeName: course?.programmeName || '—',
        admissionSource: 'SPOT',
        quotaOrPool: s.categoryCode || s.poolCode || 'SPOT',
        joiningStatus: s.status,
        admittedAt: s.allocatedAt ? new Date(s.allocatedAt).toISOString() : null,
      });
    }

    for (const q of approvedQuotaRows) {
      const course = q.courseOffering?.collegeCourse?.course;
      admittedStudents.push({
        recordKey: `QUOTA-${q.publicId}`,
        applicationNumber: q.application?.applicationNumber || '—',
        studentName: q.application?.studentProfile?.fullName || '—',
        programmeCode: course?.programmeCode || '—',
        programmeName: course?.programmeName || '—',
        admissionSource: 'QUOTA',
        quotaOrPool: q.poolCode || q.categoryCode || 'QUOTA',
        joiningStatus: 'QUOTA_APPROVED',
        admittedAt: q.decidedAt
          ? new Date(q.decidedAt).toISOString()
          : q.submittedAt
            ? new Date(q.submittedAt).toISOString()
            : null,
      });
    }

    const pendingPayment = confirmations.filter(
      (c) =>
        c.responseStatus === AllotmentResponseStatus.ACCEPTED &&
        c.paymentStatus !== AdmissionPaymentStatus.SUCCESS,
    ).length;
    const unverifiedDocs = confirmations.filter(
      (c) =>
        c.reportingStatus === CollegeReportingStatus.REPORTED &&
        c.documentVerificationStatus !== OverallDocumentVerificationStatus.VERIFIED,
    ).length;
    const openBlockingDefects = confirmations.filter((c) =>
      (c.defectMemos || []).some(
        (d) =>
          d.isBlockingJoining &&
          d.status !== DefectMemoStatus.RESOLVED &&
          d.status !== DefectMemoStatus.CANCELLED,
      ),
    ).length;

    return {
      college: college
        ? { publicId: college.publicId, collegeCode: college.collegeCode, name: college.name }
        : null,
      snapshot: {
        sanctionedIntakeTotal: vacancies.reduce((s, v) => s + v.sanctionedIntake, 0),
        additionalSeatTotal: vacancies.reduce((s, v) => s + v.additionalSeatTotal, 0),
        remainingVacancyTotal: vacancies.reduce((s, v) => s + v.totalVacancy, 0),
        centralAllotmentRecords: confirmations.length,
        approvedQuotaAdmissions: approvedQuotas,
        spotAdmissions: spotAllocations,
        temporaryJoined: confirmations.filter(
          (c) => c.joiningStatus === JoiningStatus.TEMPORARILY_JOINED,
        ).length,
        permanentJoined: confirmations.filter(
          (c) => c.joiningStatus === JoiningStatus.PERMANENTLY_JOINED,
        ).length,
        cancelledOrNotJoined: confirmations.filter(
          (c) =>
            c.joiningStatus === JoiningStatus.JOINING_CANCELLED ||
            c.joiningStatus === JoiningStatus.NOT_JOINED,
        ).length,
        pendingPaymentCount: pendingPayment,
        unverifiedDocsCount: unverifiedDocs,
        openBlockingDefectsCount: openBlockingDefects,
      },
      discrepancyCount: pendingPayment + unverifiedDocs + openBlockingDefects,
      admittedStudents,
      generatedAt: new Date().toISOString(),
    };
  }

  async submitFinalCollegeRegister(
    dto: SubmitFinalCollegeRegisterDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      const [settingRows] = (await this.sequelize.query(
        "SELECT `value` FROM system_settings WHERE `key` = 'final_admitted_verification_open' LIMIT 1",
      )) as [Array<{ value: string }>, unknown];
      if (settingRows[0] && String(settingRows[0].value).toLowerCase() === 'false') {
        throw new ForbiddenException(
          'Final Admitted Students Verification is currently CLOSED by University Administration.',
        );
      }
    }

    const cycle = await this.resolveCycle(headers);
    const preview = await this.getCollegeRegisterPreview(actor, headers);
    if (!preview.college) throw new ForbiddenException('No college assigned.');

    const college = await this.collegeModel.findOne({
      where: { publicId: preview.college.publicId },
    });
    if (!college) throw new NotFoundException('College not found.');

    const latest = await this.collegeSubmissionModel.findOne({
      where: { admissionCycleId: cycle.id, collegeId: college.id },
      order: [['versionNumber', 'DESC']],
    });
    const nextVersion = latest ? latest.versionNumber + 1 : 1;
    const submissionReference = `FCR-${college.collegeCode}-V${nextVersion}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.collegeSubmissionModel.create({
      submissionReference,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      collegeId: college.id,
      versionNumber: nextVersion,
      reconciliationSnapshotJson: preview.snapshot,
      discrepancyCount: preview.discrepancyCount,
      status: FinalCollegeSubmissionStatus.SUBMITTED,
      submittedBy: actor.id,
      submittedAt: new Date(),
      reviewRemarks: dto.remarks?.trim() || null,
    } as unknown as FinalCollegeSubmission);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_FINAL_REGISTER_SUBMIT',
      module: 'post_allotment',
      resourceType: 'final_college_submission',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { submissionReference, versionNumber: nextVersion, discrepancyCount: created.discrepancyCount },
      meta,
    });

    return created;
  }

  async listFinalCollegeSubmissions(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
  ) {
    const cycle = await this.resolveCycle(headers);
    const where: Record<string, unknown> = { admissionCycleId: cycle.id };
    if (isCollegeScopedActor(actor)) {
      const assigned = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (assigned.length === 0) return [];
      where.collegeId = { [Op.in]: assigned };
    }

    const rows = await this.collegeSubmissionModel.findAll({
      where,
      include: [College],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((s) => ({
      publicId: s.publicId,
      submissionReference: s.submissionReference,
      collegeName: s.college?.name || '—',
      collegeCode: s.college?.collegeCode || '—',
      versionNumber: s.versionNumber,
      discrepancyCount: s.discrepancyCount,
      status: s.status,
      reconciliationSnapshot: s.reconciliationSnapshotJson,
      submittedAt: s.submittedAt,
      reviewedAt: s.reviewedAt,
      reviewRemarks: s.reviewRemarks,
    }));
  }

  async reviewFinalCollegeSubmission(
    submissionPublicId: string,
    dto: ReviewFinalCollegeRegisterDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException('Only Section / University Admin can review college registers.');
    }
    const sub = await this.collegeSubmissionModel.findOne({
      where: { publicId: submissionPublicId },
    });
    if (!sub) throw new NotFoundException('College submission not found.');

    sub.status =
      dto.decision === 'SECTION_APPROVED'
        ? FinalCollegeSubmissionStatus.SECTION_APPROVED
        : FinalCollegeSubmissionStatus.RETURNED_WITH_DISCREPANCIES;
    sub.reviewedBy = actor.id;
    sub.reviewedAt = new Date();
    sub.reviewRemarks = dto.remarks.trim();
    await sub.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `COLLEGE_FINAL_REGISTER_${sub.status}`,
      module: 'post_allotment',
      resourceType: 'final_college_submission',
      resourcePublicId: sub.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { submissionReference: sub.submissionReference, status: sub.status },
      meta,
    });

    return sub;
  }

  // ── 4. Final Joined-Student Reconciliation, Dataset Lock & Exam Hand-Off ──
  async reconcileFinalJoinedStudents(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);

    const confirmations = await this.confirmationModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [
        { model: Application, include: [StudentProfile] },
        { model: College },
        {
          model: StudentAllotment,
          include: [{ model: CollegeCourseOffering, include: [{ model: CollegeCourse, include: [Course] }] }],
        },
        { model: DefectMemo },
      ],
    });

    const seenPermAppIds = new Set<number>();
    const included: Array<Record<string, unknown>> = [];
    const held: Array<Record<string, unknown>> = [];
    const excluded: Array<Record<string, unknown>> = [];

    for (const conf of confirmations) {
      const app = conf.application;
      const profile = app?.studentProfile;
      const offering = conf.studentAllotment?.offering;
      const course = offering?.collegeCourse?.course;

      const openBlockingDefects = (conf.defectMemos || []).filter(
        (d) =>
          d.isBlockingJoining &&
          d.status !== DefectMemoStatus.RESOLVED &&
          d.status !== DefectMemoStatus.CANCELLED,
      );

      const basePayload = {
        applicationId: conf.applicationId,
        collegeId: conf.collegeId,
        courseOfferingId: conf.studentAllotment?.courseOfferingId || null,
        applicationNumber: app?.applicationNumber || '—',
        studentName: profile?.fullName || '—',
        dateOfBirth: profile?.dateOfBirth || null,
        gender: profile?.gender || null,
        guardianName: profile?.guardianName || null,
        collegeCode: conf.college?.collegeCode || '—',
        collegeName: conf.college?.name || '—',
        programmeCode: course?.programmeCode || '—',
        programmeName: course?.programmeName || '—',
        admissionSource: FinalAdmissionSource.CENTRAL_ALLOTMENT,
        poolCode: conf.studentAllotment?.poolCode || 'OPEN',
        categoryCode: conf.studentAllotment?.categoryCode || 'OPEN',
        joiningStatus: conf.joiningStatus,
        paymentStatus: conf.paymentStatus,
        documentVerificationStatus: conf.documentVerificationStatus,
        confirmationPublicId: conf.publicId,
      };

      if (
        conf.responseStatus === AllotmentResponseStatus.DECLINED ||
        conf.responseStatus === AllotmentResponseStatus.EXPIRED ||
        conf.joiningStatus === JoiningStatus.JOINING_CANCELLED ||
        conf.joiningStatus === JoiningStatus.NOT_JOINED
      ) {
        excluded.push({
          ...basePayload,
          bucket: ReconciliationBucket.EXCLUDED,
          reason: `Admission not joined / cancelled (${conf.responseStatus} / ${conf.joiningStatus}).`,
        });
        continue;
      }

      const holdReasons: string[] = [];
      if (conf.joiningStatus !== JoiningStatus.PERMANENTLY_JOINED) {
        holdReasons.push(`Temporary joining only (${conf.joiningStatus}) — not permanently confirmed.`);
      }
      if (conf.documentVerificationStatus !== OverallDocumentVerificationStatus.VERIFIED) {
        holdReasons.push(`Original document verification incomplete (${conf.documentVerificationStatus}).`);
      }
      if (openBlockingDefects.length > 0) {
        holdReasons.push(`${openBlockingDefects.length} unresolved blocking defect memo(s).`);
      }
      if (!profile?.fullName || !course?.programmeCode) {
        holdReasons.push('Missing mandatory student identity or programme mapping.');
      }
      if (seenPermAppIds.has(conf.applicationId)) {
        holdReasons.push('Duplicate active admission detected for same application.');
      }

      if (holdReasons.length > 0) {
        held.push({
          ...basePayload,
          bucket: ReconciliationBucket.HELD,
          reason: holdReasons.join(' '),
        });
      } else {
        seenPermAppIds.add(conf.applicationId);
        included.push({
          ...basePayload,
          bucket: ReconciliationBucket.INCLUDED_EXAM_READY,
          reason: 'All permanent joining, document, and non-duplication checks passed.',
        });
      }
    }

    return {
      admissionCyclePublicId: cycle.publicId,
      cycleName: cycle.name,
      counts: {
        includedExamReady: included.length,
        held: held.length,
        excluded: excluded.length,
      },
      included,
      held,
      excluded,
      generatedAt: new Date().toISOString(),
    };
  }

  async generateFinalDatasetSnapshot(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const recon = await this.reconcileFinalJoinedStudents(headers);

    const latest = await this.datasetModel.findOne({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });
    const nextVersion = latest ? latest.versionNumber + 1 : 1;
    const datasetCode = `KU-FINAL-${cycle.id}-V${nextVersion}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const dataset = await this.sequelize.transaction(async (transaction) => {
      const created = await this.datasetModel.create(
        {
          datasetCode,
          admissionTypeId: cycle.admissionTypeId,
          admissionCycleId: cycle.id,
          versionNumber: nextVersion,
          includedCount: recon.counts.includedExamReady,
          heldCount: recon.counts.held,
          excludedCount: recon.counts.excluded,
          status: FinalDatasetStatus.DRAFT_SNAPSHOT,
          generatedBy: actor.id,
          generatedAt: new Date(),
        } as unknown as FinalAdmissionDataset,
        { transaction },
      );

      const allRecords = [...recon.included, ...recon.held, ...recon.excluded];
      if (allRecords.length > 0) {
        await this.joinedRecordModel.bulkCreate(
          allRecords.map((r) => ({
            datasetId: created.id,
            applicationId: r.applicationId as number,
            collegeId: r.collegeId as number,
            courseOfferingId: (r.courseOfferingId as number | null) || null,
            admissionSource: r.admissionSource as FinalAdmissionSource,
            reconciliationBucket: r.bucket as ReconciliationBucket,
            reasonText: (r.reason as string) || null,
            examPayloadJson: {
              datasetCode,
              datasetVersion: nextVersion,
              applicationNumber: r.applicationNumber,
              studentName: r.studentName,
              dateOfBirth: r.dateOfBirth,
              gender: r.gender,
              guardianName: r.guardianName,
              collegeCode: r.collegeCode,
              collegeName: r.collegeName,
              programmeCode: r.programmeCode,
              programmeName: r.programmeName,
              admissionSource: r.admissionSource,
              poolCode: r.poolCode,
              categoryCode: r.categoryCode,
              confirmationPublicId: r.confirmationPublicId,
            },
          })) as unknown as FinalJoinedStudentRecord[],
          { transaction },
        );
      }
      return created;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'FINAL_DATASET_SNAPSHOT_GENERATE',
      module: 'post_allotment',
      resourceType: 'final_admission_dataset',
      resourcePublicId: dataset.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { datasetCode, versionNumber: nextVersion, includedCount: dataset.includedCount },
      meta,
    });

    return dataset;
  }

  async listFinalDatasets(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);
    return this.datasetModel.findAll({
      where: { admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });
  }

  async approveFinalDataset(
    datasetPublicId: string,
    dto: ApproveOrLockDatasetDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const ds = await this.datasetModel.findOne({ where: { publicId: datasetPublicId } });
    if (!ds) throw new NotFoundException('Final admission dataset not found.');
    if (ds.status === FinalDatasetStatus.LOCKED) {
      throw new ConflictException('Dataset is already locked and immutable.');
    }
    ds.status = FinalDatasetStatus.APPROVED;
    ds.approvedBy = actor.id;
    ds.approvedAt = new Date();
    ds.approvalReference = dto.approvalReference.trim();
    ds.remarks = dto.remarks?.trim() || null;
    await ds.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'FINAL_DATASET_APPROVE',
      module: 'post_allotment',
      resourceType: 'final_admission_dataset',
      resourcePublicId: ds.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { datasetCode: ds.datasetCode, approvalReference: ds.approvalReference },
      meta,
    });

    return ds;
  }

  async lockFinalDataset(
    datasetPublicId: string,
    dto: ApproveOrLockDatasetDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const ds = await this.datasetModel.findOne({ where: { publicId: datasetPublicId } });
    if (!ds) throw new NotFoundException('Final admission dataset not found.');
    if (ds.status === FinalDatasetStatus.LOCKED) {
      return ds;
    }
    if (ds.status !== FinalDatasetStatus.APPROVED) {
      throw new BadRequestException(
        'Dataset must be APPROVED before it can be permanently LOCKED.',
      );
    }
    ds.status = FinalDatasetStatus.LOCKED;
    ds.lockedBy = actor.id;
    ds.lockedAt = new Date();
    ds.approvalReference = dto.approvalReference.trim();
    if (dto.remarks) ds.remarks = dto.remarks.trim();
    await ds.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'FINAL_DATASET_LOCK',
      module: 'post_allotment',
      resourceType: 'final_admission_dataset',
      resourcePublicId: ds.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { datasetCode: ds.datasetCode, lockedAt: ds.lockedAt },
      meta,
    });

    return ds;
  }

  // ── 5. Controlled Post-Lock Amendments (Maker-Checker) ────────────────────
  async createPostLockAmendment(
    datasetPublicId: string,
    dto: CreatePostLockAmendmentDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const ds = await this.datasetModel.findOne({ where: { publicId: datasetPublicId } });
    if (!ds) throw new NotFoundException('Final dataset not found.');
    if (ds.status !== FinalDatasetStatus.LOCKED) {
      throw new BadRequestException(
        'Post-lock amendments apply only to LOCKED datasets.',
      );
    }
    const record = await this.joinedRecordModel.findOne({
      where: { publicId: dto.joinedRecordPublicId, datasetId: ds.id },
    });
    if (!record) throw new NotFoundException('Joined student record not found in this dataset.');

    const oldValue = String(record.examPayloadJson?.[dto.fieldName] ?? '');
    const amendmentReference = `AMD-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.amendmentModel.create({
      amendmentReference,
      datasetId: ds.id,
      joinedRecordId: record.id,
      fieldName: dto.fieldName.trim(),
      oldValue,
      newValue: dto.newValue.trim(),
      reason: dto.reason.trim(),
      status: PostLockAmendmentStatus.PENDING_APPROVAL,
      requestedBy: actor.id,
    } as unknown as PostLockAmendment);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'POST_LOCK_AMENDMENT_REQUEST',
      module: 'post_allotment',
      resourceType: 'post_lock_amendment',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { amendmentReference, fieldName: created.fieldName },
      meta,
    });

    return created;
  }

  async decidePostLockAmendment(
    amendmentPublicId: string,
    dto: DecidePostLockAmendmentDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const amd = await this.amendmentModel.findOne({
      where: { publicId: amendmentPublicId },
      include: [FinalJoinedStudentRecord],
    });
    if (!amd) throw new NotFoundException('Post-lock amendment not found.');
    if (amd.status !== PostLockAmendmentStatus.PENDING_APPROVAL) {
      throw new ConflictException(`Amendment is already '${amd.status}'.`);
    }
    if (dto.action === 'APPROVE' && amd.requestedBy === actor.id) {
      throw new ForbiddenException(
        'Maker-checker violation: requester cannot self-approve a post-lock amendment.',
      );
    }

    await this.sequelize.transaction(async (transaction) => {
      if (dto.action === 'APPROVE') {
        const rec = amd.joinedRecord;
        rec.examPayloadJson = {
          ...rec.examPayloadJson,
          [amd.fieldName]: amd.newValue,
          lastAmendmentReference: amd.amendmentReference,
        };
        await rec.save({ transaction });
        amd.status = PostLockAmendmentStatus.APPROVED_APPLIED;
      } else {
        amd.status = PostLockAmendmentStatus.REJECTED;
      }
      amd.approvedBy = actor.id;
      amd.approvedAt = new Date();
      amd.remarks = dto.remarks.trim();
      await amd.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `POST_LOCK_AMENDMENT_${amd.status}`,
      module: 'post_allotment',
      resourceType: 'post_lock_amendment',
      resourcePublicId: amd.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { amendmentReference: amd.amendmentReference, status: amd.status },
      meta,
    });

    return amd;
  }

  // ── 6. Idempotent Examination Data Hand-Off / Export ──────────────────────
  async exportExamReadyDataset(
    datasetPublicId: string,
    dto: ExportExamHandoffDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const ds = await this.datasetModel.findOne({ where: { publicId: datasetPublicId } });
    if (!ds) throw new NotFoundException('Final admission dataset not found.');
    if (ds.status !== FinalDatasetStatus.LOCKED) {
      throw new BadRequestException(
        'Only LOCKED final admission datasets can be exported for examination hand-off.',
      );
    }

    const existingBatch = await this.handoffBatchModel.findOne({
      where: { idempotencyKey: dto.idempotencyKey.trim() },
    });

    const examReadyRecords = await this.joinedRecordModel.findAll({
      where: {
        datasetId: ds.id,
        reconciliationBucket: ReconciliationBucket.INCLUDED_EXAM_READY,
      },
      order: [['id', 'ASC']],
    });

    if (existingBatch) {
      return {
        idempotentReplay: true,
        batchCode: existingBatch.batchCode,
        datasetCode: ds.datasetCode,
        datasetVersion: ds.versionNumber,
        approvalReference: ds.approvalReference,
        exportedAt: existingBatch.exportedAt,
        recordCount: examReadyRecords.length,
        records: examReadyRecords.map((r) => r.examPayloadJson),
      };
    }

    const batchCode = `EXM-${ds.versionNumber}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const batch = await this.handoffBatchModel.create({
      batchCode,
      idempotencyKey: dto.idempotencyKey.trim(),
      datasetId: ds.id,
      exportedRecordCount: examReadyRecords.length,
      format: dto.format || ExamHandoffFormat.JSON,
      exportedBy: actor.id,
      exportedAt: new Date(),
    } as unknown as ExamHandoffBatch);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'EXAM_READY_DATASET_EXPORT',
      module: 'post_allotment',
      resourceType: 'exam_handoff_batch',
      resourcePublicId: batch.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        batchCode,
        datasetCode: ds.datasetCode,
        exportedRecordCount: batch.exportedRecordCount,
      },
      meta,
    });

    return {
      idempotentReplay: false,
      batchCode: batch.batchCode,
      datasetCode: ds.datasetCode,
      datasetVersion: ds.versionNumber,
      approvalReference: ds.approvalReference,
      exportedAt: batch.exportedAt,
      recordCount: examReadyRecords.length,
      records: examReadyRecords.map((r) => r.examPayloadJson),
    };
  }
}
