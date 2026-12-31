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
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { Application, ApplicationStatus } from '../applications/models/application.model';
import {
  ApplicationPayment,
  PaymentGatewayMode,
  PaymentMethodType,
  PaymentTransactionStatus,
} from '../applications/models/application-payment.model';
import { StudentProfile, StudentGender } from '../student-profiles/models/student-profile.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
import {
  AllotmentRoundStatus,
  AllotmentRoundType,
  StudentAllotmentStatus,
} from '../allotment/models/allotment.enums';
import { AdmissionConfirmation } from '../admission-confirmation/models/admission-confirmation.model';
import { AdmissionPaymentTransaction } from '../admission-confirmation/models/admission-payment-transaction.model';
import {
  AdmissionPaymentStatus,
  CollegeReportingStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
  SbiTransactionInternalStatus,
} from '../admission-confirmation/models/admission-confirmation.enums';
import { SpotAdmissionSession } from '../college-operations/models/spot-admission-session.model';
import { SpotSessionStatus } from '../college-operations/models/college-operations.enums';
import { CollegeSectionConversation } from '../college-operations/models/college-section-conversation.model';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequestMeta, buildPaginationMeta } from '../../common/utils/security.util';
import { SectionProfileVerification } from './models/section-profile-verification.model';
import { StudentCorrectionRequest } from './models/student-correction-request.model';
import { AdmissionRefundRequest } from './models/admission-refund-request.model';
import { TrialRegistration } from './models/trial-registration.model';
import { SectionAdmissionMemo } from './models/section-admission-memo.model';
import { SpecialAdmissionRoute } from './models/special-admission-route.model';
import { SpecialRouteApplication } from './models/special-route-application.model';
import {
  CorrectionRequestStatus,
  RefundProcessingMode,
  RefundRequestStatus,
  SectionMemoStatus,
  SectionMemoType,
  SpecialRouteApplicationStatus,
  SpecialRouteStatus,
  TrialRegistrationStatus,
} from './models/section-admin.enums';
import {
  ControlledEditStudentProfileDto,
  CreateCorrectionRequestDto,
  CreateRefundRequestDto,
  CreateSectionMemoDto,
  CreateSpecialRouteApplicationDto,
  CreateSpecialRouteDto,
  CreateTrialRegistrationDto,
  DecideCorrectionRequestDto,
  DecideSectionMemoDto,
  EvaluateSpecialRouteApplicationDto,
  ReviewRefundRequestDto,
  StudentPayCorrectionFeeDto,
  StudentSubmitProfileCorrectionDto,
  StudentSubmitReconsiderDto,
  StudentSubmitRefundDto,
  VerifyStudentProfileDto,
} from './dto/section-admin.dto';

const ALLOWED_PROFILE_FIELDS = new Set([
  'fullName',
  'dateOfBirth',
  'gender',
  'nationality',
  'placeOfBirth',
  'alternateMobile',
  'guardianName',
  'guardianMobile',
]);

function toPaise(amountStr: string): number {
  const num = Number(amountStr);
  if (!Number.isFinite(num) || num < 0) {
    throw new BadRequestException(`Invalid monetary amount '${amountStr}'.`);
  }
  return Math.round(num * 100);
}

@Injectable()
export class SectionAdminService {
  constructor(
    @InjectModel(AdmissionCycle) private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(AdmissionType) private readonly typeModel: typeof AdmissionType,
    @InjectModel(Application) private readonly applicationModel: typeof Application,
    @InjectModel(ApplicationPayment)
    private readonly applicationPaymentModel: typeof ApplicationPayment,
    @InjectModel(StudentProfile) private readonly profileModel: typeof StudentProfile,
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(Course) private readonly courseModel: typeof Course,
    @InjectModel(StudentAllotment) private readonly allotmentModel: typeof StudentAllotment,
    @InjectModel(AllotmentRound) private readonly allotmentRoundModel: typeof AllotmentRound,
    @InjectModel(AdmissionConfirmation)
    private readonly confirmationModel: typeof AdmissionConfirmation,
    @InjectModel(AdmissionPaymentTransaction)
    private readonly paymentTxModel: typeof AdmissionPaymentTransaction,
    @InjectModel(SpotAdmissionSession)
    private readonly spotSessionModel: typeof SpotAdmissionSession,
    @InjectModel(CollegeSectionConversation)
    private readonly conversationModel: typeof CollegeSectionConversation,
    @InjectModel(SectionProfileVerification)
    private readonly verificationModel: typeof SectionProfileVerification,
    @InjectModel(StudentCorrectionRequest)
    private readonly correctionModel: typeof StudentCorrectionRequest,
    @InjectModel(AdmissionRefundRequest)
    private readonly refundModel: typeof AdmissionRefundRequest,
    @InjectModel(TrialRegistration)
    private readonly trialModel: typeof TrialRegistration,
    @InjectModel(SectionAdmissionMemo)
    private readonly memoModel: typeof SectionAdmissionMemo,
    @InjectModel(SpecialAdmissionRoute)
    private readonly specialRouteModel: typeof SpecialAdmissionRoute,
    @InjectModel(SpecialRouteApplication)
    private readonly specialRouteAppModel: typeof SpecialRouteApplication,
    private readonly auditLogsService: AuditLogsService,
    private readonly sequelize: Sequelize,
  ) {}

  private async resolveCycle(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }): Promise<AdmissionCycle> {
    let cycle: AdmissionCycle | null = null;
    if (headers.admissionCycleId) {
      cycle = await this.cycleModel.findOne({
        where: { publicId: headers.admissionCycleId },
      });
    }
    if (!cycle && headers.admissionTypeId) {
      const at = await this.typeModel.findOne({
        where: { publicId: headers.admissionTypeId },
      });
      if (at) {
        cycle = await this.cycleModel.findOne({
          where: { admissionTypeId: at.id },
          order: [['createdAt', 'DESC']],
        });
      }
    }
    if (!cycle) {
      cycle = await this.cycleModel.findOne({
        order: [['createdAt', 'DESC']],
      });
    }
    if (!cycle) {
      throw new BadRequestException('No active admission cycle configured.');
    }
    return cycle;
  }

  // ── 1. Live Section Dashboard & Statistics (Trial data strictly excluded) ─
  async getDashboardAndStatistics(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);

    const apps = await this.applicationModel.findAll({
      where: { admissionTypeId: cycle.admissionTypeId },
      attributes: ['id', 'status'],
    });
    const draftApps = apps.filter((a) => a.status === ApplicationStatus.DRAFT).length;
    const submittedApps = apps.filter(
      (a) =>
        a.status === ApplicationStatus.SUBMITTED ||
        a.status === ApplicationStatus.COMPLETED ||
        a.status === ApplicationStatus.AWAITING_PAYMENT,
    ).length;

    const allottedCount = await this.allotmentModel.count({
      where: { admissionCycleId: cycle.id, isCurrent: true },
    });

    const confirmations = await this.confirmationModel.findAll({
      where: { admissionCycleId: cycle.id },
    });
    const confIds = confirmations.map((c) => c.id);

    const txs =
      confIds.length > 0
        ? await this.paymentTxModel.findAll({
            where: { admissionConfirmationId: { [Op.in]: confIds } },
          })
        : [];

    const verifiedPaymentsPaise = txs
      .filter((t) => t.internalStatus === SbiTransactionInternalStatus.SUCCESS && t.serverVerified)
      .reduce((acc, t) => acc + toPaise(t.requestedAmountInr), 0);

    const openCorrections = await this.correctionModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: {
          [Op.in]: [
            CorrectionRequestStatus.SUBMITTED,
            CorrectionRequestStatus.UNDER_REVIEW,
            CorrectionRequestStatus.MORE_INFO_REQUIRED,
          ],
        },
      },
    });

    const pendingRefunds = await this.refundModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: {
          [Op.in]: [
            RefundRequestStatus.REQUESTED,
            RefundRequestStatus.UNDER_REVIEW,
            RefundRequestStatus.APPROVED,
            RefundRequestStatus.INITIATED,
          ],
        },
      },
    });

    const refundedCount = await this.refundModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: RefundRequestStatus.RECONCILED_SUCCESS,
      },
    });

    const pendingMemos = await this.memoModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: SectionMemoStatus.PENDING_APPROVAL,
      },
    });

    const activeSpotSessions = await this.spotSessionModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: SpotSessionStatus.ACTIVE,
      },
    });

    const unreadCollegeMessages = await this.conversationModel.count({
      where: {
        admissionCycleId: cycle.id,
        unreadBySection: true,
      },
    });

    const activeSpecialRoutes = await this.specialRouteModel.count({
      where: {
        admissionCycleId: cycle.id,
        status: SpecialRouteStatus.ACTIVE,
      },
    });

    const pendingSpecialClaims = await this.specialRouteAppModel.count({
      where: {
        status: {
          [Op.in]: [
            SpecialRouteApplicationStatus.SUBMITTED,
            SpecialRouteApplicationStatus.UNDER_REVIEW,
          ],
        },
      },
    });

    return {
      admissionCyclePublicId: cycle.publicId,
      cycleName: cycle.name,
      statistics: {
        totalApplications: apps.length,
        draftApplications: draftApps,
        submittedOrCompletedApplications: submittedApps,
        allottedStudents: allottedCount,
        reportedAtCollege: confirmations.filter(
          (c) => c.reportingStatus === CollegeReportingStatus.REPORTED,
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
        paymentsSuccessfulCount: txs.filter(
          (t) => t.internalStatus === SbiTransactionInternalStatus.SUCCESS && t.serverVerified,
        ).length,
        paymentsPendingCount: txs.filter(
          (t) =>
            t.internalStatus === SbiTransactionInternalStatus.INITIATED ||
            t.internalStatus === SbiTransactionInternalStatus.PENDING,
        ).length,
        paymentsFailedCount: txs.filter(
          (t) => t.internalStatus === SbiTransactionInternalStatus.FAILED,
        ).length,
        verifiedPaymentsTotalInr: (verifiedPaymentsPaise / 100).toFixed(2),
        pendingRefunds,
        refundedCount,
        openCorrections,
        pendingMemos,
        activeSpotSessions,
        unreadCollegeMessages,
        activeSpecialRoutes,
        pendingSpecialClaims,
      },
      note: 'Trial registrations are isolated in sandbox storage and strictly excluded from official statistics.',
      generatedAt: new Date().toISOString(),
    };
  }

  // ── 2. Section Student Search, Profile Verification & Controlled Edit ─────
  async searchStudents(
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    query: { search?: string; status?: string; page?: number; limit?: number },
  ) {
    const cycle = await this.resolveCycle(headers);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const where: Record<string, unknown> = {
      admissionTypeId: cycle.admissionTypeId,
    };
    if (query.status) where.status = query.status;

    const apps = await this.applicationModel.findAll({
      where,
      include: [StudentProfile],
      order: [['createdAt', 'DESC']],
    });

    let rows = apps.map((a) => ({
      applicationPublicId: a.publicId,
      applicationNumber: a.applicationNumber,
      status: a.status,
      fullName: a.studentProfile?.fullName || '—',
      dateOfBirth: a.studentProfile?.dateOfBirth || null,
      gender: a.studentProfile?.gender || null,
      nationality: a.studentProfile?.nationality || null,
      guardianName: a.studentProfile?.guardianName || null,
      guardianMobile: a.studentProfile?.guardianMobile || null,
      createdAt: a.createdAt,
    }));

    if (query.search) {
      const q = query.search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.applicationNumber.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q),
      );
    }

    const offset = (page - 1) * limit;
    return {
      items: rows.slice(offset, offset + limit),
      meta: buildPaginationMeta(page, limit, rows.length),
    };
  }

  async verifyStudentProfile(
    applicationPublicId: string,
    dto: VerifyStudentProfileDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const app = await this.applicationModel.findOne({
      where: { publicId: applicationPublicId },
    });
    if (!app) throw new NotFoundException('Application not found.');

    const record = await this.verificationModel.create({
      applicationId: app.id,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      fieldOrSection: dto.fieldOrSection.trim(),
      outcome: dto.outcome,
      remarks: dto.remarks.trim(),
      evidenceReference: dto.evidenceReference?.trim() || null,
      verifiedBy: actor.id,
      verifiedAt: new Date(),
    } as SectionProfileVerification);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SECTION_PROFILE_VERIFY',
      module: 'section_admin',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        fieldOrSection: record.fieldOrSection,
        outcome: record.outcome,
      },
      meta,
    });

    return record;
  }

  async controlledEditStudentProfile(
    applicationPublicId: string,
    dto: ControlledEditStudentProfileDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (!ALLOWED_PROFILE_FIELDS.has(dto.fieldName)) {
      throw new BadRequestException(
        `Field '${dto.fieldName}' is not editable via controlled profile edit. Allowed fields: ${Array.from(ALLOWED_PROFILE_FIELDS).join(', ')}.`,
      );
    }

    const app = await this.applicationModel.findOne({
      where: { publicId: applicationPublicId },
      include: [StudentProfile],
    });
    if (!app || !app.studentProfile) {
      throw new NotFoundException('Application or student profile not found.');
    }

    const profile = app.studentProfile;
    const beforeValue = this.applyProfileFieldUpdate(profile, dto.fieldName, dto.newValue);
    await profile.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SECTION_PROFILE_CONTROLLED_EDIT',
      module: 'section_admin',
      resourceType: 'student_profile',
      resourcePublicId: profile.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: app.applicationNumber,
        fieldName: dto.fieldName,
        beforeValue,
        afterValue: dto.newValue,
        reason: dto.reason.trim(),
        affectsEligibilityOrIndex: Boolean(dto.affectsEligibilityOrIndex),
      },
      meta,
    });

    return {
      applicationPublicId: app.publicId,
      fieldName: dto.fieldName,
      beforeValue,
      afterValue: dto.newValue,
      recalculationRequired: Boolean(dto.affectsEligibilityOrIndex),
    };
  }

  private applyProfileFieldUpdate(
    profile: StudentProfile,
    fieldName: string,
    newValue: string,
  ): string | null {
    const trimmed = newValue.trim();
    switch (fieldName) {
      case 'fullName': {
        const old = profile.fullName;
        profile.fullName = trimmed;
        return old;
      }
      case 'dateOfBirth': {
        const old = profile.dateOfBirth;
        profile.dateOfBirth = trimmed;
        return old;
      }
      case 'gender': {
        if (!Object.values(StudentGender).includes(trimmed as StudentGender)) {
          throw new BadRequestException(`Invalid gender value '${trimmed}'.`);
        }
        const old = profile.gender;
        profile.gender = trimmed as StudentGender;
        return old;
      }
      case 'nationality': {
        const old = profile.nationality;
        profile.nationality = trimmed;
        return old;
      }
      case 'placeOfBirth': {
        const old = profile.placeOfBirth;
        profile.placeOfBirth = trimmed;
        return old;
      }
      case 'alternateMobile': {
        const old = profile.alternateMobile;
        profile.alternateMobile = trimmed;
        return old;
      }
      case 'guardianName': {
        const old = profile.guardianName;
        profile.guardianName = trimmed;
        return old;
      }
      case 'guardianMobile': {
        const old = profile.guardianMobile;
        profile.guardianMobile = trimmed;
        return old;
      }
      default:
        throw new BadRequestException(`Unsupported profile field '${fieldName}'.`);
    }
  }

  // ── 3. Student Correction Requests (Atomic Apply on Approval) ─────────────
  async listCorrectionRequests(
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    status?: string,
  ) {
    const cycle = await this.resolveCycle(headers);
    const where: Record<string, unknown> = { admissionCycleId: cycle.id };
    if (status) where.status = status;

    const rows = await this.correctionModel.findAll({
      where,
      include: [{ model: Application, include: [StudentProfile] }],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((r) => ({
      publicId: r.publicId,
      requestNumber: r.requestNumber,
      applicationPublicId: r.application?.publicId || null,
      applicationNumber: r.application?.applicationNumber || '—',
      studentName: r.application?.studentProfile?.fullName || '—',
      fieldName: r.fieldName,
      existingValue: r.existingValue,
      requestedValue: r.requestedValue,
      explanation: r.explanation,
      affectsEligibilityOrIndex: r.affectsEligibilityOrIndex,
      status: r.status,
      decisionRemarks: r.decisionRemarks,
      appliedAt: r.appliedAt,
      createdAt: r.createdAt,
    }));
  }

  async createCorrectionRequest(
    dto: CreateCorrectionRequestDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    if (!ALLOWED_PROFILE_FIELDS.has(dto.fieldName)) {
      throw new BadRequestException(
        `Field '${dto.fieldName}' is not supported for profile correction requests.`,
      );
    }
    const cycle = await this.resolveCycle(headers);
    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
      include: [StudentProfile],
    });
    if (!app || !app.studentProfile) {
      throw new NotFoundException('Application not found.');
    }

    const conflicting = await this.correctionModel.findOne({
      where: {
        applicationId: app.id,
        fieldName: dto.fieldName,
        status: {
          [Op.in]: [
            CorrectionRequestStatus.SUBMITTED,
            CorrectionRequestStatus.UNDER_REVIEW,
            CorrectionRequestStatus.MORE_INFO_REQUIRED,
          ],
        },
      },
    });
    if (conflicting) {
      throw new ConflictException(
        `An active correction request (${conflicting.requestNumber}) already exists for field '${dto.fieldName}'.`,
      );
    }

    const existingValue = String(
      (app.studentProfile as unknown as Record<string, unknown>)[dto.fieldName] ?? '',
    );
    const requestNumber = `COR-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.correctionModel.create({
      requestNumber,
      applicationId: app.id,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      fieldName: dto.fieldName,
      existingValue,
      requestedValue: dto.requestedValue.trim(),
      explanation: dto.explanation.trim(),
      evidenceReference: dto.evidenceReference?.trim() || null,
      affectsEligibilityOrIndex: Boolean(dto.affectsEligibilityOrIndex),
      status: CorrectionRequestStatus.SUBMITTED,
      requestedBy: actor.id,
    } as StudentCorrectionRequest);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'CORRECTION_REQUEST_CREATE',
      module: 'section_admin',
      resourceType: 'correction_request',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { requestNumber, fieldName: created.fieldName },
      meta,
    });

    return created;
  }

  async decideCorrectionRequest(
    requestPublicId: string,
    dto: DecideCorrectionRequestDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const reqRecord = await this.correctionModel.findOne({
      where: { publicId: requestPublicId },
      include: [{ model: Application, include: [StudentProfile] }],
    });
    if (!reqRecord) throw new NotFoundException('Correction request not found.');

    if (
      reqRecord.status === CorrectionRequestStatus.APPLIED ||
      reqRecord.status === CorrectionRequestStatus.REJECTED ||
      reqRecord.status === CorrectionRequestStatus.CLOSED
    ) {
      throw new ConflictException(`Correction request is already finalized (${reqRecord.status}).`);
    }

    let beforeValue: string | null = reqRecord.existingValue;

    await this.sequelize.transaction(async (transaction) => {
      reqRecord.decidedBy = actor.id;
      reqRecord.decidedAt = new Date();
      reqRecord.decisionRemarks = dto.remarks.trim();

      if (dto.decision === CorrectionRequestStatus.APPROVED) {
        const profile = reqRecord.application?.studentProfile;
        if (!profile) {
          throw new BadRequestException('Cannot apply correction: student profile missing.');
        }
        beforeValue = this.applyProfileFieldUpdate(
          profile,
          reqRecord.fieldName,
          reqRecord.requestedValue,
        );
        await profile.save({ transaction });

        reqRecord.status = CorrectionRequestStatus.APPLIED;
        reqRecord.appliedAt = new Date();
        reqRecord.recalculationTriggered = reqRecord.affectsEligibilityOrIndex;
      } else {
        reqRecord.status = dto.decision;
      }

      await reqRecord.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `CORRECTION_REQUEST_${reqRecord.status}`,
      module: 'section_admin',
      resourceType: 'correction_request',
      resourcePublicId: reqRecord.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        requestNumber: reqRecord.requestNumber,
        fieldName: reqRecord.fieldName,
        beforeValue,
        afterValue: reqRecord.requestedValue,
        status: reqRecord.status,
      },
      meta,
    });

    return reqRecord;
  }

  // ── 4. Refund Management (Level 9 Integrated, Decimal-Safe, Maker-Checker)
  async listRefundRequests(
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    status?: string,
  ) {
    const cycle = await this.resolveCycle(headers);
    const where: Record<string, unknown> = { admissionCycleId: cycle.id };
    if (status) where.status = status;

    const rows = await this.refundModel.findAll({
      where,
      include: [
        { model: Application, include: [StudentProfile] },
        { model: AdmissionPaymentTransaction },
        { model: ApplicationPayment },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((r) => ({
      publicId: r.publicId,
      refundReference: r.refundReference,
      applicationNumber: r.application?.applicationNumber || '—',
      studentName: r.application?.studentProfile?.fullName || '—',
      paymentSourceType: r.paymentSourceType || 'UNIVERSITY_ADMISSION_FEE',
      paymentLabel:
        r.paymentLabel ||
        (r.paymentSourceType === 'APPLICATION_FEE'
          ? 'Application Fee'
          : r.paymentSourceType === 'CORRECTION_FEE'
            ? 'Correction Fee'
            : 'University Admission Fee'),
      merchantOrderNo:
        r.paymentTransaction?.merchantOrderNo ||
        r.applicationPayment?.merchantOrderNo ||
        '—',
      receiptNumber: r.applicationPayment?.receiptNumber || null,
      sbiTransactionRef:
        r.paymentTransaction?.sbiTransactionRef ||
        r.applicationPayment?.bankReferenceNo ||
        null,
      paidAmountInr: r.paidAmountInr,
      requestedAmountInr: r.requestedAmountInr,
      approvedAmountInr: r.approvedAmountInr,
      processingMode: r.processingMode,
      financeOrGatewayReference: r.financeOrGatewayReference,
      status: r.status,
      reason: r.reason,
      policyReference: r.policyReference,
      remarks: r.remarks,
      bankDetails:
        r.bankAccountNumber || r.bankAccountHolder || r.bankName
          ? {
              accountHolder: r.bankAccountHolder || '',
              bankName: r.bankName || '',
              accountNumber: r.bankAccountNumber || '',
              ifscCode: r.bankIfscCode || '',
              branch: r.bankBranch || null,
            }
          : null,
      createdAt: r.createdAt,
      reviewedAt: r.reviewedAt,
      reconciledAt: r.reconciledAt,
    }));
  }

  async listStudentRefunds(actor: AuthenticatedUser) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      return { eligiblePayments: [], refundRequests: [] };
    }

    const apps = await this.applicationModel.findAll({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (apps.length === 0) {
      return { eligiblePayments: [], refundRequests: [] };
    }
    const appIds = apps.map((a) => a.id);

    // 1. Paid application / correction payments
    const appPayments = await this.applicationPaymentModel.findAll({
      where: {
        applicationId: { [Op.in]: appIds },
        status: PaymentTransactionStatus.SUCCESS,
      },
      order: [['paidAt', 'DESC']],
    });

    // 2. Paid Level 9 university admission payments
    const confirmations = await this.confirmationModel.findAll({
      where: { applicationId: { [Op.in]: appIds } },
      attributes: ['id', 'applicationId'],
    });
    const confIds = confirmations.map((c) => c.id);
    const l9Payments =
      confIds.length > 0
        ? await this.paymentTxModel.findAll({
            where: {
              admissionConfirmationId: { [Op.in]: confIds },
              internalStatus: SbiTransactionInternalStatus.SUCCESS,
              serverVerified: true,
            },
            order: [['verifiedAt', 'DESC']],
          })
        : [];

    // 3. Existing student refund requests
    const refunds = await this.refundModel.findAll({
      where: { applicationId: { [Op.in]: appIds } },
      include: [
        { model: Application, attributes: ['applicationNumber'] },
        { model: AdmissionPaymentTransaction },
        { model: ApplicationPayment },
      ],
      order: [['createdAt', 'DESC']],
    });

    const activeRefundAppPayIds = new Set(
      refunds
        .filter(
          (r) =>
            r.applicationPaymentId &&
            r.status !== RefundRequestStatus.REJECTED &&
            r.status !== RefundRequestStatus.FAILED,
        )
        .map((r) => r.applicationPaymentId!),
    );
    const activeRefundL9TxIds = new Set(
      refunds
        .filter(
          (r) =>
            r.paymentTransactionId &&
            r.status !== RefundRequestStatus.REJECTED &&
            r.status !== RefundRequestStatus.FAILED,
        )
        .map((r) => r.paymentTransactionId!),
    );

    const eligiblePayments = [
      ...appPayments.map((p) => {
        const isCorrection = p.feeCategory === 'CORRECTION_FEE';
        const sourceType = isCorrection ? 'CORRECTION_FEE' : 'APPLICATION_FEE';
        return {
          paymentSourceType: sourceType as
            | 'APPLICATION_FEE'
            | 'CORRECTION_FEE'
            | 'UNIVERSITY_ADMISSION_FEE',
          paymentPublicId: p.publicId,
          label: isCorrection
            ? `Correction Fee${p.receiptNumber ? ` · ${p.receiptNumber}` : ''}`
            : `Application Fee${p.receiptNumber ? ` · ${p.receiptNumber}` : ''}`,
          merchantOrderNo: p.merchantOrderNo,
          receiptNumber: p.receiptNumber,
          amountInr: p.amountInr,
          paidAt: p.paidAt,
          alreadyRefundRequested: activeRefundAppPayIds.has(p.id),
        };
      }),
      ...l9Payments.map((tx) => ({
        paymentSourceType: 'UNIVERSITY_ADMISSION_FEE' as const,
        paymentPublicId: tx.publicId,
        label: `University Admission Fee · ${tx.merchantOrderNo}`,
        merchantOrderNo: tx.merchantOrderNo,
        receiptNumber: tx.sbiTransactionRef || null,
        amountInr: tx.requestedAmountInr,
        paidAt: tx.verifiedAt || tx.createdAt,
        alreadyRefundRequested: activeRefundL9TxIds.has(tx.id),
      })),
    ];

    return {
      eligiblePayments,
      refundRequests: refunds.map((r) => ({
        publicId: r.publicId,
        refundReference: r.refundReference,
        applicationNumber: r.application?.applicationNumber || '—',
        paymentSourceType: r.paymentSourceType || 'UNIVERSITY_ADMISSION_FEE',
        paymentLabel:
          r.paymentLabel ||
          (r.paymentSourceType === 'APPLICATION_FEE'
            ? 'Application Fee'
            : r.paymentSourceType === 'CORRECTION_FEE'
              ? 'Correction Fee'
              : 'University Admission Fee'),
        merchantOrderNo:
          r.paymentTransaction?.merchantOrderNo ||
          r.applicationPayment?.merchantOrderNo ||
          '—',
        paidAmountInr: r.paidAmountInr,
        requestedAmountInr: r.requestedAmountInr,
        approvedAmountInr: r.approvedAmountInr,
        reason: r.reason,
        status: r.status,
        remarks: r.remarks,
        financeOrGatewayReference: r.financeOrGatewayReference,
        bankDetails:
          r.bankAccountNumber || r.bankAccountHolder || r.bankName
            ? {
                accountHolder: r.bankAccountHolder || '',
                bankName: r.bankName || '',
                accountNumber: r.bankAccountNumber || '',
                ifscCode: r.bankIfscCode || '',
                branch: r.bankBranch || null,
              }
            : null,
        createdAt: r.createdAt,
        reviewedAt: r.reviewedAt,
        reconciledAt: r.reconciledAt,
      })),
    };
  }

  async submitStudentRefundRequest(
    dto: StudentSubmitRefundDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found.');
    }

    const apps = await this.applicationModel.findAll({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (apps.length === 0) {
      throw new NotFoundException('No admission application found.');
    }
    const appIdSet = new Set(apps.map((a) => a.id));

    const requestedPaise = toPaise(dto.requestedAmountInr);
    if (requestedPaise <= 0) {
      throw new BadRequestException('Requested refund amount must be greater than zero.');
    }

    let targetApplicationId: number;
    let paidPaise: number;
    let paymentTransactionId: number | null = null;
    let admissionConfirmationId: number | null = null;
    let applicationPaymentId: number | null = null;
    let paymentLabel: string;
    let merchantOrderNo: string;

    if (dto.paymentSourceType === 'UNIVERSITY_ADMISSION_FEE') {
      const tx = await this.paymentTxModel.findOne({
        where: { publicId: dto.paymentPublicId },
        include: [AdmissionConfirmation],
      });
      if (!tx || !tx.admissionConfirmation || !appIdSet.has(tx.admissionConfirmation.applicationId)) {
        throw new NotFoundException('Verified university admission payment not found for your account.');
      }
      if (tx.internalStatus !== SbiTransactionInternalStatus.SUCCESS || !tx.serverVerified) {
        throw new BadRequestException('Only verified successful payments can be refunded.');
      }
      const existing = await this.refundModel.findAll({
        where: {
          paymentTransactionId: tx.id,
          status: { [Op.notIn]: [RefundRequestStatus.REJECTED, RefundRequestStatus.FAILED] },
        },
      });
      paidPaise = toPaise(tx.requestedAmountInr);
      const committed = existing.reduce(
        (acc, r) => acc + toPaise(r.approvedAmountInr || r.requestedAmountInr),
        0,
      );
      if (requestedPaise > paidPaise - committed) {
        throw new ConflictException(
          `Requested refund exceeds remaining refundable balance (₹${((paidPaise - committed) / 100).toFixed(2)}).`,
        );
      }
      targetApplicationId = tx.admissionConfirmation.applicationId;
      paymentTransactionId = tx.id;
      admissionConfirmationId = tx.admissionConfirmationId;
      merchantOrderNo = tx.merchantOrderNo;
      paymentLabel = `University Admission Fee · ${tx.merchantOrderNo}`;
    } else {
      const ap = await this.applicationPaymentModel.findOne({
        where: { publicId: dto.paymentPublicId },
      });
      if (!ap || !appIdSet.has(ap.applicationId)) {
        throw new NotFoundException('Paid fee transaction not found for your account.');
      }
      if (ap.status !== PaymentTransactionStatus.SUCCESS) {
        throw new BadRequestException('Only verified successful payments can be refunded.');
      }
      const existing = await this.refundModel.findAll({
        where: {
          applicationPaymentId: ap.id,
          status: { [Op.notIn]: [RefundRequestStatus.REJECTED, RefundRequestStatus.FAILED] },
        },
      });
      paidPaise = toPaise(ap.amountInr);
      const committed = existing.reduce(
        (acc, r) => acc + toPaise(r.approvedAmountInr || r.requestedAmountInr),
        0,
      );
      if (requestedPaise > paidPaise - committed) {
        throw new ConflictException(
          `Requested refund exceeds remaining refundable balance (₹${((paidPaise - committed) / 100).toFixed(2)}).`,
        );
      }
      targetApplicationId = ap.applicationId;
      applicationPaymentId = ap.id;
      merchantOrderNo = ap.merchantOrderNo;
      paymentLabel =
        dto.paymentSourceType === 'CORRECTION_FEE'
          ? `Correction Fee${ap.receiptNumber ? ` · ${ap.receiptNumber}` : ''}`
          : `Application Fee${ap.receiptNumber ? ` · ${ap.receiptNumber}` : ''}`;
    }

    const app = apps.find((a) => a.id === targetApplicationId) || apps[0];
    const cycle =
      (app.admissionTypeId
        ? await this.cycleModel.findOne({
            where: { admissionTypeId: app.admissionTypeId },
            order: [['createdAt', 'DESC']],
          })
        : null) ||
      (await this.cycleModel.findOne({ order: [['createdAt', 'DESC']] }));
    if (!cycle) {
      throw new BadRequestException('No active admission cycle found.');
    }

    const refundReference = `RFD-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.refundModel.create({
      refundReference,
      paymentTransactionId,
      admissionConfirmationId,
      paymentSourceType: dto.paymentSourceType,
      applicationPaymentId,
      paymentLabel,
      applicationId: targetApplicationId,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      paidAmountInr: (paidPaise / 100).toFixed(2),
      requestedAmountInr: (requestedPaise / 100).toFixed(2),
      reason: dto.reason.trim(),
      bankAccountHolder: dto.bankAccountHolder.trim(),
      bankName: dto.bankName.trim(),
      bankAccountNumber: dto.bankAccountNumber.trim(),
      bankIfscCode: dto.bankIfscCode.trim().toUpperCase(),
      bankBranch: dto.bankBranch?.trim() || null,
      processingMode: RefundProcessingMode.MANUAL_FINANCE,
      status: RefundRequestStatus.REQUESTED,
      requestedBy: actor.id,
    } as unknown as AdmissionRefundRequest);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_REFUND_REQUEST_SUBMIT',
      module: 'section_admin',
      resourceType: 'refund_request',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        refundReference,
        paymentSourceType: dto.paymentSourceType,
        merchantOrderNo,
        requestedAmountInr: created.requestedAmountInr,
      },
      meta,
    });

    return created;
  }

  async createRefundRequest(
    dto: CreateRefundRequestDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const tx = await this.paymentTxModel.findOne({
      where: { publicId: dto.paymentTransactionPublicId },
      include: [AdmissionConfirmation],
    });
    if (!tx) throw new NotFoundException('Level 9 payment transaction not found.');

    if (
      tx.internalStatus !== SbiTransactionInternalStatus.SUCCESS ||
      !tx.serverVerified
    ) {
      throw new BadRequestException(
        'Refunds can only be requested against server-verified successful Level 9 payments.',
      );
    }

    const paidPaise = toPaise(tx.requestedAmountInr);
    const requestedPaise = toPaise(dto.requestedAmountInr);
    if (requestedPaise <= 0) {
      throw new BadRequestException('Refund amount must be greater than zero.');
    }

    const existingRefunds = await this.refundModel.findAll({
      where: {
        paymentTransactionId: tx.id,
        status: {
          [Op.notIn]: [RefundRequestStatus.REJECTED, RefundRequestStatus.FAILED],
        },
      },
    });
    const committedPaise = existingRefunds.reduce(
      (acc, r) => acc + toPaise(r.approvedAmountInr || r.requestedAmountInr),
      0,
    );
    const remainingPaise = paidPaise - committedPaise;

    if (requestedPaise > remainingPaise) {
      throw new ConflictException(
        `Requested refund (₹${(requestedPaise / 100).toFixed(2)}) exceeds remaining refundable balance (₹${(remainingPaise / 100).toFixed(2)}).`,
      );
    }

    const refundReference = `RFD-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.refundModel.create({
      refundReference,
      paymentTransactionId: tx.id,
      admissionConfirmationId: tx.admissionConfirmationId,
      applicationId: tx.admissionConfirmation.applicationId,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      paidAmountInr: (paidPaise / 100).toFixed(2),
      requestedAmountInr: (requestedPaise / 100).toFixed(2),
      reason: dto.reason.trim(),
      policyReference: dto.policyReference?.trim() || null,
      processingMode: dto.processingMode || RefundProcessingMode.MANUAL_FINANCE,
      status: RefundRequestStatus.REQUESTED,
      requestedBy: actor.id,
    } as AdmissionRefundRequest);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'REFUND_REQUEST_CREATE',
      module: 'section_admin',
      resourceType: 'refund_request',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        refundReference,
        merchantOrderNo: tx.merchantOrderNo,
        requestedAmountInr: created.requestedAmountInr,
      },
      meta,
    });

    return created;
  }

  async reviewRefundRequest(
    refundPublicId: string,
    dto: ReviewRefundRequestDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const refund = await this.refundModel.findOne({
      where: { publicId: refundPublicId },
      include: [AdmissionPaymentTransaction, ApplicationPayment],
    });
    if (!refund) throw new NotFoundException('Refund request not found.');

    if (refund.status === RefundRequestStatus.RECONCILED_SUCCESS) {
      throw new ConflictException('Refund is already reconciled as successful.');
    }

    // Maker-checker guard on approval
    if (
      dto.status === RefundRequestStatus.APPROVED &&
      refund.requestedBy === actor.id
    ) {
      throw new ForbiddenException(
        'Maker-checker violation: the staff member who requested a refund cannot self-approve it.',
      );
    }

    if (
      dto.status === RefundRequestStatus.RECONCILED_SUCCESS &&
      !dto.financeOrGatewayReference?.trim()
    ) {
      throw new BadRequestException(
        'A verified finance voucher or gateway refund reference is required to reconcile a refund as successful.',
      );
    }

    const paidPaise = toPaise(refund.paidAmountInr);
    const approvedPaise = dto.approvedAmountInr
      ? toPaise(dto.approvedAmountInr)
      : toPaise(refund.approvedAmountInr || refund.requestedAmountInr);
    if (approvedPaise > paidPaise) {
      throw new BadRequestException('Approved refund cannot exceed original paid amount.');
    }

    await this.sequelize.transaction(async (transaction) => {
      refund.status = dto.status;
      refund.approvedAmountInr = (approvedPaise / 100).toFixed(2);
      refund.remarks = dto.remarks.trim();
      refund.reviewedBy = actor.id;
      refund.reviewedAt = new Date();
      if (dto.financeOrGatewayReference) {
        refund.financeOrGatewayReference = dto.financeOrGatewayReference.trim();
      }
      if (dto.status === RefundRequestStatus.APPROVED) {
        refund.approvedBy = actor.id;
        refund.approvedAt = new Date();
      }
      if (dto.status === RefundRequestStatus.RECONCILED_SUCCESS) {
        refund.reconciledAt = new Date();
        // Sync Level 9 payment transaction & confirmation status cleanly
        if (refund.paymentTransaction) {
          refund.paymentTransaction.internalStatus =
            approvedPaise === paidPaise
              ? SbiTransactionInternalStatus.REFUNDED
              : SbiTransactionInternalStatus.PARTIALLY_REFUNDED;
          await refund.paymentTransaction.save({ transaction });
        }
        if (refund.admissionConfirmationId) {
          await this.confirmationModel.update(
            { paymentStatus: AdmissionPaymentStatus.REFUNDED },
            { where: { id: refund.admissionConfirmationId }, transaction },
          );
        }
        if (refund.applicationPayment) {
          refund.applicationPayment.status = PaymentTransactionStatus.REFUNDED;
          await refund.applicationPayment.save({ transaction });
        }
      }
      await refund.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `REFUND_${dto.status}`,
      module: 'section_admin',
      resourceType: 'refund_request',
      resourcePublicId: refund.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        refundReference: refund.refundReference,
        status: refund.status,
        approvedAmountInr: refund.approvedAmountInr,
        financeOrGatewayReference: refund.financeOrGatewayReference,
      },
      meta,
    });

    return refund;
  }

  // ── 5. Isolated Trial Student Registration (Sandbox Only) ─────────────────
  async listTrialRegistrations(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);
    const rows = await this.trialModel.findAll({
      where: { admissionCycleId: cycle.id, status: TrialRegistrationStatus.ACTIVE_TRIAL },
      include: [Course],
      order: [['createdAt', 'DESC']],
    });
    return rows.map((t) => ({
      publicId: t.publicId,
      trialCode: t.trialCode,
      candidateName: t.candidateName,
      courseName: t.course?.programmeName || 'General Sandbox',
      samplePayload: t.samplePayloadJson,
      simulationResult: t.simulationResultJson,
      status: t.status,
      isTrialSandbox: true,
      createdAt: t.createdAt,
    }));
  }

  async createTrialRegistration(
    dto: CreateTrialRegistrationDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const course = dto.coursePublicId
      ? await this.courseModel.findOne({ where: { publicId: dto.coursePublicId } })
      : null;

    const trialCode = `TRIAL-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const simulationResult = {
      sandboxOnly: true,
      excludedFromLiveProcessing: true,
      validatedAt: new Date().toISOString(),
      fieldsProvided: Object.keys(dto.samplePayload || {}),
      courseChecked: course ? `${course.programmeCode} - ${course.programmeName}` : 'None',
    };

    const created = await this.trialModel.create({
      trialCode,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      courseId: course?.id || null,
      candidateName: dto.candidateName.trim(),
      samplePayloadJson: dto.samplePayload,
      simulationResultJson: simulationResult,
      status: TrialRegistrationStatus.ACTIVE_TRIAL,
      createdBy: actor.id,
    } as unknown as TrialRegistration);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'TRIAL_REGISTRATION_CREATE',
      module: 'section_admin',
      resourceType: 'trial_registration',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { trialCode, sandboxOnly: true },
      meta,
    });

    return created;
  }

  async archiveTrialRegistration(
    trialPublicId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const trial = await this.trialModel.findOne({ where: { publicId: trialPublicId } });
    if (!trial) throw new NotFoundException('Trial registration not found.');
    trial.status = TrialRegistrationStatus.ARCHIVED;
    await trial.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'TRIAL_REGISTRATION_ARCHIVE',
      module: 'section_admin',
      resourceType: 'trial_registration',
      resourcePublicId: trial.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { trialCode: trial.trialCode },
      meta,
    });

    return trial;
  }

  // ── 6. Re-Admit & Reconsider Memos (Maker-Checker) ────────────────────────
  async listMemos(
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    memoType?: string,
  ) {
    const cycle = await this.resolveCycle(headers);
    const where: Record<string, unknown> = { admissionCycleId: cycle.id };
    if (memoType && (memoType === 'RE_ADMIT' || memoType === 'RECONSIDER')) {
      where.memoType = memoType;
    }

    const rows = await this.memoModel.findAll({
      where,
      include: [
        { model: Application, include: [StudentProfile] },
        { model: College },
        { model: Course },
      ],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((m) => ({
      publicId: m.publicId,
      memoNumber: m.memoNumber,
      memoType: m.memoType,
      applicationNumber: m.application?.applicationNumber || '—',
      studentName: m.application?.studentProfile?.fullName || '—',
      collegeName: m.college?.name || null,
      courseName: m.course?.programmeName || null,
      policyOrderReference: m.policyOrderReference,
      reason: m.reason,
      conditionsText: m.conditionsText,
      validUntil: m.validUntil,
      status: m.status,
      decisionRemarks: m.decisionRemarks,
      issuedAt: m.issuedAt,
      createdAt: m.createdAt,
    }));
  }

  async listStudentReconsiderRequests(actor: AuthenticatedUser) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) return [];

    const apps = await this.applicationModel.findAll({
      where: { studentProfileId: profile.id },
      attributes: ['id', 'applicationNumber'],
    });
    if (apps.length === 0) return [];

    const appIds = apps.map((a) => a.id);
    const rows = await this.memoModel.findAll({
      where: {
        applicationId: { [Op.in]: appIds },
        memoType: SectionMemoType.RECONSIDER,
      },
      include: [{ model: Application, attributes: ['applicationNumber'] }],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((m) => ({
      publicId: m.publicId,
      memoNumber: m.memoNumber,
      applicationNumber: m.application?.applicationNumber || '—',
      missedReasonCategory: m.policyOrderReference,
      reason: m.reason,
      status: m.status,
      decisionRemarks: m.decisionRemarks,
      validUntil: m.validUntil,
      issuedAt: m.issuedAt,
      createdAt: m.createdAt,
    }));
  }

  async submitStudentReconsiderRequest(
    dto: StudentSubmitReconsiderDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found.');
    }

    const app = await this.applicationModel.findOne({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (!app) {
      throw new NotFoundException('No application found for your account.');
    }

    const reconsiderEligibility = await this.evaluateStudentReconsiderEligibility(app.id);
    if (!reconsiderEligibility.eligible) {
      throw new BadRequestException(reconsiderEligibility.reason);
    }

    const paidCorrectionFee = await this.applicationPaymentModel.findOne({
      where: {
        applicationId: app.id,
        feeCategory: 'CORRECTION_FEE',
        status: PaymentTransactionStatus.SUCCESS,
      },
    });
    if (!paidCorrectionFee) {
      throw new BadRequestException(
        'Please pay the Correction Fee before submitting a reconsider request.',
      );
    }

    // Resolve cycle from student's admissionTypeId or latest active cycle
    const cycle =
      (app.admissionTypeId
        ? await this.cycleModel.findOne({
            where: { admissionTypeId: app.admissionTypeId },
            order: [['createdAt', 'DESC']],
          })
        : null) ||
      (await this.cycleModel.findOne({ order: [['createdAt', 'DESC']] }));
    if (!cycle) {
      throw new BadRequestException('No active admission cycle found.');
    }

    const existingActive = await this.memoModel.findOne({
      where: {
        applicationId: app.id,
        admissionCycleId: cycle.id,
        memoType: SectionMemoType.RECONSIDER,
        status: {
          [Op.in]: [
            SectionMemoStatus.PENDING_APPROVAL,
            SectionMemoStatus.APPROVED,
            SectionMemoStatus.ISSUED,
          ],
        },
      },
    });
    if (existingActive) {
      throw new ConflictException(
        `You already have an active reconsider request (${existingActive.memoNumber} — ${existingActive.status}).`,
      );
    }

    const validUntil = new Date(Date.now() + 60 * 86400_000)
      .toISOString()
      .slice(0, 10);
    const memoNumber = `RECON-${app.id}-${Date.now().toString().slice(-6)}`;

    const created = await this.memoModel.create({
      memoNumber,
      memoType: SectionMemoType.RECONSIDER,
      applicationId: app.id,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      collegeId: null,
      courseId: null,
      policyOrderReference: dto.missedReasonCategory?.trim() || 'MISSED_PREVIOUS_ALLOTMENT',
      reason: dto.reason.trim(),
      conditionsText: 'Student requested reconsideration for upcoming allotment round.',
      validUntil,
      status: SectionMemoStatus.PENDING_APPROVAL,
      createdBy: actor.id,
    } as unknown as SectionAdmissionMemo);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_RECONSIDER_REQUEST_SUBMIT',
      module: 'section_admin',
      resourceType: 'section_memo',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        memoNumber,
        applicationNumber: app.applicationNumber,
        category: created.policyOrderReference,
      },
      meta,
    });

    return created;
  }

  // ── Student Correction Fee & Post-Submission Request Hub ───────────────────

  private async evaluateStudentReconsiderEligibility(applicationId: number): Promise<{
    eligible: boolean;
    reason: string;
  }> {
    const allotments = await this.allotmentModel.findAll({
      where: { applicationId },
      include: [{ model: AllotmentRound }],
      order: [['allottedAt', 'DESC']],
    });

    const nonTrialAllotments = allotments.filter((a) => {
      const rt = a.round?.roundType;
      const rn = (a.round?.roundName || '').toLowerCase();
      const rc = (a.round?.roundCode || '').toLowerCase();
      return rt !== AllotmentRoundType.TRIAL && !rn.includes('trial') && !rc.includes('trial');
    });

    if (nonTrialAllotments.length === 0) {
      return {
        eligible: false,
        reason:
          'Reconsider Request is only for students who received a previous official allotment, did not join, and were skipped in the next allotment round.',
      };
    }

    const saIds = nonTrialAllotments.map((a) => a.id);
    const cycleIds = Array.from(new Set(nonTrialAllotments.map((a) => a.admissionCycleId)));

    const [confs, publishedOfficialRounds] = await Promise.all([
      this.confirmationModel.findAll({
        where: { studentAllotmentId: { [Op.in]: saIds } },
        attributes: ['studentAllotmentId', 'joiningStatus'],
      }),
      this.allotmentRoundModel.findAll({
        where: {
          admissionCycleId: { [Op.in]: cycleIds },
          status: AllotmentRoundStatus.PUBLISHED,
          roundType: { [Op.ne]: AllotmentRoundType.TRIAL },
        },
        order: [['roundNumber', 'DESC']],
      }),
    ]);

    const confBySaId = new Map(confs.map((c) => [c.studentAllotmentId, c.joiningStatus]));
    const latestRoundByCycle = new Map<number, AllotmentRound>();
    for (const r of publishedOfficialRounds) {
      if (!latestRoundByCycle.has(r.admissionCycleId)) {
        latestRoundByCycle.set(r.admissionCycleId, r);
      }
    }

    // If student currently has an active joined seat, they are not eligible for reconsider
    const currentAllotment = nonTrialAllotments.find((a) => a.isCurrent) || nonTrialAllotments[0];
    const currentJoiningStatus =
      confBySaId.get(currentAllotment.id) ?? JoiningStatus.NOT_JOINED;
    if (
      currentJoiningStatus === JoiningStatus.PERMANENTLY_JOINED ||
      currentJoiningStatus === JoiningStatus.TEMPORARILY_JOINED
    ) {
      return {
        eligible: false,
        reason:
          'You have already joined your allotted college. Reconsider Request is only for non-joined students whose allotment chance was cancelled.',
      };
    }

    const latestRound = latestRoundByCycle.get(currentAllotment.admissionCycleId);
    const skippedSubsequentRound =
      currentAllotment.isCurrent &&
      Boolean(latestRound) &&
      latestRound!.id !== currentAllotment.allotmentRoundId &&
      (currentAllotment.round?.roundNumber ?? 0) < (latestRound!.roundNumber ?? 0);

    const isCancelledForNonJoining =
      currentAllotment.status === StudentAllotmentStatus.CANCELLED || skippedSubsequentRound;

    if (isCancelledForNonJoining) {
      return {
        eligible: true,
        reason:
          'Your previous allotment was cancelled due to non-joining and you were skipped in the next allotment round. Pay the Correction Fee to submit a Reconsider Request.',
      };
    }

    return {
      eligible: false,
      reason:
        'Reconsider Request is only available to students whose previous official allotment was cancelled due to non-joining in the next allotment round.',
    };
  }

  async getStudentCorrectionHub(actor: AuthenticatedUser) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      return {
        application: null,
        correctionFee: {
          amountInr: '250.00',
          currency: 'INR',
          isPaid: false,
          payment: null,
        },
        reconsiderEligibility: {
          eligible: false,
          reason:
            'Reconsider Request is only available to students whose previous official allotment was cancelled due to non-joining.',
        },
        reconsiderRequests: [],
        profileCorrectionRequests: [],
      };
    }

    const app = await this.applicationModel.findOne({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (!app) {
      return {
        application: null,
        correctionFee: {
          amountInr: '250.00',
          currency: 'INR',
          isPaid: false,
          payment: null,
        },
        reconsiderEligibility: {
          eligible: false,
          reason:
            'Reconsider Request is only available to students whose previous official allotment was cancelled due to non-joining.',
        },
        reconsiderRequests: [],
        profileCorrectionRequests: [],
      };
    }

    const [paidCorrectionFee, reconsiderEligibility, reconsiderRequests, profileCorrections] =
      await Promise.all([
        this.applicationPaymentModel.findOne({
          where: {
            applicationId: app.id,
            feeCategory: 'CORRECTION_FEE',
            status: PaymentTransactionStatus.SUCCESS,
          },
          order: [['paidAt', 'DESC']],
        }),
        this.evaluateStudentReconsiderEligibility(app.id),
        this.listStudentReconsiderRequests(actor),
        this.correctionModel.findAll({
          where: { applicationId: app.id },
          order: [['createdAt', 'DESC']],
        }),
      ]);

    return {
      application: {
        publicId: app.publicId,
        applicationNumber: app.applicationNumber,
        status: app.status,
        paymentStatus: app.paymentStatus,
        version: app.version,
        profile: {
          fullName: profile.fullName || '',
          dateOfBirth: profile.dateOfBirth || '',
          gender: profile.gender || '',
          nationality: profile.nationality || '',
          placeOfBirth: profile.placeOfBirth || '',
          alternateMobile: profile.alternateMobile || '',
          guardianName: profile.guardianName || '',
          guardianMobile: profile.guardianMobile || '',
        },
      },
      correctionFee: {
        amountInr: '250.00',
        currency: 'INR',
        isPaid: Boolean(paidCorrectionFee),
        payment: paidCorrectionFee
          ? {
              publicId: paidCorrectionFee.publicId,
              merchantOrderNo: paidCorrectionFee.merchantOrderNo,
              bankReferenceNo: paidCorrectionFee.bankReferenceNo,
              receiptNumber: paidCorrectionFee.receiptNumber,
              paymentMethod: paidCorrectionFee.paymentMethod,
              paymentChannelDetail: paidCorrectionFee.paymentChannelDetail,
              amountInr: paidCorrectionFee.amountInr,
              currency: paidCorrectionFee.currency,
              paidAt: paidCorrectionFee.paidAt,
              gatewayMode: paidCorrectionFee.gatewayMode,
            }
          : null,
      },
      reconsiderEligibility,
      reconsiderRequests,
      profileCorrectionRequests: profileCorrections.map((c) => ({
        publicId: c.publicId,
        requestNumber: c.requestNumber,
        fieldName: c.fieldName,
        existingValue: c.existingValue,
        requestedValue: c.requestedValue,
        explanation: c.explanation,
        evidenceReference: c.evidenceReference,
        status: c.status,
        decisionRemarks: c.decisionRemarks,
        decidedAt: c.decidedAt,
        createdAt: c.createdAt,
      })),
    };
  }

  async payStudentCorrectionFeeDummy(
    dto: StudentPayCorrectionFeeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found.');
    }

    const app = await this.applicationModel.findOne({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (!app) {
      throw new NotFoundException(
        'Please create an admission application before paying the correction fee.',
      );
    }

    const existing = await this.applicationPaymentModel.findOne({
      where: {
        applicationId: app.id,
        feeCategory: 'CORRECTION_FEE',
        status: PaymentTransactionStatus.SUCCESS,
      },
      order: [['paidAt', 'DESC']],
    });
    if (existing) {
      return {
        idempotent: true,
        receiptNumber: existing.receiptNumber,
        merchantOrderNo: existing.merchantOrderNo,
        bankReferenceNo: existing.bankReferenceNo,
        amountInr: existing.amountInr,
        paidAt: existing.paidAt,
      };
    }

    const suffix = `${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const merchantOrderNo = `COR-SBI-${app.id}-${suffix}`;
    const bankReferenceNo = `SBICOR${Date.now().toString().slice(-8)}${crypto.randomInt(100, 999)}`;
    const receiptNumber = `KU-COR-RCP-${new Date().getFullYear()}-${suffix}`;
    const paidAt = new Date();
    const amountInr = '250.00';

    const payment = await this.applicationPaymentModel.create({
      applicationId: app.id,
      studentUserId: actor.id,
      gatewayProvider: 'SBI_EPAY',
      gatewayMode: PaymentGatewayMode.DUMMY,
      merchantOrderNo,
      bankReferenceNo,
      paymentMethod: dto.paymentMethod as PaymentMethodType,
      paymentChannelDetail: dto.paymentChannelDetail?.trim() || null,
      feeCategory: 'CORRECTION_FEE',
      amountInr,
      currency: 'INR',
      status: PaymentTransactionStatus.SUCCESS,
      gatewayStatusCode: '0000',
      gatewayStatusMessage: 'SUCCESS (SBI e-Pay Temp Dummy Mode — Correction Fee)',
      receiptNumber,
      paidAt,
      gatewayPayload: {
        mode: 'TEMP_DUMMY',
        purpose: 'CORRECTION_FEE',
        paymentMethod: dto.paymentMethod,
        paymentChannelDetail: dto.paymentChannelDetail?.trim() || null,
      },
    } as unknown as ApplicationPayment);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_CORRECTION_FEE_PAID_DUMMY',
      module: 'section_admin',
      resourceType: 'application_payment',
      resourcePublicId: payment.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: app.applicationNumber,
        receiptNumber,
        amountInr,
        paymentMethod: dto.paymentMethod,
      },
      meta,
    });

    return {
      idempotent: false,
      receiptNumber: payment.receiptNumber,
      merchantOrderNo: payment.merchantOrderNo,
      bankReferenceNo: payment.bankReferenceNo,
      amountInr: payment.amountInr,
      paidAt: payment.paidAt,
    };
  }

  async submitStudentProfileCorrectionRequest(
    dto: StudentSubmitProfileCorrectionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (!ALLOWED_PROFILE_FIELDS.has(dto.fieldName)) {
      throw new BadRequestException(
        `Field '${dto.fieldName}' is not supported for profile correction requests.`,
      );
    }

    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      throw new NotFoundException('Student profile not found.');
    }

    const app = await this.applicationModel.findOne({
      where: { studentProfileId: profile.id },
      order: [['createdAt', 'DESC']],
    });
    if (!app) {
      throw new NotFoundException('No application found for your account.');
    }

    const reconsiderEligibility = await this.evaluateStudentReconsiderEligibility(app.id);
    if (!reconsiderEligibility.eligible) {
      throw new BadRequestException(reconsiderEligibility.reason);
    }

    const paidCorrectionFee = await this.applicationPaymentModel.findOne({
      where: {
        applicationId: app.id,
        feeCategory: 'CORRECTION_FEE',
        status: PaymentTransactionStatus.SUCCESS,
      },
    });
    if (!paidCorrectionFee) {
      throw new BadRequestException(
        'Please pay the Correction Fee before submitting a profile edit request.',
      );
    }

    const cycle =
      (app.admissionTypeId
        ? await this.cycleModel.findOne({
            where: { admissionTypeId: app.admissionTypeId },
            order: [['createdAt', 'DESC']],
          })
        : null) ||
      (await this.cycleModel.findOne({ order: [['createdAt', 'DESC']] }));
    if (!cycle) {
      throw new BadRequestException('No active admission cycle found.');
    }

    const conflicting = await this.correctionModel.findOne({
      where: {
        applicationId: app.id,
        fieldName: dto.fieldName,
        status: {
          [Op.in]: [
            CorrectionRequestStatus.SUBMITTED,
            CorrectionRequestStatus.UNDER_REVIEW,
            CorrectionRequestStatus.MORE_INFO_REQUIRED,
          ],
        },
      },
    });
    if (conflicting) {
      throw new ConflictException(
        `You already have an active correction request (${conflicting.requestNumber}) for '${dto.fieldName}'.`,
      );
    }

    const existingValue = String(
      (profile as unknown as Record<string, unknown>)[dto.fieldName] ?? '',
    );
    const requestNumber = `COR-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const created = await this.correctionModel.create({
      requestNumber,
      applicationId: app.id,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      fieldName: dto.fieldName,
      existingValue,
      requestedValue: dto.requestedValue.trim(),
      explanation: dto.explanation.trim(),
      evidenceReference: dto.evidenceReference?.trim() || null,
      affectsEligibilityOrIndex: false,
      status: CorrectionRequestStatus.SUBMITTED,
      requestedBy: actor.id,
    } as StudentCorrectionRequest);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_PROFILE_CORRECTION_SUBMIT',
      module: 'section_admin',
      resourceType: 'correction_request',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        requestNumber,
        applicationNumber: app.applicationNumber,
        fieldName: created.fieldName,
      },
      meta,
    });

    return created;
  }

  async createMemo(
    dto: CreateSectionMemoDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
    });
    if (!app) throw new NotFoundException('Application not found.');

    const todayStr = new Date().toISOString().slice(0, 10);
    if (dto.validUntil < todayStr) {
      throw new BadRequestException('Memo validity date cannot be in the past.');
    }

    const existingActive = await this.memoModel.findOne({
      where: {
        applicationId: app.id,
        memoType: dto.memoType,
        status: {
          [Op.in]: [
            SectionMemoStatus.PENDING_APPROVAL,
            SectionMemoStatus.APPROVED,
            SectionMemoStatus.ISSUED,
          ],
        },
      },
    });
    if (existingActive) {
      throw new ConflictException(
        `An active ${dto.memoType} memo (${existingActive.memoNumber}) already exists for this application.`,
      );
    }

    const college = dto.collegePublicId
      ? await this.collegeModel.findOne({ where: { publicId: dto.collegePublicId } })
      : null;
    const course = dto.coursePublicId
      ? await this.courseModel.findOne({ where: { publicId: dto.coursePublicId } })
      : null;

    const memoNumber = `MEMO-${dto.memoType === 'RE_ADMIT' ? 'RA' : 'RC'}-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const created = await this.memoModel.create({
      memoNumber,
      memoType: dto.memoType,
      applicationId: app.id,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      collegeId: college?.id || null,
      courseId: course?.id || null,
      policyOrderReference: dto.policyOrderReference.trim(),
      reason: dto.reason.trim(),
      conditionsText: dto.conditionsText?.trim() || null,
      validUntil: dto.validUntil,
      status: SectionMemoStatus.PENDING_APPROVAL,
      createdBy: actor.id,
    } as SectionAdmissionMemo);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SECTION_MEMO_CREATE',
      module: 'section_admin',
      resourceType: 'section_memo',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { memoNumber, memoType: created.memoType, policyOrderReference: created.policyOrderReference },
      meta,
    });

    return created;
  }

  async decideMemo(
    memoPublicId: string,
    dto: DecideSectionMemoDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const memo = await this.memoModel.findOne({ where: { publicId: memoPublicId } });
    if (!memo) throw new NotFoundException('Memo not found.');

    const canSelfVerify =
      memo.memoType === SectionMemoType.RECONSIDER ||
      (actor.roles ?? []).some((r) =>
        ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF'].includes(r),
      );

    if (
      dto.action === 'APPROVE_AND_ISSUE' &&
      memo.createdBy === actor.id &&
      !canSelfVerify
    ) {
      throw new ForbiddenException(
        'Maker-checker violation: a staff member cannot approve and issue their own memo.',
      );
    }

    if (dto.action === 'APPROVE_AND_ISSUE') {
      memo.status = SectionMemoStatus.ISSUED;
      memo.approvedBy = actor.id;
      memo.approvedAt = new Date();
      memo.issuedAt = new Date();
    } else if (dto.action === 'REJECT') {
      memo.status = SectionMemoStatus.REJECTED;
      memo.approvedBy = actor.id;
      memo.approvedAt = new Date();
    } else {
      memo.status = SectionMemoStatus.REVOKED;
    }
    memo.decisionRemarks = dto.remarks.trim();
    await memo.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `SECTION_MEMO_${dto.action}`,
      module: 'section_admin',
      resourceType: 'section_memo',
      resourcePublicId: memo.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { memoNumber: memo.memoNumber, status: memo.status },
      meta,
    });

    return memo;
  }

  // ── 7. Configurable Special Admission Routes (Community, Sports, Other) ───
  async listSpecialRoutes(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const cycle = await this.resolveCycle(headers);
    const routes = await this.specialRouteModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [SpecialRouteApplication],
      order: [['createdAt', 'DESC']],
    });

    const quotaProposals = await this.sequelize.query<{
      poolCode: string;
      categoryCode: string;
      policyOrderReference: string;
      status: string;
    }>(
      `
      SELECT
        pool_code AS poolCode,
        category_code AS categoryCode,
        policy_order_reference AS policyOrderReference,
        status AS status
      FROM college_quota_proposals
      WHERE admission_cycle_id = :cycleId
      `,
      { replacements: { cycleId: cycle.id }, type: QueryTypes.SELECT },
    );

    return routes.map((r) => {
      const routePool = (r.seatPoolCode || r.routeCategory || '').trim().toUpperCase();
      const routeCat = (r.routeCategory || '').trim().toUpperCase();
      const routeOrder = (r.policyOrderReference || '').trim().toUpperCase();

      const matchedProposals = quotaProposals.filter((p) => {
        const pPool = (p.poolCode || '').trim().toUpperCase();
        const pCat = (p.categoryCode || '').trim().toUpperCase();
        const pOrder = (p.policyOrderReference || '').trim().toUpperCase();
        return (
          (routeOrder && pOrder === routeOrder) ||
          (routePool && (pPool === routePool || pCat === routePool)) ||
          (routeCat && (pPool === routeCat || pCat === routeCat))
        );
      });

      const directAppCount = (r.applications || []).length;
      const totalClaims = directAppCount + matchedProposals.length;

      return {
        publicId: r.publicId,
        routeCode: r.routeCode,
        routeName: r.routeName,
        routeCategory: r.routeCategory,
        policyOrderReference: r.policyOrderReference,
        seatPoolCode: r.seatPoolCode,
        isAdditionalOverIntake: r.isAdditionalOverIntake,
        participatesInCentralAllotment: r.participatesInCentralAllotment,
        responsibleSection: r.responsibleSection,
        rulesConfig: r.rulesConfigJson,
        status: r.status,
        applicationCount: totalClaims,
        proposalCount: matchedProposals.length,
        createdAt: r.createdAt,
      };
    });
  }

  async createSpecialRoute(
    dto: CreateSpecialRouteDto,
    actor: AuthenticatedUser,
    headers: { admissionTypeId?: string; admissionCycleId?: string },
    meta: RequestMeta,
  ) {
    const cycle = await this.resolveCycle(headers);
    const routeCode = dto.routeCode.trim().toUpperCase();
    const dup = await this.specialRouteModel.findOne({
      where: { admissionCycleId: cycle.id, routeCode },
    });
    if (dup) {
      throw new ConflictException(`Special route '${routeCode}' already exists for this cycle.`);
    }

    const created = await this.specialRouteModel.create({
      routeCode,
      routeName: dto.routeName.trim(),
      routeCategory: dto.routeCategory,
      admissionTypeId: cycle.admissionTypeId,
      admissionCycleId: cycle.id,
      policyOrderReference: dto.policyOrderReference.trim(),
      seatPoolCode: dto.seatPoolCode?.trim() || null,
      isAdditionalOverIntake: Boolean(dto.isAdditionalOverIntake),
      participatesInCentralAllotment: Boolean(dto.participatesInCentralAllotment),
      responsibleSection: dto.responsibleSection.trim(),
      rulesConfigJson: dto.rulesConfig || null,
      status: dto.status || SpecialRouteStatus.ACTIVE,
      createdBy: actor.id,
    } as unknown as SpecialAdmissionRoute);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SPECIAL_ROUTE_CREATE',
      module: 'section_admin',
      resourceType: 'special_admission_route',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { routeCode, routeCategory: created.routeCategory, policyOrderReference: created.policyOrderReference },
      meta,
    });

    return created;
  }

  async listSpecialRouteApplications(routePublicId: string) {
    const route = await this.specialRouteModel.findOne({
      where: { publicId: routePublicId },
    });
    if (!route) throw new NotFoundException('Special admission route not found.');

    const rows = await this.specialRouteAppModel.findAll({
      where: { routeId: route.id },
      include: [{ model: Application, include: [StudentProfile] }],
      order: [['createdAt', 'DESC']],
    });

    return rows.map((a) => ({
      publicId: a.publicId,
      applicationPublicId: a.application?.publicId || null,
      applicationNumber: a.application?.applicationNumber || '—',
      studentName: a.application?.studentProfile?.fullName || '—',
      claimDetails: a.claimDetailsJson,
      evidenceReference: a.evidenceReference,
      evaluatedScore: a.evaluatedScore,
      status: a.status,
      remarks: a.remarks,
      evaluatedAt: a.evaluatedAt,
      createdAt: a.createdAt,
    }));
  }

  async createSpecialRouteApplication(
    routePublicId: string,
    dto: CreateSpecialRouteApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const route = await this.specialRouteModel.findOne({
      where: { publicId: routePublicId },
    });
    if (!route) throw new NotFoundException('Special admission route not found.');
    if (route.status !== SpecialRouteStatus.ACTIVE) {
      throw new BadRequestException('Special admission route is not active.');
    }

    const app = await this.applicationModel.findOne({
      where: { publicId: dto.applicationPublicId },
    });
    if (!app) throw new NotFoundException('Application not found.');

    const dup = await this.specialRouteAppModel.findOne({
      where: { routeId: route.id, applicationId: app.id },
    });
    if (dup) {
      throw new ConflictException('This application is already registered under this special route.');
    }

    const created = await this.specialRouteAppModel.create({
      routeId: route.id,
      applicationId: app.id,
      claimDetailsJson: dto.claimDetails || null,
      evidenceReference: dto.evidenceReference?.trim() || null,
      status: SpecialRouteApplicationStatus.SUBMITTED,
    } as unknown as SpecialRouteApplication);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'SPECIAL_ROUTE_APPLICATION_CREATE',
      module: 'section_admin',
      resourceType: 'special_route_application',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { routeCode: route.routeCode, applicationNumber: app.applicationNumber },
      meta,
    });

    return created;
  }

  async evaluateSpecialRouteApplication(
    routeAppPublicId: string,
    dto: EvaluateSpecialRouteApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.specialRouteAppModel.findOne({
      where: { publicId: routeAppPublicId },
    });
    if (!record) throw new NotFoundException('Special route application not found.');

    record.status = dto.status;
    if (dto.evaluatedScore !== undefined) {
      record.evaluatedScore = dto.evaluatedScore;
    }
    record.remarks = dto.remarks.trim();
    record.evaluatedBy = actor.id;
    record.evaluatedAt = new Date();
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: `SPECIAL_ROUTE_EVALUATE_${dto.status}`,
      module: 'section_admin',
      resourceType: 'special_route_application',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { status: record.status, evaluatedScore: record.evaluatedScore },
      meta,
    });

    return record;
  }

  // ── 8. Unified Section Work Queue ─────────────────────────────────────────
  async getWorkQueue(headers: {
    admissionTypeId?: string;
    admissionCycleId?: string;
  }) {
    const [stats, corrections, refunds, memos] = await Promise.all([
      this.getDashboardAndStatistics(headers),
      this.listCorrectionRequests(headers),
      this.listRefundRequests(headers),
      this.listMemos(headers),
    ]);

    return {
      summary: {
        openCorrections: stats.statistics.openCorrections,
        pendingRefunds: stats.statistics.pendingRefunds,
        pendingMemos: stats.statistics.pendingMemos,
        unreadCollegeMessages: stats.statistics.unreadCollegeMessages,
        pendingSpecialClaims: stats.statistics.pendingSpecialClaims,
      },
      pendingCorrections: corrections
        .filter((c) => ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED'].includes(c.status))
        .slice(0, 15),
      pendingRefunds: refunds
        .filter((r) => ['REQUESTED', 'UNDER_REVIEW', 'APPROVED', 'INITIATED'].includes(r.status))
        .slice(0, 15),
      pendingMemos: memos
        .filter((m) => m.status === SectionMemoStatus.PENDING_APPROVAL)
        .slice(0, 15),
      generatedAt: new Date().toISOString(),
    };
  }
}
