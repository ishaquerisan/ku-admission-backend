import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, QueryTypes } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import * as crypto from 'crypto';
import { CollegesService } from '../colleges/colleges.service';
import { College } from '../colleges/models/college.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Course } from '../courses/models/course.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AdmissionCycleStatus } from '../admissions-platform/models/admissions-platform.enums';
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
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { User } from '../users/models/user.model';
import { isSectionStaffOnlyRoles } from '../../common/constants/permissions.constant';
import { RankList } from '../rank-lists/models/rank-list.model';
import { RankListEntry } from '../rank-lists/models/rank-list-entry.model';
import { RankListStatus } from '../rank-lists/models/rank-lists.enums';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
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
import { AdmissionStatusService } from '../admission-confirmation/admission-status.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import { RequestMeta, buildPaginationMeta } from '../../common/utils/security.util';
import { CollegeVacancyService } from './college-vacancy.service';
import { StudentTransfer } from './models/student-transfer.model';
import { TransferCertificate } from './models/transfer-certificate.model';
import { SpotAdmissionSession } from './models/spot-admission-session.model';
import { SpotAdmissionAllocation } from './models/spot-admission-allocation.model';
import { CollegeSectionConversation } from './models/college-section-conversation.model';
import { CollegeSectionMessage } from './models/college-section-message.model';
import {
  ConversationStatus,
  MessageSenderSide,
  SpotAllocationStatus,
  SpotSessionStatus,
  StudentTransferStatus,
  TransferCertificateStatus,
  TransferType,
} from './models/college-operations.enums';
import {
  AcknowledgeTransferDto,
  CreateConversationDto,
  CreateSpotAllocationDto,
  CreateSpotSessionDto,
  CreateTransferDto,
  IssueTransferCertificateDto,
  ReplyConversationDto,
  UpdateSpotSessionStatusDto,
} from './dto/college-operations.dto';

export interface ActiveScope {
  admissionTypeId: number;
  admissionCycleId: number;
  collegeId: number | null;
  collegeIds: number[];
  isCollegeActor: boolean;
}

@Injectable()
export class CollegeOperationsService {
  constructor(
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(AdmissionCycle) private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(AdmissionType) private readonly typeModel: typeof AdmissionType,
    @InjectModel(Application) private readonly applicationModel: typeof Application,
    @InjectModel(RankList) private readonly rankListModel: typeof RankList,
    @InjectModel(RankListEntry) private readonly rankListEntryModel: typeof RankListEntry,
    @InjectModel(StudentAllotment)
    private readonly studentAllotmentModel: typeof StudentAllotment,
    @InjectModel(AdmissionConfirmation)
    private readonly confirmationModel: typeof AdmissionConfirmation,
    @InjectModel(DefectMemo) private readonly defectMemoModel: typeof DefectMemo,
    @InjectModel(StudentTransfer) private readonly transferModel: typeof StudentTransfer,
    @InjectModel(TransferCertificate) private readonly tcModel: typeof TransferCertificate,
    @InjectModel(SpotAdmissionSession)
    private readonly spotSessionModel: typeof SpotAdmissionSession,
    @InjectModel(SpotAdmissionAllocation)
    private readonly spotAllocationModel: typeof SpotAdmissionAllocation,
    @InjectModel(CollegeSectionConversation)
    private readonly conversationModel: typeof CollegeSectionConversation,
    @InjectModel(CollegeSectionMessage)
    private readonly messageModel: typeof CollegeSectionMessage,
    private readonly collegesService: CollegesService,
    private readonly vacancyService: CollegeVacancyService,
    private readonly statusService: AdmissionStatusService,
    private readonly auditLogsService: AuditLogsService,
    private readonly sequelize: Sequelize,
  ) {}

  private async resolveScope(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    requestedCollegePublicId?: string,
  ): Promise<ActiveScope> {
    const isCollegeActor = isCollegeScopedActor(actor);
    let collegeIds: number[] = [];

    if (isCollegeActor) {
      collegeIds = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (collegeIds.length === 0) {
        throw new ForbiddenException('No college is assigned to your account.');
      }
      if (requestedCollegePublicId) {
        const col = await this.collegeModel.findOne({
          where: { publicId: requestedCollegePublicId },
        });
        if (!col || !collegeIds.includes(col.id)) {
          throw new ForbiddenException(
            'You are only authorized to access data for your assigned college.',
          );
        }
        collegeIds = [col.id];
      }
    } else if (requestedCollegePublicId) {
      const col = await this.collegeModel.findOne({
        where: { publicId: requestedCollegePublicId },
      });
      if (!col) throw new NotFoundException('College not found.');
      collegeIds = [col.id];
    }

    let admissionCycle: AdmissionCycle | null = null;
    if (headers.admissionCycleId) {
      admissionCycle = await this.cycleModel.findOne({
        where: { publicId: headers.admissionCycleId },
      });
    }
    if (!admissionCycle && headers.admissionTypeId) {
      const at = await this.typeModel.findOne({
        where: { publicId: headers.admissionTypeId },
      });
      if (at) {
        admissionCycle =
          (await this.cycleModel.findOne({
            where: {
              admissionTypeId: at.id,
              status: { [Op.in]: [AdmissionCycleStatus.OPEN, AdmissionCycleStatus.PROCESSING] },
            },
            order: [['createdAt', 'DESC']],
          })) ??
          (await this.cycleModel.findOne({
            where: {
              admissionTypeId: at.id,
              status: { [Op.ne]: AdmissionCycleStatus.ARCHIVED },
            },
            order: [['createdAt', 'DESC']],
          })) ??
          (await this.cycleModel.findOne({
            where: { admissionTypeId: at.id },
            order: [['createdAt', 'DESC']],
          }));
      }
    }
    if (!admissionCycle) {
      // If no stream/cycle header was sent, prefer the latest cycle that already has published allotments
      const latestAllotment = await this.studentAllotmentModel.findOne({
        where: { isCurrent: true },
        order: [['allottedAt', 'DESC']],
        attributes: ['admissionCycleId'],
      });
      if (latestAllotment?.admissionCycleId) {
        admissionCycle = await this.cycleModel.findByPk(latestAllotment.admissionCycleId);
      }
    }
    if (!admissionCycle) {
      admissionCycle =
        (await this.cycleModel.findOne({
          where: {
            status: { [Op.in]: [AdmissionCycleStatus.OPEN, AdmissionCycleStatus.PROCESSING] },
          },
          order: [['admissionTypeId', 'ASC'], ['createdAt', 'DESC']],
        })) ??
        (await this.cycleModel.findOne({
          where: { status: { [Op.ne]: AdmissionCycleStatus.ARCHIVED } },
          order: [['admissionTypeId', 'ASC'], ['createdAt', 'DESC']],
        })) ??
        (await this.cycleModel.findOne({
          order: [['admissionTypeId', 'ASC'], ['createdAt', 'DESC']],
        }));
    }
    if (!admissionCycle) {
      throw new BadRequestException('No active admission cycle is configured.');
    }

    return {
      admissionTypeId: admissionCycle.admissionTypeId,
      admissionCycleId: admissionCycle.id,
      collegeId: collegeIds.length > 0 ? collegeIds[0] : null,
      collegeIds,
      isCollegeActor,
    };
  }

  private async getCollegeIdForMutation(
    actor: AuthenticatedUser,
    requestedCollegePublicId?: string,
  ): Promise<number> {
    if (isCollegeScopedActor(actor)) {
      const assigned = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (assigned.length === 0) {
        throw new ForbiddenException('No college is assigned to your account.');
      }
      if (requestedCollegePublicId) {
        const col = await this.collegeModel.findOne({
          where: { publicId: requestedCollegePublicId },
        });
        if (!col || !assigned.includes(col.id)) {
          throw new ForbiddenException(
            'You are only authorized to act on your assigned college.',
          );
        }
        return col.id;
      }
      return assigned[0];
    }
    if (!requestedCollegePublicId) {
      throw new BadRequestException('collegePublicId is required.');
    }
    const col = await this.collegeModel.findOne({
      where: { publicId: requestedCollegePublicId },
    });
    if (!col) throw new NotFoundException('College not found.');
    return col.id;
  }

  // ── 1. College Dashboard (Server-Aggregated) ───────────────────────────────
  async getDashboard(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    const collegeId = scope.collegeId;
    const college = collegeId
      ? await this.collegeModel.findByPk(collegeId)
      : null;

    const offerings = await this.offeringModel.findAll({
      include: [
        {
          model: CollegeCourse,
          where: collegeId ? { collegeId } : undefined,
          required: Boolean(collegeId),
        },
      ],
    });
    const offeringIds = offerings.map((o) => o.id);

    const latestAllotmentInCycle = await this.studentAllotmentModel.findOne({
      where: { admissionCycleId: scope.admissionCycleId, isCurrent: true },
      attributes: ['allotmentRoundId'],
      order: [
        ['allottedAt', 'DESC'],
        ['id', 'DESC'],
      ],
    });
    const latestRoundId = latestAllotmentInCycle?.allotmentRoundId ?? null;

    const allotments =
      offeringIds.length > 0
        ? await this.studentAllotmentModel.findAll({
            where: {
              admissionCycleId: scope.admissionCycleId,
              courseOfferingId: { [Op.in]: offeringIds },
              isCurrent: true,
              ...(latestRoundId ? { allotmentRoundId: latestRoundId } : {}),
            },
          })
        : [];

    const confirmationWhere: Record<string, unknown> = {
      admissionCycleId: scope.admissionCycleId,
    };
    if (collegeId) confirmationWhere.collegeId = collegeId;
    const confirmations = await this.confirmationModel.findAll({
      where: confirmationWhere,
    });

    const confirmationIds = confirmations.map((c) => c.id);
    const defects =
      confirmationIds.length > 0
        ? await this.defectMemoModel.findAll({
            where: { admissionConfirmationId: { [Op.in]: confirmationIds } },
          })
        : [];

    const now = new Date();
    const defectsOpen = defects.filter(
      (d) =>
        d.status === DefectMemoStatus.ISSUED ||
        d.status === DefectMemoStatus.DELIVERED ||
        d.status === DefectMemoStatus.UNDER_REVIEW,
    ).length;
    const defectsResponded = defects.filter(
      (d) =>
        d.status === DefectMemoStatus.STUDENT_RESPONDED ||
        d.status === DefectMemoStatus.CORRECTION_SUBMITTED,
    ).length;
    const defectsResolved = defects.filter(
      (d) => d.status === DefectMemoStatus.RESOLVED,
    ).length;
    const defectsOverdue = defects.filter(
      (d) =>
        d.status !== DefectMemoStatus.RESOLVED &&
        d.status !== DefectMemoStatus.CANCELLED &&
        d.responseDeadline &&
        new Date(d.responseDeadline) < now,
    ).length;

    const vacancies = collegeId
      ? await this.vacancyService.computeCollegeVacancies({
          collegeId,
          admissionCycleId: scope.admissionCycleId,
        })
      : [];

    const totalSanctionedIntake = vacancies.reduce((s, v) => s + v.sanctionedIntake, 0);
    const totalAdditionalSeats = vacancies.reduce((s, v) => s + v.additionalSeatTotal, 0);
    const totalVacancy = vacancies.reduce((s, v) => s + v.totalVacancy, 0);
    const totalSpotAllocated = vacancies.reduce((s, v) => s + v.spotAllocatedTotal, 0);

    const activeSpotSessions = await this.spotSessionModel.count({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(collegeId ? { collegeId } : {}),
        status: SpotSessionStatus.ACTIVE,
      },
    });

    const unreadMessages = await this.conversationModel.count({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(collegeId ? { collegeId } : {}),
        ...(scope.isCollegeActor
          ? { unreadByCollege: true }
          : { unreadBySection: true }),
      },
    });

    const pendingTransfers = collegeId
      ? await this.transferModel.count({
          where: {
            admissionCycleId: scope.admissionCycleId,
            [Op.or]: [{ fromCollegeId: collegeId }, { toCollegeId: collegeId }],
            status: {
              [Op.in]: [
                StudentTransferStatus.APPROVED,
                StudentTransferStatus.ACKNOWLEDGED_OUT,
                StudentTransferStatus.ACKNOWLEDGED_IN,
              ],
            },
          },
        })
      : 0;

    const tcIssuedCount = await this.tcModel.count({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(collegeId ? { collegeId } : {}),
        isActive: true,
        status: { [Op.in]: [TransferCertificateStatus.ISSUED, TransferCertificateStatus.REISSUED] },
      },
    });

    return {
      college: college
        ? {
            publicId: college.publicId,
            collegeCode: college.collegeCode,
            name: college.name,
            district: college.district,
          }
        : null,
      metrics: {
        allottedCount: allotments.length,
        acceptedCount: confirmations.filter(
          (c) => c.responseStatus === AllotmentResponseStatus.ACCEPTED,
        ).length,
        reportedCount: confirmations.filter(
          (c) => c.reportingStatus === CollegeReportingStatus.REPORTED,
        ).length,
        paymentPendingCount: confirmations.filter(
          (c) =>
            c.paymentStatus !== AdmissionPaymentStatus.SUCCESS &&
            c.responseStatus === AllotmentResponseStatus.ACCEPTED,
        ).length,
        paymentConfirmedCount: confirmations.filter(
          (c) => c.paymentStatus === AdmissionPaymentStatus.SUCCESS,
        ).length,
        documentsPendingCount: confirmations.filter(
          (c) =>
            c.documentVerificationStatus !==
            OverallDocumentVerificationStatus.VERIFIED,
        ).length,
        documentsVerifiedCount: confirmations.filter(
          (c) =>
            c.documentVerificationStatus ===
            OverallDocumentVerificationStatus.VERIFIED,
        ).length,
        defectsOpen,
        defectsResponded,
        defectsOverdue,
        defectsResolved,
        temporaryJoinedCount: confirmations.filter(
          (c) => c.joiningStatus === JoiningStatus.TEMPORARILY_JOINED,
        ).length,
        permanentJoinedCount: confirmations.filter(
          (c) => c.joiningStatus === JoiningStatus.PERMANENTLY_JOINED,
        ).length,
        notJoinedOrCancelledCount: confirmations.filter(
          (c) =>
            c.joiningStatus === JoiningStatus.JOINING_CANCELLED ||
            c.joiningStatus === JoiningStatus.NOT_JOINED ||
            c.responseStatus === AllotmentResponseStatus.DECLINED,
        ).length,
        totalSanctionedIntake,
        totalAdditionalSeats,
        totalVacancy,
        totalSpotAllocated,
        activeSpotSessions,
        tcIssuedCount,
        pendingTransfers,
        unreadMessages,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // ── 2. Allotted / Reported / Admitted Students ─────────────────────────────
  async listCollegeAdmissions(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: {
      collegePublicId?: string;
      filter?: string;
      search?: string;
      courseOfferingPublicId?: string;
      poolCode?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const scope = await this.resolveScope(actor, headers, query.collegePublicId);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const offeringWhere: Record<string, unknown> = {};
    if (query.courseOfferingPublicId) {
      offeringWhere.publicId = query.courseOfferingPublicId;
    }

    const offerings = await this.offeringModel.findAll({
      where: offeringWhere,
      include: [
        {
          model: CollegeCourse,
          where: scope.collegeId ? { collegeId: scope.collegeId } : undefined,
          required: Boolean(scope.collegeId),
          include: [Course, College],
        },
      ],
    });
    if (offerings.length === 0) {
      return { items: [], meta: buildPaginationMeta(page, limit, 0) };
    }
    const offeringById = new Map(offerings.map((o) => [o.id, o]));

    const isAllottedRoundOnlyView = !query.filter || query.filter === 'all';
    let latestRoundId: number | null = null;
    if (isAllottedRoundOnlyView) {
      const latestAllotmentInCycle = await this.studentAllotmentModel.findOne({
        where: { admissionCycleId: scope.admissionCycleId, isCurrent: true },
        attributes: ['allotmentRoundId'],
        order: [
          ['allottedAt', 'DESC'],
          ['id', 'DESC'],
        ],
      });
      latestRoundId = latestAllotmentInCycle?.allotmentRoundId ?? null;
    }

    const allotmentWhere: Record<string, unknown> = {
      admissionCycleId: scope.admissionCycleId,
      courseOfferingId: { [Op.in]: offerings.map((o) => o.id) },
      isCurrent: true,
    };
    if (isAllottedRoundOnlyView && latestRoundId) {
      allotmentWhere.allotmentRoundId = latestRoundId;
    }
    if (query.poolCode) allotmentWhere.poolCode = query.poolCode;

    const allotments = await this.studentAllotmentModel.findAll({
      where: allotmentWhere,
      include: [
        { model: Application, include: [StudentProfile] },
        { model: AllotmentRound },
      ],
      order: [['allottedAt', 'DESC']],
    });

    const allotmentIds = allotments.map((a) => a.id);
    const confirmations =
      allotmentIds.length > 0
        ? await this.confirmationModel.findAll({
            where: { studentAllotmentId: { [Op.in]: allotmentIds } },
            include: [DefectMemo],
          })
        : [];
    const confByAllotment = new Map(confirmations.map((c) => [c.studentAllotmentId, c]));

    let rows = allotments.map((a) => {
      const conf = confByAllotment.get(a.id) || null;
      const offering = offeringById.get(a.courseOfferingId);
      const openDefects = (conf?.defectMemos || []).filter(
        (d) =>
          d.status !== DefectMemoStatus.RESOLVED &&
          d.status !== DefectMemoStatus.CANCELLED,
      );
      const overallStatus = conf
        ? this.statusService.deriveOverallStatus({
            responseStatus: conf.responseStatus,
            paymentStatus: conf.paymentStatus,
            reportingStatus: conf.reportingStatus,
            documentVerificationStatus: conf.documentVerificationStatus,
            joiningStatus: conf.joiningStatus,
          })
        : 'ALLOTTED_AWAITING_ACCEPTANCE';

      return {
        allotmentPublicId: a.publicId,
        confirmationPublicId: conf?.publicId || null,
        applicationPublicId: a.application?.publicId || null,
        applicationNumber: a.application?.applicationNumber || '—',
        studentName: a.application?.studentProfile?.fullName || '—',
        courseOfferingPublicId: offering?.publicId || null,
        programmeCode: offering?.collegeCourse?.course?.programmeCode || '—',
        programmeName: offering?.collegeCourse?.course?.programmeName || '—',
        collegeName: offering?.collegeCourse?.college?.name || '—',
        roundNumber: a.round?.roundNumber ?? null,
        roundName: a.round?.roundName || '—',
        poolCode: a.poolCode,
        categoryCode: a.categoryCode,
        seatType: a.seatType,
        allottedPriority: a.allottedPriority,
        rankUsed: a.rankUsed,
        allotmentStatus: a.status,
        responseStatus: conf?.responseStatus || AllotmentResponseStatus.PENDING,
        paymentStatus: conf?.paymentStatus || AdmissionPaymentStatus.NOT_STARTED,
        reportingStatus: conf?.reportingStatus || CollegeReportingStatus.NOT_REPORTED,
        documentVerificationStatus:
          conf?.documentVerificationStatus ||
          OverallDocumentVerificationStatus.NOT_STARTED,
        joiningStatus: conf?.joiningStatus || JoiningStatus.NOT_JOINED,
        openDefectCount: openDefects.length,
        overallStatus,
        allottedAt: a.allottedAt,
      };
    });

    if (query.search) {
      const q = query.search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.applicationNumber.toLowerCase().includes(q) ||
          r.studentName.toLowerCase().includes(q) ||
          r.programmeName.toLowerCase().includes(q),
      );
    }

    switch (query.filter) {
      case 'reported':
        rows = rows.filter((r) => r.reportingStatus === CollegeReportingStatus.REPORTED);
        break;
      case 'admitted':
        rows = rows.filter(
          (r) =>
            r.joiningStatus === JoiningStatus.TEMPORARILY_JOINED ||
            r.joiningStatus === JoiningStatus.PERMANENTLY_JOINED,
        );
        break;
      case 'temp_joined':
        rows = rows.filter((r) => r.joiningStatus === JoiningStatus.TEMPORARILY_JOINED);
        break;
      case 'perm_joined':
        rows = rows.filter((r) => r.joiningStatus === JoiningStatus.PERMANENTLY_JOINED);
        break;
      case 'defects':
        rows = rows.filter((r) => r.openDefectCount > 0);
        break;
      case 'payment_pending':
        rows = rows.filter(
          (r) =>
            r.responseStatus === AllotmentResponseStatus.ACCEPTED &&
            r.paymentStatus !== AdmissionPaymentStatus.SUCCESS,
        );
        break;
      default:
        break;
    }

    const total = rows.length;
    const offset = (page - 1) * limit;
    return {
      items: rows.slice(offset, offset + limit),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  // ── 3. College-Scoped Published Rank Lists (Read-Only) ────────────────────
  async listCollegeRankLists(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    const offerings = await this.offeringModel.findAll({
      include: [
        {
          model: CollegeCourse,
          where: scope.collegeId ? { collegeId: scope.collegeId } : undefined,
          required: Boolean(scope.collegeId),
          include: [Course],
        },
      ],
    });
    const courseIds = Array.from(
      new Set(offerings.map((o) => o.collegeCourse?.courseId).filter(Boolean) as number[]),
    );
    const offeringIds = offerings.map((o) => o.id);

    if (courseIds.length === 0) return [];

    const rankLists = await this.rankListModel.findAll({
      where: {
        admissionCycleId: scope.admissionCycleId,
        isCurrent: true,
        status: RankListStatus.PUBLISHED,
        courseId: { [Op.in]: courseIds },
        [Op.or]: [
          { collegeId: null },
          ...(scope.collegeId ? [{ collegeId: scope.collegeId }] : []),
          ...(offeringIds.length > 0
            ? [{ courseOfferingId: { [Op.in]: offeringIds } }]
            : []),
        ],
      },
      include: [Course],
      order: [['publishedAt', 'DESC']],
    });

    return rankLists.map((rl) => ({
      publicId: rl.publicId,
      rankListCode: rl.rankListCode,
      rankListName: rl.rankListName,
      rankListType: rl.rankListType,
      rankingScope: rl.rankingScope,
      listVersion: rl.listVersion,
      totalCandidates: rl.candidateCount,
      status: rl.status,
      publishedAt: rl.publishedAt,
      course: rl.course
        ? {
            publicId: rl.course.publicId,
            programmeCode: rl.course.programmeCode,
            programmeName: rl.course.programmeName,
          }
        : null,
    }));
  }

  async getCollegeRankListEntries(
    rankListPublicId: string,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: { search?: string; page?: number; limit?: number },
  ) {
    const scope = await this.resolveScope(actor, headers);
    const rl = await this.rankListModel.findOne({
      where: { publicId: rankListPublicId, status: RankListStatus.PUBLISHED },
      include: [Course],
    });
    if (!rl) throw new NotFoundException('Published rank list not found.');

    if (scope.collegeId) {
      const offering = await this.offeringModel.findOne({
        include: [
          {
            model: CollegeCourse,
            where: { collegeId: scope.collegeId, courseId: rl.courseId },
            required: true,
          },
        ],
      });
      if (!offering || (rl.collegeId && rl.collegeId !== scope.collegeId)) {
        throw new ForbiddenException(
          'This rank list is not applicable to your assigned college.',
        );
      }
    }

    const entries = await this.rankListEntryModel.findAll({
      where: { rankListId: rl.id },
      include: [{ model: Application, include: [StudentProfile] }],
      order: [['rankPosition', 'ASC']],
    });

    let rows = entries.map((e) => ({
      publicId: e.publicId,
      rankPosition: e.rankPosition,
      displayRank: e.rankPosition,
      applicationPublicId: e.application?.publicId || null,
      applicationNumber: e.application?.applicationNumber || '—',
      studentName: e.application?.studentProfile?.fullName || '—',
      finalScore: e.finalIndexSnapshot,
      categoryClaimCode:
        (e.categoryClaimSnapshot as { categoryCode?: string } | null)?.categoryCode || null,
      isTied: e.isTie,
      tieBreakSummary: e.tieBreakSnapshot ? JSON.stringify(e.tieBreakSnapshot) : null,
      entryStatus: e.entryStatus,
    }));

    if (query.search) {
      const q = query.search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.applicationNumber.toLowerCase().includes(q) ||
          r.studentName.toLowerCase().includes(q),
      );
    }

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
    const offset = (page - 1) * limit;

    return {
      rankList: {
        publicId: rl.publicId,
        rankListCode: rl.rankListCode,
        rankListName: rl.rankListName,
        rankListType: rl.rankListType,
        listVersion: rl.listVersion,
        programmeName: rl.course?.programmeName || '—',
        publishedAt: rl.publishedAt,
      },
      items: rows.slice(offset, offset + limit),
      meta: buildPaginationMeta(page, limit, rows.length),
    };
  }

  // ── 4. Transferred Students (Official Transfer-In / Transfer-Out) ─────────
  async listTransfers(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: { collegePublicId?: string; direction?: 'ALL' | 'IN' | 'OUT' },
  ) {
    const scope = await this.resolveScope(actor, headers, query.collegePublicId);
    const where: Record<string, unknown> = {
      admissionCycleId: scope.admissionCycleId,
    };

    if (scope.collegeId) {
      if (query.direction === 'IN') {
        where.toCollegeId = scope.collegeId;
      } else if (query.direction === 'OUT') {
        where.fromCollegeId = scope.collegeId;
      } else {
        where[Op.or as unknown as string] = [
          { fromCollegeId: scope.collegeId },
          { toCollegeId: scope.collegeId },
        ];
      }
    }

    const rows = await this.transferModel.findAll({
      where,
      include: [
        { model: Application, include: [StudentProfile] },
        { model: College, as: 'fromCollege' },
        { model: College, as: 'toCollege' },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((t) => ({
      publicId: t.publicId,
      transferReference: t.transferReference,
      transferType: t.transferType,
      applicationNumber: t.application?.applicationNumber || '—',
      studentName: t.application?.studentProfile?.fullName || '—',
      fromCollege: t.fromCollege
        ? { publicId: t.fromCollege.publicId, name: t.fromCollege.name }
        : null,
      toCollege: t.toCollege
        ? { publicId: t.toCollege.publicId, name: t.toCollege.name }
        : null,
      directionForCollege:
        scope.collegeId && t.toCollegeId === scope.collegeId && t.fromCollegeId !== scope.collegeId
          ? 'TRANSFER_IN'
          : scope.collegeId && t.fromCollegeId === scope.collegeId && t.toCollegeId !== scope.collegeId
            ? 'TRANSFER_OUT'
            : 'INTERNAL_OR_UNIVERSITY',
      reason: t.reason,
      approvalReference: t.approvalReference,
      effectiveDate: t.effectiveDate,
      status: t.status,
      acknowledgedOutAt: t.acknowledgedOutAt,
      acknowledgedInAt: t.acknowledgedInAt,
      remarks: t.remarks,
    }));
  }

  async createOfficialTransfer(
    dto: CreateTransferDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException(
        'Only University Administration / Section Staff can create and approve official student transfers.',
      );
    }
    const scope = await this.resolveScope(actor, headers);
    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
    });
    if (!app) throw new NotFoundException('Application not found.');
    const fromCol = await this.collegeModel.findOne({
      where: { publicId: dto.fromCollegePublicId },
    });
    const toCol = await this.collegeModel.findOne({
      where: { publicId: dto.toCollegePublicId },
    });
    if (!fromCol || !toCol) {
      throw new BadRequestException('Source or destination college not found.');
    }

    const fromOffering = dto.fromCourseOfferingPublicId
      ? await this.offeringModel.findOne({
          where: { publicId: dto.fromCourseOfferingPublicId },
        })
      : null;
    const toOffering = dto.toCourseOfferingPublicId
      ? await this.offeringModel.findOne({
          where: { publicId: dto.toCourseOfferingPublicId },
        })
      : null;

    const transferReference = `TRF-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.transferModel.create({
      transferReference,
      admissionTypeId: scope.admissionTypeId,
      admissionCycleId: scope.admissionCycleId,
      applicationId: app.id,
      fromCollegeId: fromCol.id,
      fromCourseOfferingId: fromOffering?.id || null,
      toCollegeId: toCol.id,
      toCourseOfferingId: toOffering?.id || null,
      transferType: dto.transferType || TransferType.INTER_COLLEGE,
      reason: dto.reason.trim(),
      approvalReference: dto.approvalReference.trim(),
      approvedBy: actor.id,
      effectiveDate: dto.effectiveDate,
      status: StudentTransferStatus.APPROVED,
      remarks: dto.remarks?.trim() || null,
    } as StudentTransfer);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_TRANSFER_APPROVE',
      module: 'college_operations',
      resourceType: 'student_transfer',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        transferReference,
        fromCollegeCode: fromCol.collegeCode,
        toCollegeCode: toCol.collegeCode,
      },
      meta,
    });

    return created;
  }

  async acknowledgeTransfer(
    transferPublicId: string,
    dto: AcknowledgeTransferDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const transfer = await this.transferModel.findOne({
      where: { publicId: transferPublicId },
    });
    if (!transfer) throw new NotFoundException('Transfer record not found.');

    if (dto.direction === 'OUT') {
      await this.collegesService.assertCollegeAccess(actor, transfer.fromCollegeId);
      transfer.acknowledgedOutBy = actor.id;
      transfer.acknowledgedOutAt = new Date();
      transfer.status = transfer.acknowledgedInAt
        ? StudentTransferStatus.COMPLETED
        : StudentTransferStatus.ACKNOWLEDGED_OUT;
    } else {
      await this.collegesService.assertCollegeAccess(actor, transfer.toCollegeId);
      transfer.acknowledgedInBy = actor.id;
      transfer.acknowledgedInAt = new Date();
      transfer.status = transfer.acknowledgedOutAt
        ? StudentTransferStatus.COMPLETED
        : StudentTransferStatus.ACKNOWLEDGED_IN;
    }
    if (dto.remarks) {
      transfer.remarks = dto.remarks.trim();
    }
    await transfer.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `STUDENT_TRANSFER_ACK_${dto.direction}`,
      module: 'college_operations',
      resourceType: 'student_transfer',
      resourcePublicId: transfer.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { transferReference: transfer.transferReference, status: transfer.status },
      meta,
    });

    return transfer;
  }

  // ── 5. Transfer Certificate (TC) Issuance & Reissue ───────────────────────
  async listTransferCertificates(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    const rows = await this.tcModel.findAll({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(scope.collegeId ? { collegeId: scope.collegeId } : {}),
      },
      include: [
        { model: Application, include: [StudentProfile] },
        { model: College },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((tc) => ({
      publicId: tc.publicId,
      tcNumber: tc.tcNumber,
      applicationNumber: tc.application?.applicationNumber || '—',
      studentName: tc.application?.studentProfile?.fullName || '—',
      collegeName: tc.college?.name || '—',
      issueDate: tc.issueDate,
      reason: tc.reason,
      templateVersion: tc.templateVersion,
      versionNumber: tc.versionNumber,
      isActive: tc.isActive,
      status: tc.status,
      remarks: tc.remarks,
      studentSnapshot: tc.studentSnapshotJson,
      createdAt: tc.createdAt,
    }));
  }

  async issueTransferCertificate(
    dto: IssueTransferCertificateDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const confirmation = await this.confirmationModel.findOne({
      where: { publicId: dto.confirmationPublicId },
      include: [
        { model: Application, include: [StudentProfile] },
        { model: StudentAllotment },
        { model: College },
      ],
    });
    if (!confirmation) {
      throw new NotFoundException('Admission confirmation record not found.');
    }

    await this.collegesService.assertCollegeAccess(actor, confirmation.collegeId);

    const eligibleJoiningStates = [
      JoiningStatus.TEMPORARILY_JOINED,
      JoiningStatus.PERMANENTLY_JOINED,
      JoiningStatus.JOINING_CANCELLED,
    ];
    if (!eligibleJoiningStates.includes(confirmation.joiningStatus)) {
      throw new BadRequestException(
        'Transfer Certificate cannot be issued for a student who has never joined the college.',
      );
    }

    const existingActive = await this.tcModel.findOne({
      where: {
        admissionConfirmationId: confirmation.id,
        isActive: true,
      },
    });
    if (existingActive && !dto.isReissue) {
      throw new ConflictException(
        `An active Transfer Certificate (${existingActive.tcNumber}) is already issued for this student. Use reissue with reason if a revised TC is authorised.`,
      );
    }

    const nextVersion = existingActive ? existingActive.versionNumber + 1 : 1;
    const tcNumber = `KU-TC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const issueDate = dto.issueDate || new Date().toISOString().slice(0, 10);

    const created = await this.sequelize.transaction(async (transaction) => {
      if (existingActive) {
        existingActive.isActive = false;
        await existingActive.save({ transaction });
      }

      return this.tcModel.create(
        {
          tcNumber,
          admissionConfirmationId: confirmation.id,
          applicationId: confirmation.applicationId,
          collegeId: confirmation.collegeId,
          admissionTypeId: confirmation.admissionTypeId,
          admissionCycleId: confirmation.admissionCycleId,
          courseOfferingId: confirmation.studentAllotment?.courseOfferingId || null,
          issueDate,
          reason: dto.reason.trim(),
          templateVersion: 'KU-TC-V1',
          versionNumber: nextVersion,
          supersedesTcId: existingActive?.id || null,
          isActive: true,
          status: existingActive
            ? TransferCertificateStatus.REISSUED
            : TransferCertificateStatus.ISSUED,
          issuedBy: actor.id,
          remarks: dto.remarks?.trim() || null,
          studentSnapshotJson: {
            applicationNumber: confirmation.application?.applicationNumber || null,
            studentName: confirmation.application?.studentProfile?.fullName || null,
            collegeCode: confirmation.college?.collegeCode || null,
            collegeName: confirmation.college?.name || null,
            joiningStatusAtIssue: confirmation.joiningStatus,
          },
        } as unknown as TransferCertificate,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: existingActive ? 'TC_REISSUE' : 'TC_ISSUE',
      module: 'college_operations',
      resourceType: 'transfer_certificate',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        tcNumber: created.tcNumber,
        versionNumber: created.versionNumber,
        confirmationPublicId: confirmation.publicId,
      },
      meta,
    });

    return created;
  }

  // ── 6. Seat Matrix, Live Vacancies & Quota-Based Admissions ───────────────
  async getSeatMatrixAndVacancies(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    if (!scope.collegeId) {
      return [];
    }
    return this.vacancyService.computeCollegeVacancies({
      collegeId: scope.collegeId,
      admissionCycleId: scope.admissionCycleId,
    });
  }

  async getQuotaAdmissions(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const offerings = await this.getSeatMatrixAndVacancies(
      actor,
      headers,
      collegePublicId,
    );

    return offerings.flatMap((o) =>
      o.pools.map((p) => ({
        courseOfferingPublicId: o.courseOfferingPublicId,
        programmeCode: o.programmeCode,
        programmeName: o.programmeName,
        matrixVersion: o.matrixVersion,
        matrixStatus: o.matrixStatus,
        poolCode: p.poolCode,
        poolName: p.poolName,
        categoryCode: p.categoryCode,
        seatType: p.seatType,
        approvedQuotaSeats: p.approvedSeats,
        centralAllotmentFilled: p.centralAllottedOccupied,
        spotAdmissionFilled: p.spotAllocatedOccupied,
        temporaryJoined: p.temporaryJoinedCount,
        permanentJoined: p.permanentJoinedCount,
        releasedOrCancelled: p.releasedOrCancelledCount,
        totalFilled: p.totalOccupied,
        vacancy: p.vacancy,
        snapshotTimestamp: o.snapshotTimestamp,
      })),
    );
  }

  // ── 7. Authorised Spot Admissions (Atomic & Concurrency-Safe) ─────────────
  async listSpotSessions(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    const sessions = await this.spotSessionModel.findAll({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(scope.collegeId ? { collegeId: scope.collegeId } : {}),
      },
      include: [
        { model: College },
        { model: CollegeCourseOffering, include: [{ model: CollegeCourse, include: [Course] }] },
        { model: SpotAdmissionAllocation },
      ],
      order: [['createdAt', 'DESC']],
    });

    const now = new Date();
    return sessions.map((s) => {
      const withinWindow = now >= new Date(s.startsAt) && now <= new Date(s.endsAt);
      const canAllocateNow = s.status === SpotSessionStatus.ACTIVE && withinWindow;
      return {
        publicId: s.publicId,
        sessionCode: s.sessionCode,
        title: s.title,
        approvalOrderReference: s.approvalOrderReference,
        college: s.college
          ? { publicId: s.college.publicId, name: s.college.name }
          : null,
        courseOffering: s.courseOffering
          ? {
              publicId: s.courseOffering.publicId,
              programmeName: s.courseOffering.collegeCourse?.course?.programmeName || '—',
            }
          : null,
        allowedPoolCodes: s.allowedPoolCodesJson || [],
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        allowOnlyPublishedRankCandidates: s.allowOnlyPublishedRankCandidates,
        status: s.status,
        canAllocateNow,
        allocationCount: (s.allocations || []).filter(
          (a) => a.status !== SpotAllocationStatus.CANCELLED,
        ).length,
        remarks: s.remarks,
      };
    });
  }

  async createSpotSession(
    dto: CreateSpotSessionDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException(
        'Only University Administration / Section Staff can authorise Spot Admission sessions.',
      );
    }
    const scope = await this.resolveScope(actor, headers);
    const college = await this.collegeModel.findOne({
      where: { publicId: dto.collegePublicId },
    });
    if (!college) throw new NotFoundException('College not found.');

    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (endsAt <= startsAt) {
      throw new BadRequestException('Spot session end time must be after start time.');
    }

    let offeringId: number | null = null;
    if (dto.courseOfferingPublicId) {
      const offering = await this.offeringModel.findOne({
        where: { publicId: dto.courseOfferingPublicId },
        include: [{ model: CollegeCourse, where: { collegeId: college.id }, required: true }],
      });
      if (!offering) {
        throw new BadRequestException('Course offering does not belong to the selected college.');
      }
      offeringId = offering.id;
    }

    const sessionCode = `SPOT-${college.collegeCode}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.spotSessionModel.create({
      sessionCode,
      admissionTypeId: scope.admissionTypeId,
      admissionCycleId: scope.admissionCycleId,
      collegeId: college.id,
      courseOfferingId: offeringId,
      title: dto.title.trim(),
      approvalOrderReference: dto.approvalOrderReference.trim(),
      allowedPoolCodesJson: dto.allowedPoolCodes?.length ? dto.allowedPoolCodes : null,
      startsAt,
      endsAt,
      allowOnlyPublishedRankCandidates: dto.allowOnlyPublishedRankCandidates ?? true,
      status: SpotSessionStatus.ACTIVE,
      createdBy: actor.id,
      approvedBy: actor.id,
      approvedAt: new Date(),
      remarks: dto.remarks?.trim() || null,
    } as SpotAdmissionSession);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SPOT_SESSION_CREATE',
      module: 'college_operations',
      resourceType: 'spot_admission_session',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { sessionCode, collegeCode: college.collegeCode, approvalOrderReference: created.approvalOrderReference },
      meta,
    });

    return created;
  }

  async updateSpotSessionStatus(
    sessionPublicId: string,
    dto: UpdateSpotSessionStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException(
        'Only University Administration / Section Staff can change Spot Admission session status.',
      );
    }
    const session = await this.spotSessionModel.findOne({
      where: { publicId: sessionPublicId },
    });
    if (!session) throw new NotFoundException('Spot admission session not found.');
    session.status = dto.status;
    if (dto.remarks !== undefined) session.remarks = dto.remarks.trim() || null;
    await session.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SPOT_SESSION_STATUS_UPDATE',
      module: 'college_operations',
      resourceType: 'spot_admission_session',
      resourcePublicId: session.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { sessionCode: session.sessionCode, status: session.status },
      meta,
    });

    return session;
  }

  async getSpotSessionCandidates(
    sessionPublicId: string,
    actor: AuthenticatedUser,
    query: { courseOfferingPublicId?: string; search?: string },
  ) {
    const session = await this.spotSessionModel.findOne({
      where: { publicId: sessionPublicId },
    });
    if (!session) throw new NotFoundException('Spot admission session not found.');
    await this.collegesService.assertCollegeAccess(actor, session.collegeId);

    let offering: CollegeCourseOffering | null = null;
    if (query.courseOfferingPublicId) {
      offering = await this.offeringModel.findOne({
        where: { publicId: query.courseOfferingPublicId },
        include: [{ model: CollegeCourse, where: { collegeId: session.collegeId }, required: true }],
      });
    } else if (session.courseOfferingId) {
      offering = await this.offeringModel.findByPk(session.courseOfferingId, {
        include: [CollegeCourse],
      });
    }

    const rankLists = await this.rankListModel.findAll({
      where: {
        admissionCycleId: session.admissionCycleId,
        isCurrent: true,
        status: RankListStatus.PUBLISHED,
        ...(offering?.collegeCourse?.courseId
          ? { courseId: offering.collegeCourse.courseId }
          : {}),
      },
    });
    if (rankLists.length === 0) return [];

    const entries = await this.rankListEntryModel.findAll({
      where: { rankListId: { [Op.in]: rankLists.map((r) => r.id) } },
      include: [{ model: Application, include: [StudentProfile] }],
      order: [['rankPosition', 'ASC']],
      limit: 300,
    });

    // Exclude candidates who are already permanently joined or already hold an active spot allocation
    const [permJoinedRows, activeSpotRows] = await Promise.all([
      this.confirmationModel.findAll({
        where: {
          admissionCycleId: session.admissionCycleId,
          joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
        },
        attributes: ['applicationId'],
      }),
      this.spotAllocationModel.findAll({
        where: {
          admissionCycleId: session.admissionCycleId,
          status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
        },
        attributes: ['applicationId'],
      }),
    ]);

    const excludedAppIds = new Set<number>([
      ...permJoinedRows.map((r) => r.applicationId),
      ...activeSpotRows.map((r) => r.applicationId),
    ]);

    const seenAppIds = new Set<number>();
    let rows = entries
      .filter((e) => {
        if (excludedAppIds.has(e.applicationId)) return false;
        if (seenAppIds.has(e.applicationId)) return false;
        seenAppIds.add(e.applicationId);
        return true;
      })
      .map((e) => ({
        rankListEntryPublicId: e.publicId,
        applicationPublicId: e.application?.publicId || null,
        applicationNumber: e.application?.applicationNumber || '—',
        studentName: e.application?.studentProfile?.fullName || '—',
        rankPosition: e.rankPosition,
        finalScore: e.finalIndexSnapshot,
        categoryClaimCode:
          (e.categoryClaimSnapshot as { categoryCode?: string } | null)?.categoryCode || null,
      }));

    if (query.search) {
      const q = query.search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.applicationNumber.toLowerCase().includes(q) ||
          r.studentName.toLowerCase().includes(q),
      );
    }

    return rows;
  }

  async getSpotCandidateDossier(
    sessionPublicId: string,
    applicationPublicId: string,
    actor: AuthenticatedUser,
  ) {
    const session = await this.spotSessionModel.findOne({
      where: { publicId: sessionPublicId },
    });
    if (!session) throw new NotFoundException('Spot admission session not found.');
    await this.collegesService.assertCollegeAccess(actor, session.collegeId);

    const app = await this.applicationModel.findOne({
      where: { publicId: applicationPublicId },
      include: [
        { model: StudentProfile, include: [{ model: User, attributes: ['email', 'mobile'] }] },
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

  async allocateSpotSeat(
    sessionPublicId: string,
    dto: CreateSpotAllocationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const session = await this.spotSessionModel.findOne({
      where: { publicId: sessionPublicId },
    });
    if (!session) throw new NotFoundException('Spot admission session not found.');
    await this.collegesService.assertCollegeAccess(actor, session.collegeId);

    const now = new Date();
    if (session.status !== SpotSessionStatus.ACTIVE) {
      throw new BadRequestException(
        `Spot admission session is '${session.status}' and not open for allocation.`,
      );
    }
    if (now < new Date(session.startsAt) || now > new Date(session.endsAt)) {
      throw new BadRequestException(
        'Spot admission session is outside its university-authorised time window.',
      );
    }

    if (session.allowedPoolCodesJson && session.allowedPoolCodesJson.length > 0) {
      const normalizedAllowed = session.allowedPoolCodesJson.map((c) => c.trim().toUpperCase());
      const reqPool = (dto.poolCode || '').trim().toUpperCase();
      const reqCat = (dto.categoryCode || '').trim().toUpperCase();
      const isPoolAuthorised = normalizedAllowed.some(
        (allowed) =>
          allowed === 'ALL' ||
          allowed === reqPool ||
          (reqCat && allowed === reqCat) ||
          reqPool.startsWith(`${allowed}_`) ||
          (reqCat && reqCat.startsWith(`${allowed}_`)),
      );
      if (!isPoolAuthorised) {
        throw new BadRequestException(
          `Pool '${dto.poolCode}' (${dto.categoryCode || dto.poolCode}) is not authorised in this spot admission session.`,
        );
      }
    }

    const offering = await this.offeringModel.findOne({
      where: { publicId: dto.courseOfferingPublicId },
      include: [{ model: CollegeCourse, where: { collegeId: session.collegeId }, required: true }],
    });
    if (!offering) {
      throw new BadRequestException('Selected course offering does not belong to this college.');
    }
    if (session.courseOfferingId && session.courseOfferingId !== offering.id) {
      throw new BadRequestException(
        'This spot session is restricted to a different course offering.',
      );
    }

    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
    });
    if (!app) throw new NotFoundException('Candidate application not found.');

    let rankEntry: RankListEntry | null = null;
    if (session.allowOnlyPublishedRankCandidates) {
      const rlList = await this.rankListModel.findAll({
        where: {
          admissionCycleId: session.admissionCycleId,
          courseId: offering.collegeCourse.courseId,
          status: RankListStatus.PUBLISHED,
          isCurrent: true,
        },
        attributes: ['id'],
      });
      if (rlList.length > 0) {
        rankEntry = await this.rankListEntryModel.findOne({
          where: {
            rankListId: { [Op.in]: rlList.map((r) => r.id) },
            applicationId: app.id,
          },
        });
      }
      if (!rankEntry) {
        throw new BadRequestException(
          'Candidate is not present in the published rank list for this course.',
        );
      }
    }

    const seatType = dto.seatType || 'REGULAR';
    const categoryCode = dto.categoryCode || dto.poolCode;

    // Atomic transaction with row-level lock on SeatMatrix to prevent overbooking
    const allocation = await this.sequelize.transaction(async (transaction) => {
      const existingSpot = await this.spotAllocationModel.findOne({
        where: {
          applicationId: app.id,
          admissionCycleId: session.admissionCycleId,
          status: { [Op.in]: [SpotAllocationStatus.ALLOCATED, SpotAllocationStatus.CONFIRMED] },
        },
        transaction,
      });
      if (existingSpot) {
        throw new ConflictException(
          `Candidate already holds an active spot allocation (${existingSpot.allocationReference}) in this cycle.`,
        );
      }

      const existingPermanent = await this.confirmationModel.findOne({
        where: {
          applicationId: app.id,
          admissionCycleId: session.admissionCycleId,
          joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
        },
        transaction,
      });
      if (existingPermanent) {
        throw new ConflictException(
          'Candidate is already permanently joined in this admission cycle.',
        );
      }

      const vacancySummaries = await this.vacancyService.computeCollegeVacancies({
        collegeId: session.collegeId,
        admissionCycleId: session.admissionCycleId,
        courseOfferingId: offering.id,
        transaction,
        lockMatrix: true,
      });

      const offeringSummary = vacancySummaries[0];
      if (!offeringSummary) {
        throw new BadRequestException(
          'No approved/published Level 6 seat matrix exists for this course offering.',
        );
      }

      const pool = offeringSummary.pools.find(
        (p) =>
          p.poolCode === dto.poolCode &&
          (p.categoryCode === categoryCode || p.poolCode === categoryCode) &&
          p.seatType === seatType,
      );
      if (!pool) {
        throw new BadRequestException(
          `Pool '${dto.poolCode}' (${categoryCode}/${seatType}) is not found in the approved seat matrix.`,
        );
      }
      if (pool.vacancy <= 0) {
        throw new ConflictException(
          `No live vacancy remaining in pool '${dto.poolCode}' (${categoryCode}). Seat may have just been allocated.`,
        );
      }

      const allocationReference = `SPT-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      return this.spotAllocationModel.create(
        {
          allocationReference,
          sessionId: session.id,
          admissionTypeId: session.admissionTypeId,
          admissionCycleId: session.admissionCycleId,
          collegeId: session.collegeId,
          courseOfferingId: offering.id,
          applicationId: app.id,
          rankListEntryId: rankEntry?.id || null,
          seatMatrixId: offeringSummary.seatMatrixId,
          poolCode: pool.poolCode,
          categoryCode: pool.categoryCode,
          seatType: pool.seatType,
          vacancyBefore: pool.vacancy,
          vacancyAfter: pool.vacancy - 1,
          status: SpotAllocationStatus.ALLOCATED,
          allocatedBy: actor.id,
          allocatedAt: new Date(),
          remarks: dto.remarks?.trim() || null,
        } as SpotAdmissionAllocation,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SPOT_ADMISSION_ALLOCATE',
      module: 'college_operations',
      resourceType: 'spot_admission_allocation',
      resourcePublicId: allocation.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        allocationReference: allocation.allocationReference,
        sessionCode: session.sessionCode,
        poolCode: allocation.poolCode,
        vacancyBefore: allocation.vacancyBefore,
        vacancyAfter: allocation.vacancyAfter,
      },
      meta,
    });

    return allocation;
  }

  async listSpotAllocations(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId?: string,
  ) {
    const scope = await this.resolveScope(actor, headers, collegePublicId);
    const rows = await this.spotAllocationModel.findAll({
      where: {
        admissionCycleId: scope.admissionCycleId,
        ...(scope.collegeId ? { collegeId: scope.collegeId } : {}),
      },
      include: [
        { model: SpotAdmissionSession },
        { model: Application, include: [StudentProfile] },
        { model: CollegeCourseOffering, include: [{ model: CollegeCourse, include: [Course] }] },
      ],
      order: [['allocatedAt', 'DESC']],
    });

    return rows.map((r) => ({
      publicId: r.publicId,
      allocationReference: r.allocationReference,
      sessionCode: r.session?.sessionCode || '—',
      sessionTitle: r.session?.title || '—',
      applicationNumber: r.application?.applicationNumber || '—',
      studentName: r.application?.studentProfile?.fullName || '—',
      programmeName: r.courseOffering?.collegeCourse?.course?.programmeName || '—',
      poolCode: r.poolCode,
      categoryCode: r.categoryCode,
      seatType: r.seatType,
      vacancyBefore: r.vacancyBefore,
      vacancyAfter: r.vacancyAfter,
      status: r.status,
      allocatedAt: r.allocatedAt,
      remarks: r.remarks,
    }));
  }

  // ── 8. Internal Messaging (College ↔ University Sections) ────────────────
  async listCollegeRecipients(actor: AuthenticatedUser) {
    if (isCollegeScopedActor(actor)) {
      throw new ForbiddenException('College users cannot list all university colleges.');
    }
    const rows = await this.sequelize.query<{
      publicId: string;
      collegeCode: string;
      name: string;
      district: string | null;
    }>(
      `
      SELECT
        c.public_id AS publicId,
        c.college_code AS collegeCode,
        c.name AS name,
        c.district AS district
      FROM colleges c
      WHERE c.status = 'ACTIVE'
      ORDER BY c.name ASC
      `,
      { type: QueryTypes.SELECT },
    );
    return rows;
  }

  async listSectionStaffRecipients(actor: AuthenticatedUser) {
    if (isCollegeScopedActor(actor) || isSectionStaffOnlyRoles(actor.roles)) {
      throw new ForbiddenException('Only University Administration can message Section Staff directly.');
    }
    const rows = await this.sequelize.query<{
      publicId: string;
      fullName: string;
      email: string | null;
      mobile: string | null;
    }>(
      `
      SELECT DISTINCT
        u.public_id AS publicId,
        u.full_name AS fullName,
        u.email AS email,
        u.mobile AS mobile
      FROM users u
      INNER JOIN user_roles ur ON ur.user_id = u.id
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE r.code = 'SECTION_STAFF'
        AND u.status = 'ACTIVE'
      ORDER BY u.full_name ASC
      `,
      { type: QueryTypes.SELECT },
    );
    return rows;
  }

  async listConversations(
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: {
      collegePublicId?: string;
      targetType?: 'ALL' | 'COLLEGE' | 'SECTION_STAFF';
      category?: string;
      status?: string;
    },
  ) {
    const scope = await this.resolveScope(actor, headers, query.collegePublicId);
    const isSectionOnly = isSectionStaffOnlyRoles(actor.roles);
    const where: Record<string, unknown> = {
      admissionCycleId: scope.admissionCycleId,
    };

    if (scope.isCollegeActor) {
      where.collegeId = scope.collegeId;
    } else {
      if (query.targetType === 'SECTION_STAFF') {
        where.collegeId = null;
      } else if (query.targetType === 'COLLEGE') {
        where.collegeId = { [Op.ne]: null };
      }
      if (scope.collegeId) {
        where.collegeId = scope.collegeId;
      }
      if (isSectionOnly) {
        // Section Staff see all College threads + direct Admin<->Section Staff threads involving themselves
        const existingOr = where[Op.or as unknown as string];
        if (!existingOr && query.targetType === 'SECTION_STAFF') {
          where[Op.or as unknown as string] = [
            { recipientUserId: actor.id },
            { createdBy: actor.id },
          ];
        } else if (!existingOr && !scope.collegeId && query.targetType !== 'COLLEGE') {
          where[Op.or as unknown as string] = [
            { collegeId: { [Op.ne]: null } },
            { recipientUserId: actor.id },
            { createdBy: actor.id },
          ];
        }
      }
    }

    if (query.category) where.category = query.category;
    if (query.status) where.status = query.status;

    const convs = await this.conversationModel.findAll({
      where,
      include: [
        College,
        { model: User, as: 'recipientUser', attributes: ['publicId', 'fullName', 'email'] },
        {
          model: CollegeSectionMessage,
          where: scope.isCollegeActor ? { isInternalSectionNote: false } : undefined,
          required: false,
          include: [{ model: User, attributes: ['publicId', 'fullName', 'email'] }],
        },
      ],
      order: [['lastMessageAt', 'DESC']],
    });

    return convs.map((c) => {
      const visibleMsgs = [...(c.messages || [])].sort(
        (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime(),
      );
      const firstMsg = visibleMsgs[0] || null;
      const lastMsg = visibleMsgs[visibleMsgs.length - 1] || null;
      const targetType: 'COLLEGE' | 'SECTION_STAFF' = c.collegeId ? 'COLLEGE' : 'SECTION_STAFF';

      let receiverLabel = c.sectionName;
      if (targetType === 'SECTION_STAFF') {
        receiverLabel = c.recipientUser
          ? `Section Staff: ${c.recipientUser.fullName}`
          : c.sectionName;
      } else if (firstMsg?.senderSide === MessageSenderSide.SECTION) {
        receiverLabel = c.college
          ? `${c.college.name}${c.college.collegeCode ? ` (${c.college.collegeCode})` : ''}`
          : 'College';
      } else {
        receiverLabel = c.sectionName || 'University Section';
      }

      return {
        publicId: c.publicId,
        conversationCode: c.conversationCode,
        targetType,
        college: c.college
          ? {
              publicId: c.college.publicId,
              collegeCode: c.college.collegeCode,
              name: c.college.name,
            }
          : null,
        recipientStaff: c.recipientUser
          ? {
              publicId: c.recipientUser.publicId,
              fullName: c.recipientUser.fullName,
              email: c.recipientUser.email,
            }
          : null,
        receiverLabel,
        sectionName: c.sectionName,
        category: c.category,
        priority: c.priority,
        subject: c.subject,
        status: c.status,
        lastMessageAt: c.lastMessageAt,
        unread: scope.isCollegeActor ? c.unreadByCollege : c.unreadBySection,
        startedByName: firstMsg?.sender?.fullName || null,
        startedByEmail: firstMsg?.sender?.email || null,
        startedBySide: firstMsg?.senderSide || null,
        lastSenderName: lastMsg?.sender?.fullName || null,
        lastSenderEmail: lastMsg?.sender?.email || null,
        lastSenderSide: lastMsg?.senderSide || null,
        lastMessagePreview: lastMsg?.body ? lastMsg.body.slice(0, 120) : null,
        messageCount: visibleMsgs.length,
        createdAt: c.createdAt,
      };
    });
  }

  async createConversation(
    dto: CreateConversationDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const scope = await this.resolveScope(actor, headers, dto.collegePublicId);
    const isCollege = isCollegeScopedActor(actor);

    let collegeId: number | null = null;
    let recipientUserId: number | null = null;

    if (!isCollege && dto.recipientUserPublicId) {
      if (isSectionStaffOnlyRoles(actor.roles)) {
        throw new ForbiddenException(
          'Section Staff can only start new messages with Colleges. You can reply to messages sent to you by Admin.',
        );
      }
      const recipient = await this.sequelize.models.User.findOne({
        where: { publicId: dto.recipientUserPublicId },
      }) as User | null;
      if (!recipient) {
        throw new NotFoundException('Selected Section Staff recipient not found.');
      }
      recipientUserId = recipient.id;
    } else {
      collegeId = await this.getCollegeIdForMutation(actor, dto.collegePublicId);
    }

    const linkedApp = dto.linkedApplicationPublicId
      ? await this.applicationModel.findOne({
          where: { publicId: dto.linkedApplicationPublicId },
        })
      : null;
    const linkedMemo = dto.linkedDefectMemoPublicId
      ? await this.defectMemoModel.findOne({
          where: { publicId: dto.linkedDefectMemoPublicId },
        })
      : null;
    const linkedSpot = dto.linkedSpotSessionPublicId
      ? await this.spotSessionModel.findOne({
          where: { publicId: dto.linkedSpotSessionPublicId },
        })
      : null;

    const conversationCode = `MSG-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.sequelize.transaction(async (transaction) => {
      const conv = await this.conversationModel.create(
        {
          conversationCode,
          admissionTypeId: scope.admissionTypeId,
          admissionCycleId: scope.admissionCycleId,
          collegeId,
          recipientUserId,
          sectionName: dto.sectionName.trim() || 'University Admission Section',
          category: dto.category,
          priority: dto.priority,
          subject: dto.subject.trim(),
          linkedApplicationId: linkedApp?.id || null,
          linkedDefectMemoId: linkedMemo?.id || null,
          linkedSpotSessionId: linkedSpot?.id || null,
          status: recipientUserId
            ? ConversationStatus.AWAITING_SECTION
            : isCollege
              ? ConversationStatus.AWAITING_SECTION
              : ConversationStatus.AWAITING_COLLEGE,
          createdBy: actor.id,
          lastMessageAt: new Date(),
          unreadByCollege: Boolean(collegeId && !isCollege),
          unreadBySection: Boolean(recipientUserId || isCollege),
        } as CollegeSectionConversation,
        { transaction },
      );

      await this.messageModel.create(
        {
          conversationId: conv.id,
          senderUserId: actor.id,
          senderSide: isCollege
            ? MessageSenderSide.COLLEGE
            : MessageSenderSide.SECTION,
          body: dto.body.trim(),
          isInternalSectionNote: false,
          sentAt: new Date(),
        } as CollegeSectionMessage,
        { transaction },
      );

      return conv;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_SECTION_CONVERSATION_CREATE',
      module: 'college_operations',
      resourceType: 'conversation',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        conversationCode,
        targetType: recipientUserId ? 'SECTION_STAFF' : 'COLLEGE',
        sectionName: created.sectionName,
        category: created.category,
      },
      meta,
    });

    return this.getConversationDetails(created.publicId, actor);
  }

  async getConversationDetails(
    conversationPublicId: string,
    actor: AuthenticatedUser,
  ) {
    const conv = await this.conversationModel.findOne({
      where: { publicId: conversationPublicId },
      include: [
        College,
        { model: User, as: 'recipientUser', attributes: ['publicId', 'fullName', 'email'] },
      ],
    });
    if (!conv) throw new NotFoundException('Conversation not found.');

    const isCollege = isCollegeScopedActor(actor);
    if (conv.collegeId) {
      await this.collegesService.assertCollegeAccess(actor, conv.collegeId);
    } else {
      if (isCollege) {
        throw new ForbiddenException('Access denied to internal section staff conversation.');
      }
      if (
        isSectionStaffOnlyRoles(actor.roles) &&
        conv.recipientUserId !== actor.id &&
        conv.createdBy !== actor.id
      ) {
        throw new ForbiddenException('Access denied to another staff member conversation.');
      }
    }

    if (isCollege && conv.unreadByCollege) {
      conv.unreadByCollege = false;
      await conv.save();
    } else if (!isCollege && conv.unreadBySection) {
      conv.unreadBySection = false;
      await conv.save();
    }

    const msgWhere: Record<string, unknown> = { conversationId: conv.id };
    if (isCollege) {
      // NEVER expose internal section-only notes to college users
      msgWhere.isInternalSectionNote = false;
    }

    const messages = await this.messageModel.findAll({
      where: msgWhere,
      include: [{ model: User, attributes: ['publicId', 'fullName', 'email'] }],
      order: [['sentAt', 'ASC']],
    });

    const firstMsg = messages[0] || null;
    const targetType: 'COLLEGE' | 'SECTION_STAFF' = conv.collegeId ? 'COLLEGE' : 'SECTION_STAFF';
    let receiverLabel = conv.sectionName;
    if (targetType === 'SECTION_STAFF') {
      receiverLabel = conv.recipientUser
        ? `Section Staff: ${conv.recipientUser.fullName}`
        : conv.sectionName;
    } else if (firstMsg?.senderSide === MessageSenderSide.SECTION) {
      receiverLabel = conv.college
        ? `${conv.college.name}${conv.college.collegeCode ? ` (${conv.college.collegeCode})` : ''}`
        : 'College';
    } else {
      receiverLabel = conv.sectionName || 'University Section';
    }

    return {
      publicId: conv.publicId,
      conversationCode: conv.conversationCode,
      targetType,
      college: conv.college
        ? {
            publicId: conv.college.publicId,
            collegeCode: conv.college.collegeCode,
            name: conv.college.name,
          }
        : null,
      recipientStaff: conv.recipientUser
        ? {
            publicId: conv.recipientUser.publicId,
            fullName: conv.recipientUser.fullName,
            email: conv.recipientUser.email,
          }
        : null,
      receiverLabel,
      startedByName: firstMsg?.sender?.fullName || null,
      startedByEmail: firstMsg?.sender?.email || null,
      startedBySide: firstMsg?.senderSide || null,
      sectionName: conv.sectionName,
      category: conv.category,
      priority: conv.priority,
      subject: conv.subject,
      status: conv.status,
      lastMessageAt: conv.lastMessageAt,
      messages: messages.map((m) => ({
        publicId: m.publicId,
        senderSide: m.senderSide,
        senderName: m.sender?.fullName || 'User',
        senderEmail: m.sender?.email || null,
        sectionName: m.senderSide === MessageSenderSide.SECTION ? conv.sectionName : null,
        body: m.body,
        isInternalSectionNote: m.isInternalSectionNote,
        sentAt: m.sentAt,
      })),
    };
  }

  async replyToConversation(
    conversationPublicId: string,
    dto: ReplyConversationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const conv = await this.conversationModel.findOne({
      where: { publicId: conversationPublicId },
    });
    if (!conv) throw new NotFoundException('Conversation not found.');

    const isCollege = isCollegeScopedActor(actor);
    if (conv.collegeId) {
      await this.collegesService.assertCollegeAccess(actor, conv.collegeId);
    } else {
      if (isCollege) {
        throw new ForbiddenException('Access denied to internal section staff conversation.');
      }
      if (
        isSectionStaffOnlyRoles(actor.roles) &&
        conv.recipientUserId !== actor.id &&
        conv.createdBy !== actor.id
      ) {
        throw new ForbiddenException('Access denied to another staff member conversation.');
      }
    }

    const isInternalNote = !isCollege && Boolean(dto.isInternalSectionNote);

    await this.sequelize.transaction(async (transaction) => {
      await this.messageModel.create(
        {
          conversationId: conv.id,
          senderUserId: actor.id,
          senderSide: isCollege
            ? MessageSenderSide.COLLEGE
            : MessageSenderSide.SECTION,
          body: dto.body.trim(),
          isInternalSectionNote: isInternalNote,
          sentAt: new Date(),
        } as CollegeSectionMessage,
        { transaction },
      );

      conv.lastMessageAt = new Date();
      if (!isInternalNote) {
        if (!conv.collegeId) {
          conv.unreadBySection = true;
          conv.status = dto.status || ConversationStatus.AWAITING_SECTION;
        } else if (isCollege) {
          conv.unreadBySection = true;
          conv.status = dto.status || ConversationStatus.AWAITING_SECTION;
        } else {
          conv.unreadByCollege = true;
          conv.status = dto.status || ConversationStatus.AWAITING_COLLEGE;
        }
      } else if (dto.status) {
        conv.status = dto.status;
      }
      await conv.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_SECTION_MESSAGE_REPLY',
      module: 'college_operations',
      resourceType: 'conversation',
      resourcePublicId: conv.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        conversationCode: conv.conversationCode,
        isInternalSectionNote: isInternalNote,
      },
      meta,
    });

    return this.getConversationDetails(conv.publicId, actor);
  }

  // ── 9. Audited College Registers / Reports ────────────────────────────────
  async getCollegeReport(
    reportType: string,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    collegePublicId: string | undefined,
    meta: RequestMeta,
  ) {
    let rows: unknown[] = [];
    switch (reportType) {
      case 'allotted':
        rows = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, limit: 100 })).items;
        break;
      case 'reported':
        rows = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, filter: 'reported', limit: 100 })).items;
        break;
      case 'admitted':
        rows = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, filter: 'admitted', limit: 100 })).items;
        break;
      case 'defects':
        rows = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, filter: 'defects', limit: 100 })).items;
        break;
      case 'document_verifications': {
        const list = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, limit: 100 })).items;
        rows = list.map((r) => ({
          applicationNumber: r.applicationNumber,
          studentName: r.studentName,
          programmeName: r.programmeName,
          reportingStatus: r.reportingStatus,
          documentVerificationStatus: r.documentVerificationStatus,
          openDefectCount: r.openDefectCount,
          overallStatus: r.overallStatus,
        }));
        break;
      }
      case 'joining': {
        const list = (await this.listCollegeAdmissions(actor, headers, { collegePublicId, limit: 100 })).items;
        rows = list.map((r) => ({
          applicationNumber: r.applicationNumber,
          studentName: r.studentName,
          programmeName: r.programmeName,
          poolCode: r.poolCode,
          categoryCode: r.categoryCode,
          paymentStatus: r.paymentStatus,
          reportingStatus: r.reportingStatus,
          documentVerificationStatus: r.documentVerificationStatus,
          joiningStatus: r.joiningStatus,
          overallStatus: r.overallStatus,
        }));
        break;
      }
      case 'staff': {
        const scope = await this.resolveScope(actor, headers, collegePublicId);
        if (scope.collegeId) {
          const college = await this.collegeModel.findByPk(scope.collegeId);
          if (college) {
            rows = await this.collegesService.getCollegeStaff(college.publicId, actor);
          }
        }
        break;
      }
      case 'vacancies':
        rows = await this.getSeatMatrixAndVacancies(actor, headers, collegePublicId);
        break;
      case 'quota_admissions':
        rows = await this.getQuotaAdmissions(actor, headers, collegePublicId);
        break;
      case 'transfers':
        rows = await this.listTransfers(actor, headers, { collegePublicId });
        break;
      case 'transfer_certificates':
        rows = await this.listTransferCertificates(actor, headers, collegePublicId);
        break;
      case 'spot_admissions':
        rows = await this.listSpotAllocations(actor, headers, collegePublicId);
        break;
      case 'messages':
        rows = await this.listConversations(actor, headers, { collegePublicId });
        break;
      default:
        throw new BadRequestException(`Unsupported college report type '${reportType}'.`);
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_REPORT_EXPORT',
      module: 'college_operations',
      resourceType: 'report',
      resourcePublicId: reportType,
      outcome: AuditOutcome.SUCCESS,
      summary: { reportType, rowCount: rows.length },
      meta,
    });

    return {
      reportType,
      generatedAt: new Date().toISOString(),
      rowCount: rows.length,
      rows,
    };
  }
}
