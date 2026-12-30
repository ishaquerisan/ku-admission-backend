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
import { DecimalMath } from '../../common/utils/decimal-math.util';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { AdmissionType } from '../admissions-platform/models/admission-type.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { College } from '../colleges/models/college.model';
import { CollegesService } from '../colleges/colleges.service';
import { Course } from '../courses/models/course.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Application } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { StudentAddress } from '../student-profiles/models/student-address.model';
import { User } from '../users/models/user.model';
import { ApplicationDocument } from '../applications/models/application-document.model';
import { ApplicationAcademicRecord } from '../applications/models/application-academic-record.model';
import { ApplicationSubjectMark } from '../applications/models/application-subject-mark.model';
import { ApplicationClaim } from '../applications/models/application-claim.model';
import { EducationBoard } from '../education-boards/models/education-board.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { StudentNotification } from '../applications/models/student-notification.model';
import { SectionAdmissionMemo } from '../section-admin/models/section-admission-memo.model';
import {
  SectionMemoStatus,
  SectionMemoType,
} from '../section-admin/models/section-admin.enums';
import { StudentAllotment } from '../allotment/models/student-allotment.model';
import { AllotmentRound } from '../allotment/models/allotment-round.model';
import {
  AllotmentRoundType,
  StudentAllotmentStatus,
} from '../allotment/models/allotment.enums';
import { AdmissionFeeSchedule } from './models/admission-fee-schedule.model';
import { AdmissionFeeComponent } from './models/admission-fee-component.model';
import { AdmissionConfirmation } from './models/admission-confirmation.model';
import { StudentFeeAssessment } from './models/student-fee-assessment.model';
import { AdmissionPaymentTransaction } from './models/admission-payment-transaction.model';
import { AdmissionPaymentReceipt } from './models/admission-payment-receipt.model';
import { StudentDocumentVerification } from './models/student-document-verification.model';
import { DefectMemo } from './models/defect-memo.model';
import { DefectMemoResponse } from './models/defect-memo-response.model';
import { StudentJoiningEvent } from './models/student-joining-event.model';
import { AdmissionStatusHistory } from './models/admission-status-history.model';
import {
  AdmissionPaymentStatus,
  AllotmentResponseStatus,
  CollegeReportingStatus,
  DefectMemoStatus,
  FeeCollectorType,
  FeeScheduleStatus,
  JoiningEventType,
  JoiningStatus,
  OverallDocumentVerificationStatus,
  PerDocumentVerificationStatus,
  SbiTransactionInternalStatus,
} from './models/admission-confirmation.enums';
import {
  CreateFeeScheduleDto,
  DummyUniversityPaymentDto,
  IssueDefectMemoDto,
  RecordDocumentVerificationDto,
  RecordJoiningDto,
  RecordReportingDto,
  ResolveDefectMemoDto,
  RespondDefectMemoDto,
  SbiCallbackDto,
  StudentAllotmentDecisionDto,
} from './dto/admission-confirmation.dto';
import { AdmissionStatusService } from './admission-status.service';
import { SbiEpayGatewayService } from './sbi-epay-gateway.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { assertPortalControlEnabled } from '../../common/utils/portal-controls.util';

@Injectable()
export class AdmissionConfirmationService {
  constructor(
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(StudentAllotment)
    private readonly studentAllotmentModel: typeof StudentAllotment,
    @InjectModel(StudentNotification)
    private readonly notificationModel: typeof StudentNotification,
    @InjectModel(SectionAdmissionMemo)
    private readonly sectionMemoModel: typeof SectionAdmissionMemo,
    @InjectModel(AdmissionFeeSchedule)
    private readonly feeScheduleModel: typeof AdmissionFeeSchedule,
    @InjectModel(AdmissionFeeComponent)
    private readonly feeComponentModel: typeof AdmissionFeeComponent,
    @InjectModel(AdmissionConfirmation)
    private readonly confirmationModel: typeof AdmissionConfirmation,
    @InjectModel(StudentFeeAssessment)
    private readonly assessmentModel: typeof StudentFeeAssessment,
    @InjectModel(AdmissionPaymentTransaction)
    private readonly txModel: typeof AdmissionPaymentTransaction,
    @InjectModel(AdmissionPaymentReceipt)
    private readonly receiptModel: typeof AdmissionPaymentReceipt,
    @InjectModel(StudentDocumentVerification)
    private readonly docVerifModel: typeof StudentDocumentVerification,
    @InjectModel(DefectMemo)
    private readonly defectMemoModel: typeof DefectMemo,
    @InjectModel(DefectMemoResponse)
    private readonly defectResponseModel: typeof DefectMemoResponse,
    @InjectModel(StudentJoiningEvent)
    private readonly joiningEventModel: typeof StudentJoiningEvent,
    @InjectModel(AdmissionStatusHistory)
    private readonly statusHistoryModel: typeof AdmissionStatusHistory,
    private readonly statusService: AdmissionStatusService,
    private readonly sbiGateway: SbiEpayGatewayService,
    private readonly collegesService: CollegesService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // =========================================================================
  // FEE SCHEDULE MANAGEMENT (ADMIN, STREAM-SCOPED)
  // =========================================================================

  async listFeeSchedules(admissionTypeId?: number) {
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;
    return this.feeScheduleModel.findAll({
      where,
      include: [
        { model: AdmissionCycle, attributes: ['publicId', 'code', 'name'] },
        { model: AdmissionFeeComponent },
      ],
      order: [['createdAt', 'DESC']],
    });
  }

  async createFeeSchedule(
    dto: CreateFeeScheduleDto,
    actor: AuthenticatedUser,
    expectedAdmissionTypeId?: number,
  ) {
    const cycle = await this.cycleModel.findOne({
      where: { publicId: dto.admissionCyclePublicId },
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');
    if (expectedAdmissionTypeId && cycle.admissionTypeId !== expectedAdmissionTypeId) {
      throw new ForbiddenException('Admission cycle does not belong to your active stream.');
    }

    const code = dto.scheduleCode.trim().toUpperCase();
    const exists = await this.feeScheduleModel.findOne({ where: { scheduleCode: code } });
    if (exists) throw new ConflictException(`Fee schedule '${code}' already exists.`);

    const created = await this.sequelize.transaction(async (transaction) => {
      const schedule = await this.feeScheduleModel.create(
        {
          admissionCycleId: cycle.id,
          admissionTypeId: cycle.admissionTypeId,
          scheduleCode: code,
          scheduleName: dto.scheduleName.trim(),
          versionNumber: 1,
          categoryScope: dto.categoryScope?.trim().toUpperCase() ?? null,
          currency: 'INR',
          paymentDeadline: dto.paymentDeadline ? new Date(dto.paymentDeadline) : null,
          status: FeeScheduleStatus.DRAFT,
          createdBy: actor.id,
        } as unknown as AdmissionFeeSchedule,
        { transaction },
      );

      for (let i = 0; i < dto.components.length; i++) {
        const c = dto.components[i];
        await this.feeComponentModel.create(
          {
            feeScheduleId: schedule.id,
            componentCode: c.componentCode.trim().toUpperCase(),
            componentName: c.componentName.trim(),
            collectedBy: c.collectedBy ?? FeeCollectorType.UNIVERSITY,
            amountInr: c.amountInr.toFixed(2),
            isRefundable: c.isRefundable ?? false,
            isMandatory: c.isMandatory ?? true,
            displayOrder: i + 1,
          } as unknown as AdmissionFeeComponent,
          { transaction },
        );
      }

      return schedule;
    });

    return this.feeScheduleModel.findByPk(created.id, { include: [AdmissionFeeComponent] });
  }

  async publishFeeSchedule(schedulePublicId: string, actor: AuthenticatedUser) {
    const sched = await this.feeScheduleModel.findOne({
      where: { publicId: schedulePublicId },
      include: [AdmissionFeeComponent],
    });
    if (!sched) throw new NotFoundException('Fee schedule not found.');
    if ((sched.components ?? []).length === 0) {
      throw new BadRequestException('Cannot publish a fee schedule with no fee components.');
    }
    sched.status = FeeScheduleStatus.PUBLISHED;
    await sched.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMISSION_FEE_SCHEDULE_PUBLISHED',
      module: 'admission_confirmation',
      resourceType: 'admission_fee_schedule',
      resourcePublicId: sched.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { scheduleCode: sched.scheduleCode },
    });

    return sched;
  }

  // =========================================================================
  // STUDENT ALLOTMENT CONFIRMATION & ACCEPTANCE / DECLINE
  // =========================================================================

  private async getOrInitStudentConfirmation(actor: AuthenticatedUser): Promise<AdmissionConfirmation> {
    const allotment = await this.studentAllotmentModel.findOne({
      where: {
        isCurrent: true,
        status: { [Op.in]: [StudentAllotmentStatus.ACTIVE, StudentAllotmentStatus.ACCEPTED, StudentAllotmentStatus.JOINED] },
      },
      include: [
        {
          model: Application,
          required: true,
          include: [{ model: StudentProfile, required: true, where: { userId: actor.id } }],
        },
        {
          model: CollegeCourseOffering,
          include: [{ model: CollegeCourse, include: [College, Course] }],
        },
        { model: AllotmentRound },
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
      ],
      order: [['allottedAt', 'DESC']],
    });

    if (!allotment) {
      throw new NotFoundException('No active published allotment found for your account.');
    }

    let conf = await this.confirmationModel.findOne({
      where: { studentAllotmentId: allotment.id },
    });

    if (!conf) {
      const collegeId = allotment.offering?.collegeCourse?.collegeId;
      if (!collegeId) throw new BadRequestException('Allotted college metadata is missing.');

      conf = await this.confirmationModel.create({
        studentAllotmentId: allotment.id,
        applicationId: allotment.applicationId,
        admissionCycleId: allotment.admissionCycleId,
        admissionTypeId: allotment.admissionTypeId,
        collegeId,
        responseStatus: AllotmentResponseStatus.PENDING,
        paymentStatus: AdmissionPaymentStatus.NOT_STARTED,
        reportingStatus: CollegeReportingStatus.NOT_REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.NOT_STARTED,
        joiningStatus: JoiningStatus.NOT_JOINED,
        overallStatus: 'AWAITING_STUDENT_ACCEPTANCE',
      } as unknown as AdmissionConfirmation);
    }

    return this.loadFullConfirmation(conf.id);
  }

  private async loadFullConfirmation(id: number): Promise<AdmissionConfirmation> {
    const conf = await this.confirmationModel.findByPk(id, {
      include: [
        {
          model: StudentAllotment,
          include: [
            { model: AllotmentRound },
            {
              model: CollegeCourseOffering,
              include: [{ model: CollegeCourse, include: [College, Course] }],
            },
          ],
        },
        {
          model: Application,
          include: [
            {
              model: StudentProfile,
              include: [
                { model: User, attributes: ['email', 'mobile'] },
                { model: StudentAddress },
              ],
            },
            {
              model: ApplicationAcademicRecord,
              include: [
                { model: EducationBoard, attributes: ['boardCode', 'boardName'] },
                { model: AcademicStream, attributes: ['streamCode', 'streamName'] },
                { model: ApplicationSubjectMark },
              ],
            },
            { model: ApplicationClaim },
            { model: ApplicationDocument },
          ],
        },
        { model: AdmissionCycle, include: [AdmissionType, AcademicYear] },
        { model: College },
        { model: StudentFeeAssessment },
        { model: AdmissionPaymentTransaction, include: [AdmissionPaymentReceipt] },
        { model: StudentDocumentVerification },
        { model: DefectMemo, include: [DefectMemoResponse] },
        { model: StudentJoiningEvent },
        { model: AdmissionStatusHistory },
      ],
    });
    if (!conf) throw new NotFoundException('Admission confirmation record not found.');
    return conf;
  }

  private async saveDimensionTransition(
    conf: AdmissionConfirmation,
    dimension: string,
    fromStatus: string,
    toStatus: string,
    actorId: number | null,
    remarks: string | null,
  ) {
    conf.overallStatus = this.statusService.deriveOverallStatus({
      responseStatus: conf.responseStatus,
      paymentStatus: conf.paymentStatus,
      reportingStatus: conf.reportingStatus,
      documentVerificationStatus: conf.documentVerificationStatus,
      joiningStatus: conf.joiningStatus,
    });
    await conf.save();

    await this.statusHistoryModel.create({
      admissionConfirmationId: conf.id,
      dimension,
      fromStatus,
      toStatus,
      overallStatusAfter: conf.overallStatus,
      actorUserId: actorId,
      remarks,
      changedAt: new Date(),
    } as unknown as AdmissionStatusHistory);
  }

  async getStudentConfirmation(actor: AuthenticatedUser) {
    return this.getOrInitStudentConfirmation(actor);
  }

  async acceptAllotment(dto: StudentAllotmentDecisionDto, actor: AuthenticatedUser) {
    const conf = await this.getOrInitStudentConfirmation(actor);
    if (conf.responseStatus === AllotmentResponseStatus.ACCEPTED) {
      return conf; // Idempotent
    }
    if (conf.responseStatus !== AllotmentResponseStatus.PENDING) {
      throw new BadRequestException(`Cannot accept allotment in '${conf.responseStatus}' status.`);
    }

    const prev = conf.responseStatus;
    conf.responseStatus = AllotmentResponseStatus.ACCEPTED;
    conf.respondedAt = new Date();
    conf.acceptanceReference = `ACC-${Date.now().toString().slice(-8)}`;
    conf.responseRemarks = dto.remarks?.trim() ?? null;
    await this.saveDimensionTransition(
      conf,
      'RESPONSE',
      prev,
      AllotmentResponseStatus.ACCEPTED,
      actor.id,
      'Student accepted published allotment.',
    );

    await this.studentAllotmentModel.update(
      { status: StudentAllotmentStatus.ACCEPTED },
      { where: { id: conf.studentAllotmentId } },
    );

    await this.notificationModel.create({
      userId: actor.id,
      applicationId: conf.applicationId,
      eventCode: 'ALLOTMENT_ACCEPTED',
      title: `Allotment Accepted (${conf.acceptanceReference})`,
      message: 'Your allotment acceptance has been recorded. Please review fee assessment and complete university fee payment.',
    } as unknown as StudentNotification);

    return this.loadFullConfirmation(conf.id);
  }

  async declineAllotment(dto: StudentAllotmentDecisionDto, actor: AuthenticatedUser) {
    const conf = await this.getOrInitStudentConfirmation(actor);
    if (conf.responseStatus !== AllotmentResponseStatus.PENDING) {
      throw new BadRequestException(`Cannot decline allotment in '${conf.responseStatus}' status.`);
    }
    const prev = conf.responseStatus;
    conf.responseStatus = AllotmentResponseStatus.DECLINED;
    conf.respondedAt = new Date();
    conf.responseRemarks = dto.remarks?.trim() ?? 'Declined by student';
    await this.saveDimensionTransition(
      conf,
      'RESPONSE',
      prev,
      AllotmentResponseStatus.DECLINED,
      actor.id,
      conf.responseRemarks,
    );
    return this.loadFullConfirmation(conf.id);
  }

  // =========================================================================
  // FEE ASSESSMENT & SBI e-PAY PAYMENT INITIATION / CALLBACK / RECEIPT
  // =========================================================================

  async assessStudentFee(actor: AuthenticatedUser) {
    let conf = await this.getOrInitStudentConfirmation(actor);
    if (conf.responseStatus === AllotmentResponseStatus.PENDING) {
      conf = await this.acceptAllotment(
        { remarks: 'Auto-accepted upon university fee assessment.' },
        actor,
      );
    } else if (conf.responseStatus !== AllotmentResponseStatus.ACCEPTED) {
      throw new BadRequestException('Accept your published allotment before assessing admission fees.');
    }

    const existing = (conf.feeAssessments ?? []).find((a) => a.isCurrent);
    if (existing) return existing;

    // Resolve published fee schedule for this admission cycle (category-specific first, then general)
    const schedules = await this.feeScheduleModel.findAll({
      where: {
        admissionCycleId: conf.admissionCycleId,
        status: FeeScheduleStatus.PUBLISHED,
      },
      include: [AdmissionFeeComponent],
      order: [['versionNumber', 'DESC']],
    });

    const allottedCat = conf.studentAllotment?.categoryCode?.toUpperCase() ?? null;
    const matched =
      schedules.find((s) => s.categoryScope && s.categoryScope.toUpperCase() === allottedCat) ??
      schedules.find((s) => !s.categoryScope) ??
      null;

    let feeScheduleId: number | null = null;
    let currency = 'INR';
    let dueDate: Date | null = null;
    let gross = 0;
    let breakdown: Array<{
      componentCode: string;
      componentName: string;
      amountInr: string;
      isRefundable: boolean;
      isMandatory: boolean;
    }> = [];

    if (matched) {
      feeScheduleId = matched.id;
      currency = matched.currency;
      dueDate = matched.paymentDeadline;
      const univComponents = (matched.components ?? []).filter(
        (c) => c.collectedBy === FeeCollectorType.UNIVERSITY,
      );
      for (const c of univComponents) {
        gross = DecimalMath.add(gross, c.amountInr);
      }
      breakdown = univComponents.map((c) => ({
        componentCode: c.componentCode,
        componentName: c.componentName,
        amountInr: Number(c.amountInr).toFixed(2),
        isRefundable: c.isRefundable,
        isMandatory: c.isMandatory,
      }));
    } else {
      // Fallback temporary university admission fee when no published schedule exists yet
      const isScSt = allottedCat === 'SC' || allottedCat === 'ST';
      gross = isScSt ? 500 : 1500;
      breakdown = [
        {
          componentCode: 'UNIV_ADMISSION_FEE',
          componentName: isScSt
            ? 'University Admission Fee (SC/ST Concessional)'
            : 'University Admission & Matriculation Fee',
          amountInr: gross.toFixed(2),
          isRefundable: false,
          isMandatory: true,
        },
      ];
    }

    const netPayable = Math.max(0, gross);

    const assessment = await this.assessmentModel.create({
      admissionConfirmationId: conf.id,
      feeScheduleId,
      assessmentVersion: 1,
      grossAmountInr: gross.toFixed(2),
      waiverAmountInr: '0.00',
      netPayableInr: netPayable.toFixed(2),
      currency,
      dueDate,
      componentBreakdown: breakdown,
      isCurrent: true,
    } as unknown as StudentFeeAssessment);

    if (netPayable === 0) {
      const prev = conf.paymentStatus;
      conf.paymentStatus = AdmissionPaymentStatus.NOT_REQUIRED;
      await this.saveDimensionTransition(
        conf,
        'PAYMENT',
        prev,
        AdmissionPaymentStatus.NOT_REQUIRED,
        actor.id,
        'Zero net university fee payable under approved schedule.',
      );
    }

    return assessment;
  }

  async completeDummyUniversityPayment(
    dto: DummyUniversityPaymentDto,
    actor: AuthenticatedUser,
  ) {
    await assertPortalControlEnabled(
      'allotment_fee_payment_open',
      'University allotment fee payment is currently closed by the University.',
      actor,
    );
    let conf = await this.getOrInitStudentConfirmation(actor);
    if (conf.responseStatus === AllotmentResponseStatus.PENDING) {
      conf = await this.acceptAllotment(
        { remarks: 'Auto-accepted upon university fee payment.' },
        actor,
      );
    } else if (conf.responseStatus !== AllotmentResponseStatus.ACCEPTED) {
      throw new BadRequestException('Allotment must be accepted before payment.');
    }

    if (conf.paymentStatus === AdmissionPaymentStatus.SUCCESS) {
      const existingTx = (conf.transactions ?? []).find(
        (t) => t.internalStatus === SbiTransactionInternalStatus.SUCCESS && t.serverVerified,
      );
      return {
        idempotent: true,
        receiptNumber: existingTx?.receipt?.receiptNumber ?? null,
        merchantOrderNo: existingTx?.merchantOrderNo ?? null,
        sbiTransactionRef: existingTx?.sbiTransactionRef ?? null,
        amountPaidInr: existingTx?.requestedAmountInr ?? '0.00',
        confirmation: await this.loadFullConfirmation(conf.id),
      };
    }

    const assessment =
      (conf.feeAssessments ?? []).find((a) => a.isCurrent) ??
      (await this.assessStudentFee(actor));

    const method = dto.paymentMethod ?? 'UPI';
    const defaultDetail: Record<string, string> = {
      UPI: 'student@sbi',
      NET_BANKING: 'State Bank of India (SBI)',
      DEBIT_CARD: 'XXXX-XXXX-XXXX-4242',
      CREDIT_CARD: 'XXXX-XXXX-XXXX-8888',
    };
    const channelDetail =
      dto.paymentChannelDetail?.trim() || defaultDetail[method] || 'student@sbi';

    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = String(Math.floor(100000 + Math.random() * 900000));
    const merchantOrderNo = `KUSBI-ADM-${conf.id}-${ymd}${suffix}`;
    const sbiTransactionRef = `SBIEPAY${ymd}${suffix}`;
    const receiptNumber = `KURCPT-${conf.id}-${suffix}`;

    await this.sequelize.transaction(async (transaction) => {
      const tx = await this.txModel.create(
        {
          admissionConfirmationId: conf.id,
          feeAssessmentId: assessment.id,
          merchantOrderNo,
          sbiTransactionRef,
          gatewayMode: 'SANDBOX',
          requestedAmountInr: assessment.netPayableInr,
          currency: assessment.currency,
          rawGatewayStatus: 'SUCCESS',
          internalStatus: SbiTransactionInternalStatus.SUCCESS,
          signatureVerified: true,
          serverVerified: true,
          callbackReceivedAt: now,
          verifiedAt: now,
          failureReason: null,
        } as unknown as AdmissionPaymentTransaction,
        { transaction },
      );

      await this.receiptModel.create(
        {
          paymentTransactionId: tx.id,
          receiptNumber,
          amountPaidInr: assessment.netPayableInr,
          currency: assessment.currency,
          issuedAt: now,
          receiptSnapshot: {
            gateway: 'SBI_EPAY',
            mode: 'DUMMY',
            paymentMethod: method,
            paymentChannelDetail: channelDetail,
            merchantOrderNo,
            sbiTransactionRef,
            amountInr: assessment.netPayableInr,
            components: assessment.componentBreakdown ?? [],
          },
        } as unknown as AdmissionPaymentReceipt,
        { transaction },
      );
    });

    const prevPay = conf.paymentStatus;
    conf.paymentStatus = AdmissionPaymentStatus.SUCCESS;
    await this.saveDimensionTransition(
      conf,
      'PAYMENT',
      prevPay,
      AdmissionPaymentStatus.SUCCESS,
      actor.id,
      `SBI e-Pay university admission fee paid (${method}, ${channelDetail}, ref: ${sbiTransactionRef}, receipt: ${receiptNumber}).`,
    );

    await this.notificationModel.create({
      userId: actor.id,
      applicationId: conf.applicationId,
      eventCode: 'UNIVERSITY_FEE_PAID',
      title: `University Fee Paid (${receiptNumber})`,
      message: `Your university admission fee of INR ${assessment.netPayableInr} has been verified via SBI e-Pay (${method}). Bank Ref: ${sbiTransactionRef}.`,
    } as unknown as StudentNotification);

    return {
      idempotent: false,
      receiptNumber,
      merchantOrderNo,
      sbiTransactionRef,
      paymentMethod: method,
      paymentChannelDetail: channelDetail,
      amountPaidInr: assessment.netPayableInr,
      confirmation: await this.loadFullConfirmation(conf.id),
    };
  }

  async initiateSbiPayment(actor: AuthenticatedUser) {
    await assertPortalControlEnabled(
      'allotment_fee_payment_open',
      'University allotment fee payment is currently closed by the University.',
      actor,
    );
    const conf = await this.getOrInitStudentConfirmation(actor);
    if (conf.responseStatus !== AllotmentResponseStatus.ACCEPTED) {
      throw new BadRequestException('Allotment must be accepted before payment initiation.');
    }
    if (conf.paymentStatus === AdmissionPaymentStatus.SUCCESS) {
      throw new ConflictException('University admission fee is already verified as PAID.');
    }

    const assessment =
      (conf.feeAssessments ?? []).find((a) => a.isCurrent) ??
      (await this.assessStudentFee(actor));

    if (Number(assessment.netPayableInr) <= 0) {
      throw new BadRequestException('No payable university fee is due.');
    }

    // Prevent concurrent un-reconciled pending attempts
    const pendingTx = (conf.transactions ?? []).find((t) =>
      [SbiTransactionInternalStatus.INITIATED, SbiTransactionInternalStatus.PENDING].includes(
        t.internalStatus,
      ),
    );
    if (pendingTx) {
      throw new ConflictException(
        `An existing payment attempt (${pendingTx.merchantOrderNo}) is still pending. Please verify/reconcile it before initiating a new payment.`,
      );
    }

    const merchantOrderNo = `KUSBI-${conf.id}-${Date.now()}`;
    const gatewayPayload = this.sbiGateway.buildInitiationRequest({
      merchantOrderNo,
      amountInr: assessment.netPayableInr,
      currency: assessment.currency,
    });

    const tx = await this.txModel.create({
      admissionConfirmationId: conf.id,
      feeAssessmentId: assessment.id,
      merchantOrderNo,
      gatewayMode: gatewayPayload.gatewayMode,
      requestedAmountInr: assessment.netPayableInr,
      currency: assessment.currency,
      internalStatus: SbiTransactionInternalStatus.INITIATED,
      signatureVerified: false,
      serverVerified: false,
    } as unknown as AdmissionPaymentTransaction);

    const prevPay = conf.paymentStatus;
    conf.paymentStatus = AdmissionPaymentStatus.INITIATED;
    await this.saveDimensionTransition(
      conf,
      'PAYMENT',
      prevPay,
      AdmissionPaymentStatus.INITIATED,
      actor.id,
      `SBI e-Pay order ${merchantOrderNo} initiated.`,
    );

    return {
      transactionPublicId: tx.publicId,
      merchantOrderNo: tx.merchantOrderNo,
      gateway: gatewayPayload,
    };
  }

  /**
   * Server-side SBI e-Pay callback processor:
   * - Verifies HMAC signature, merchantId, orderNo, amount, and currency.
   * - Idempotent on duplicate callbacks (never issues duplicate receipts).
   * - Only server-verified SUCCESS updates paymentStatus to SUCCESS and issues receipt.
   */
  async handleSbiCallback(dto: SbiCallbackDto) {
    const tx = await this.txModel.findOne({
      where: { merchantOrderNo: dto.merchantOrderNo },
      include: [AdmissionPaymentReceipt, StudentFeeAssessment],
    });
    if (!tx) throw new NotFoundException('Payment order not found.');

    const verification = this.sbiGateway.verifyCallback(
      dto,
      tx.merchantOrderNo,
      tx.requestedAmountInr,
      tx.currency,
    );

    if (!verification.valid) {
      await tx.update({
        internalStatus: SbiTransactionInternalStatus.RECONCILIATION_REQUIRED,
        failureReason: verification.reason,
        callbackReceivedAt: new Date(),
      });
      throw new BadRequestException({
        code: verification.reason,
        message: `SBI e-Pay callback verification failed: ${verification.reason}`,
      });
    }

    // Idempotency: if already verified SUCCESS, return existing receipt without duplicating
    if (tx.internalStatus === SbiTransactionInternalStatus.SUCCESS && tx.serverVerified) {
      return {
        idempotent: true,
        status: tx.internalStatus,
        receiptNumber: tx.receipt?.receiptNumber ?? null,
      };
    }

    const mappedStatus = this.sbiGateway.mapGatewayStatus(dto.gatewayStatus);
    const now = new Date();
    const conf = await this.confirmationModel.findByPk(tx.admissionConfirmationId);
    if (!conf) throw new NotFoundException('Admission confirmation record not found.');

    let receiptNumber: string | null = null;

    await this.sequelize.transaction(async (transaction) => {
      await tx.update(
        {
          sbiTransactionRef: dto.sbiTransactionRef,
          rawGatewayStatus: dto.gatewayStatus,
          internalStatus: mappedStatus,
          signatureVerified: true,
          serverVerified: mappedStatus === SbiTransactionInternalStatus.SUCCESS,
          callbackReceivedAt: now,
          verifiedAt: mappedStatus === SbiTransactionInternalStatus.SUCCESS ? now : null,
          failureReason:
            mappedStatus === SbiTransactionInternalStatus.SUCCESS
              ? null
              : `Gateway returned status '${dto.gatewayStatus}'`,
        },
        { transaction },
      );

      if (mappedStatus === SbiTransactionInternalStatus.SUCCESS) {
        receiptNumber = `KURCPT-${tx.id}-${Date.now().toString().slice(-5)}`;
        await this.receiptModel.create(
          {
            paymentTransactionId: tx.id,
            receiptNumber,
            amountPaidInr: tx.requestedAmountInr,
            currency: tx.currency,
            issuedAt: now,
            receiptSnapshot: {
              merchantOrderNo: tx.merchantOrderNo,
              sbiTransactionRef: dto.sbiTransactionRef,
              amountInr: tx.requestedAmountInr,
              components: tx.feeAssessment?.componentBreakdown ?? [],
            },
          } as unknown as AdmissionPaymentReceipt,
          { transaction },
        );
      }
    });

    const prevPay = conf.paymentStatus;
    conf.paymentStatus =
      mappedStatus === SbiTransactionInternalStatus.SUCCESS
        ? AdmissionPaymentStatus.SUCCESS
        : mappedStatus === SbiTransactionInternalStatus.FAILED ||
            mappedStatus === SbiTransactionInternalStatus.CANCELLED
          ? AdmissionPaymentStatus.FAILED
          : AdmissionPaymentStatus.PENDING;

    await this.saveDimensionTransition(
      conf,
      'PAYMENT',
      prevPay,
      conf.paymentStatus,
      null,
      `SBI e-Pay callback verified (${mappedStatus}, ref: ${dto.sbiTransactionRef}).`,
    );

    return {
      idempotent: false,
      status: mappedStatus,
      receiptNumber,
    };
  }

  async adminPaymentSummary(admissionTypeId?: number) {
    const confWhere: Record<string, unknown> = {};
    if (admissionTypeId) confWhere.admissionTypeId = admissionTypeId;

    const txs = await this.txModel.findAll({
      include: [
        {
          model: AdmissionConfirmation,
          where: confWhere,
          required: true,
          include: [
            { model: Application, include: [{ model: StudentProfile, attributes: ['fullName'] }] },
            { model: College, attributes: ['collegeCode', 'name'] },
          ],
        },
        { model: AdmissionPaymentReceipt },
      ],
      order: [['createdAt', 'DESC']],
    });

    // Collected revenue strictly excludes pending/failed/unverified transactions
    let verifiedRevenue = 0;
    for (const t of txs) {
      if (t.internalStatus === SbiTransactionInternalStatus.SUCCESS && t.serverVerified) {
        verifiedRevenue = DecimalMath.add(verifiedRevenue, t.requestedAmountInr);
      }
    }

    return {
      summary: {
        totalTransactions: txs.length,
        verifiedSuccessCount: txs.filter(
          (t) => t.internalStatus === SbiTransactionInternalStatus.SUCCESS && t.serverVerified,
        ).length,
        pendingOrInitiatedCount: txs.filter((t) =>
          [SbiTransactionInternalStatus.INITIATED, SbiTransactionInternalStatus.PENDING].includes(
            t.internalStatus,
          ),
        ).length,
        reconciliationRequiredCount: txs.filter(
          (t) => t.internalStatus === SbiTransactionInternalStatus.RECONCILIATION_REQUIRED,
        ).length,
        verifiedCollectedRevenueInr: verifiedRevenue.toFixed(2),
      },
      transactions: txs,
    };
  }

  // =========================================================================
  // COLLEGE REPORTING, ORIGINAL DOCUMENT VERIFICATION, DEFECT MEMOS & JOINING
  // =========================================================================

  private async loadConfirmationWithCollegeScope(
    confirmationPublicId: string,
    actor: AuthenticatedUser,
  ): Promise<AdmissionConfirmation> {
    const conf = await this.confirmationModel.findOne({
      where: { publicId: confirmationPublicId },
    });
    if (!conf) throw new NotFoundException('Admission confirmation record not found.');
    await this.collegesService.assertCollegeAccess(actor, conf.collegeId);
    return this.loadFullConfirmation(conf.id);
  }

  private async syncMissingConfirmationsForAllotments(
    collegeIds?: number[],
    admissionTypeId?: number,
  ): Promise<void> {
    const allotmentWhere: Record<string, unknown> = {
      isCurrent: true,
      status: {
        [Op.in]: [
          StudentAllotmentStatus.ACTIVE,
          StudentAllotmentStatus.ACCEPTED,
          StudentAllotmentStatus.JOINED,
        ],
      },
    };
    if (admissionTypeId) allotmentWhere.admissionTypeId = admissionTypeId;

    const collegeCourseInclude: Record<string, unknown> = {
      model: CollegeCourse,
      required: true,
    };
    if (collegeIds && collegeIds.length > 0) {
      collegeCourseInclude.where = { collegeId: { [Op.in]: collegeIds } };
    }

    const activeAllotments = await this.studentAllotmentModel.findAll({
      where: allotmentWhere,
      include: [
        {
          model: AllotmentRound,
          required: true,
          where: { roundType: { [Op.ne]: AllotmentRoundType.TRIAL } },
        },
        {
          model: CollegeCourseOffering,
          required: true,
          include: [collegeCourseInclude as unknown as { model: typeof CollegeCourse; required: boolean; where?: Record<string, unknown> }],
        },
      ],
    });
    if (activeAllotments.length === 0) return;

    const allotmentIds = activeAllotments.map((a) => a.id);
    const existing = await this.confirmationModel.findAll({
      where: { studentAllotmentId: { [Op.in]: allotmentIds } },
      attributes: ['studentAllotmentId'],
    });
    const existingSet = new Set(existing.map((e) => e.studentAllotmentId));

    const toCreate = activeAllotments
      .filter((a) => !existingSet.has(a.id) && a.offering?.collegeCourse?.collegeId)
      .map((a) => ({
        studentAllotmentId: a.id,
        applicationId: a.applicationId,
        admissionCycleId: a.admissionCycleId,
        admissionTypeId: a.admissionTypeId,
        collegeId: a.offering.collegeCourse.collegeId,
        responseStatus:
          a.status === StudentAllotmentStatus.ACCEPTED ||
          a.status === StudentAllotmentStatus.JOINED
            ? AllotmentResponseStatus.ACCEPTED
            : AllotmentResponseStatus.PENDING,
        paymentStatus: AdmissionPaymentStatus.NOT_STARTED,
        reportingStatus: CollegeReportingStatus.NOT_REPORTED,
        documentVerificationStatus: OverallDocumentVerificationStatus.NOT_STARTED,
        joiningStatus: JoiningStatus.NOT_JOINED,
        overallStatus:
          a.status === StudentAllotmentStatus.ACCEPTED ||
          a.status === StudentAllotmentStatus.JOINED
            ? 'AWAITING_FEE_PAYMENT'
            : 'AWAITING_STUDENT_ACCEPTANCE',
      }));

    if (toCreate.length > 0) {
      await this.confirmationModel.bulkCreate(
        toCreate as unknown as AdmissionConfirmation[],
        { ignoreDuplicates: true },
      );
    }
  }

  async listCollegeAdmissionStudents(actor: AuthenticatedUser, admissionTypeId?: number) {
    const isGlobalAdmin = actor.roles.some((r) =>
      ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF'].includes(r),
    );
    const where: Record<string, unknown> = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;

    let assignedIds: number[] | undefined;
    if (!isGlobalAdmin) {
      assignedIds = await this.collegesService.getAssignedCollegeIdsForUser(actor.id);
      if (assignedIds.length === 0) return [];
      where.collegeId = { [Op.in]: assignedIds };
    }

    await this.syncMissingConfirmationsForAllotments(assignedIds, admissionTypeId);

    const rows = await this.confirmationModel.findAll({
      where,
      include: [
        { model: College, attributes: ['publicId', 'collegeCode', 'name'] },
        {
          model: StudentAllotment,
          include: [
            { model: AllotmentRound, attributes: ['id', 'roundNumber', 'roundName'] },
            {
              model: CollegeCourseOffering,
              include: [{ model: CollegeCourse, include: [Course] }],
            },
          ],
        },
        {
          model: Application,
          include: [{ model: StudentProfile, attributes: ['fullName'] }],
        },
        { model: DefectMemo, include: [DefectMemoResponse] },
      ],
      order: [['updatedAt', 'DESC']],
    });

    if (isGlobalAdmin || rows.length === 0) {
      return rows;
    }

    // For College Login: when a newer allotment round (e.g. 2nd Allotment) is published,
    // show only the latest round's allotted students in Verification & Joining;
    // earlier-round permanently joined students remain in the Admitted Students list.
    const cycleIds = Array.from(new Set(rows.map((r) => r.admissionCycleId)));
    const latestRoundByCycle = new Map<number, number>();
    for (const cycleId of cycleIds) {
      const latestInCycle = await this.studentAllotmentModel.findOne({
        where: { admissionCycleId: cycleId, isCurrent: true },
        attributes: ['allotmentRoundId'],
        order: [
          ['allottedAt', 'DESC'],
          ['id', 'DESC'],
        ],
      });
      if (latestInCycle?.allotmentRoundId) {
        latestRoundByCycle.set(cycleId, latestInCycle.allotmentRoundId);
      }
    }

    return rows.filter((r) => {
      const latestRoundId = latestRoundByCycle.get(r.admissionCycleId);
      if (!latestRoundId) return true;
      return r.studentAllotment?.allotmentRoundId === latestRoundId;
    });
  }

  async getCollegeAdmissionStudentDetails(
    confirmationPublicId: string,
    actor: AuthenticatedUser,
  ) {
    return this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
  }

  async recordCollegeReporting(
    confirmationPublicId: string,
    dto: RecordReportingDto,
    actor: AuthenticatedUser,
  ) {
    await assertPortalControlEnabled(
      'college_admission_open',
      'College admission & joining window is currently closed by University Super Admin.',
      actor,
    );
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    if (
      conf.responseStatus === AllotmentResponseStatus.DECLINED ||
      conf.responseStatus === AllotmentResponseStatus.EXPIRED
    ) {
      throw new BadRequestException(
        `Cannot record college reporting for a '${conf.responseStatus}' allotment.`,
      );
    }
    const prev = conf.reportingStatus;
    conf.reportingStatus = CollegeReportingStatus.REPORTED;
    conf.reportedAt = new Date();
    conf.reportedBy = actor.id;
    conf.reportingMethod = dto.reportingMethod?.trim() || 'PHYSICAL_IN_PERSON';
    conf.reportingRemarks = dto.remarks?.trim() ?? null;

    await this.saveDimensionTransition(
      conf,
      'REPORTING',
      prev,
      CollegeReportingStatus.REPORTED,
      actor.id,
      `Physical reporting recorded (${conf.reportingMethod}).`,
    );
    return this.loadFullConfirmation(conf.id);
  }

  async recordDocumentVerification(
    confirmationPublicId: string,
    dto: RecordDocumentVerificationDto,
    actor: AuthenticatedUser,
  ) {
    await assertPortalControlEnabled(
      'college_admission_open',
      'College admission & joining window is currently closed by University Super Admin.',
      actor,
    );
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    if (conf.reportingStatus !== CollegeReportingStatus.REPORTED) {
      throw new BadRequestException('Record physical college reporting before verifying originals.');
    }

    const isNegativeOutcome =
      [
        PerDocumentVerificationStatus.DEFECTIVE,
        PerDocumentVerificationStatus.MISSING,
        PerDocumentVerificationStatus.REJECTED,
      ].includes(dto.verificationStatus) || dto.copyMatchesOriginal === 'NO';

    if (isNegativeOutcome && !dto.remarks?.trim()) {
      throw new BadRequestException(
        'Remarks are mandatory when a document is marked DEFECTIVE, MISSING, REJECTED, or does not match the original.',
      );
    }

    if (
      dto.verificationStatus === PerDocumentVerificationStatus.VERIFIED &&
      !dto.originalInspected &&
      dto.copyMatchesOriginal !== 'NOT_APPLICABLE'
    ) {
      throw new BadRequestException(
        'Cannot mark a document VERIFIED unless the physical original was inspected (or marked NOT_APPLICABLE).',
      );
    }

    const code = dto.documentCode.trim().toUpperCase();
    const existing = await this.docVerifModel.findOne({
      where: { admissionConfirmationId: conf.id, documentCode: code },
    });

    const now = new Date();
    if (existing) {
      await existing.update({
        documentName: dto.documentName.trim(),
        originalInspected: dto.originalInspected,
        copyMatchesOriginal: dto.copyMatchesOriginal,
        verificationStatus: dto.verificationStatus,
        defectReasonCode: dto.defectReasonCode?.trim() ?? null,
        remarks: dto.remarks?.trim() ?? null,
        verifiedBy: actor.id,
        verifiedAt: now,
      });
    } else {
      await this.docVerifModel.create({
        admissionConfirmationId: conf.id,
        documentCode: code,
        documentName: dto.documentName.trim(),
        originalInspected: dto.originalInspected,
        copyMatchesOriginal: dto.copyMatchesOriginal,
        verificationStatus: dto.verificationStatus,
        defectReasonCode: dto.defectReasonCode?.trim() ?? null,
        remarks: dto.remarks?.trim() ?? null,
        verifiedBy: actor.id,
        verifiedAt: now,
      } as unknown as StudentDocumentVerification);
    }

    // Recalculate overall document verification status
    const allDocs = await this.docVerifModel.findAll({
      where: { admissionConfirmationId: conf.id },
    });
    const prev = conf.documentVerificationStatus;
    if (allDocs.some((d) => d.verificationStatus === PerDocumentVerificationStatus.REJECTED)) {
      conf.documentVerificationStatus = OverallDocumentVerificationStatus.REJECTED;
    } else if (
      allDocs.some((d) =>
        [PerDocumentVerificationStatus.DEFECTIVE, PerDocumentVerificationStatus.MISSING].includes(
          d.verificationStatus,
        ),
      )
    ) {
      conf.documentVerificationStatus = OverallDocumentVerificationStatus.DEFECT_ISSUED;
    } else if (
      allDocs.length > 0 &&
      allDocs.every((d) =>
        [PerDocumentVerificationStatus.VERIFIED, PerDocumentVerificationStatus.NOT_APPLICABLE].includes(
          d.verificationStatus,
        ),
      )
    ) {
      conf.documentVerificationStatus = OverallDocumentVerificationStatus.VERIFIED;
    } else {
      conf.documentVerificationStatus = OverallDocumentVerificationStatus.IN_PROGRESS;
    }

    await this.saveDimensionTransition(
      conf,
      'DOCUMENT_VERIFICATION',
      prev,
      conf.documentVerificationStatus,
      actor.id,
      `Document ${code} marked ${dto.verificationStatus}.`,
    );

    return this.loadFullConfirmation(conf.id);
  }

  async issueDefectMemo(
    confirmationPublicId: string,
    dto: IssueDefectMemoDto,
    actor: AuthenticatedUser,
  ) {
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    const memoReference = `DM-${conf.id}-${Date.now().toString().slice(-6)}`;

    const memo = await this.defectMemoModel.create({
      admissionConfirmationId: conf.id,
      memoReference,
      documentCode: dto.documentCode.trim().toUpperCase(),
      defectReason: dto.defectReason.trim(),
      requiredCorrectiveAction: dto.requiredCorrectiveAction.trim(),
      responseDeadline: dto.responseDeadline ? new Date(dto.responseDeadline) : null,
      isBlockingJoining: dto.isBlockingJoining ?? true,
      status: DefectMemoStatus.ISSUED,
      issuedBy: actor.id,
      issuedAt: new Date(),
    } as unknown as DefectMemo);

    const prev = conf.documentVerificationStatus;
    conf.documentVerificationStatus = OverallDocumentVerificationStatus.DEFECT_ISSUED;
    await this.saveDimensionTransition(
      conf,
      'DEFECT_MEMO',
      prev,
      OverallDocumentVerificationStatus.DEFECT_ISSUED,
      actor.id,
      `Defect memo ${memoReference} issued for ${memo.documentCode}.`,
    );

    return memo;
  }

  async studentRespondDefectMemo(
    memoPublicId: string,
    dto: RespondDefectMemoDto,
    actor: AuthenticatedUser,
  ) {
    const memo = await this.defectMemoModel.findOne({
      where: { publicId: memoPublicId },
      include: [
        {
          model: AdmissionConfirmation,
          include: [{ model: Application, include: [StudentProfile] }],
        },
      ],
    });
    if (!memo) throw new NotFoundException('Defect memo not found.');
    if (memo.admissionConfirmation?.application?.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only respond to your own defect memos.');
    }

    await this.defectResponseModel.create({
      defectMemoId: memo.id,
      studentUserId: actor.id,
      responseText: dto.responseText.trim(),
      correctedDocumentRef: dto.correctedDocumentRef?.trim() ?? null,
      submittedAt: new Date(),
    } as unknown as DefectMemoResponse);

    // Note: Student response NEVER auto-verifies the document; college must re-verify!
    memo.status = dto.correctedDocumentRef
      ? DefectMemoStatus.CORRECTION_SUBMITTED
      : DefectMemoStatus.STUDENT_RESPONDED;
    await memo.save();

    const conf = await this.confirmationModel.findByPk(memo.admissionConfirmationId);
    if (conf) {
      const prev = conf.documentVerificationStatus;
      conf.documentVerificationStatus = OverallDocumentVerificationStatus.CORRECTION_SUBMITTED;
      await this.saveDimensionTransition(
        conf,
        'DEFECT_MEMO',
        prev,
        OverallDocumentVerificationStatus.CORRECTION_SUBMITTED,
        actor.id,
        `Student responded to defect memo ${memo.memoReference}. Pending college re-verification.`,
      );
    }

    return memo;
  }

  async resolveDefectMemo(
    memoPublicId: string,
    resolved: boolean,
    dto: ResolveDefectMemoDto,
    actor: AuthenticatedUser,
  ) {
    const canResolve = (actor.roles ?? []).some((r) =>
      ['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'SECTION_STAFF'].includes(r),
    );
    if (!canResolve) {
      throw new ForbiddenException(
        'Only Super Admin, University Admin, or Section Staff can resolve or reject defect memos. Colleges can issue defect memos.',
      );
    }

    const memo = await this.defectMemoModel.findOne({
      where: { publicId: memoPublicId },
      include: [AdmissionConfirmation],
    });
    if (!memo) throw new NotFoundException('Defect memo not found.');

    memo.status = resolved ? DefectMemoStatus.RESOLVED : DefectMemoStatus.REJECTED;
    memo.resolvedBy = actor.id;
    memo.resolvedAt = new Date();
    memo.resolutionRemarks = dto.resolutionRemarks?.trim() ?? null;
    await memo.save();

    const conf = await this.confirmationModel.findByPk(memo.admissionConfirmationId, {
      include: [{ model: Application, include: [StudentProfile] }],
    });
    if (conf) {
      const unresolvedBlocking = await this.defectMemoModel.count({
        where: {
          admissionConfirmationId: conf.id,
          isBlockingJoining: true,
          status: { [Op.notIn]: [DefectMemoStatus.RESOLVED, DefectMemoStatus.CANCELLED] },
        },
      });
      const prev = conf.documentVerificationStatus;
      const shouldReAdmit = resolved && dto.reAdmitToSameCollege !== false;

      if (resolved && unresolvedBlocking === 0) {
        conf.documentVerificationStatus = OverallDocumentVerificationStatus.VERIFIED;
        if (shouldReAdmit) {
          if (conf.joiningStatus === JoiningStatus.JOINING_CANCELLED) {
            conf.joiningStatus = JoiningStatus.NOT_JOINED;
          }
          if (conf.reportingStatus !== CollegeReportingStatus.REPORTED) {
            conf.reportingStatus = CollegeReportingStatus.REPORTED;
            conf.reportedAt = conf.reportedAt ?? new Date();
          }
        }
      } else if (!resolved) {
        conf.documentVerificationStatus = OverallDocumentVerificationStatus.REJECTED;
      }

      const remarksMsg = dto.resolutionRemarks?.trim();
      const transitionNote = shouldReAdmit
        ? `Defect memo ${memo.memoReference} RESOLVED & RE-ADMIT approved for same college.${remarksMsg ? ` Message: ${remarksMsg}` : ''}`
        : `Defect memo ${memo.memoReference} ${resolved ? 'RESOLVED' : 'REJECTED'}.${remarksMsg ? ` Remarks: ${remarksMsg}` : ''}`;

      await this.saveDimensionTransition(
        conf,
        'DEFECT_MEMO',
        prev,
        conf.documentVerificationStatus,
        actor.id,
        transitionNote,
      );

      // Record an issued RE_ADMIT memo in section_admission_memos & notify student
      if (shouldReAdmit) {
        const now = new Date();
        const validUntilDate = new Date(now.getTime() + 14 * 86400_000)
          .toISOString()
          .slice(0, 10);
        const memoNumber = `READMIT-${conf.id}-${Date.now().toString().slice(-6)}`;
        await this.sectionMemoModel.create({
          memoNumber,
          memoType: SectionMemoType.RE_ADMIT,
          applicationId: conf.applicationId,
          admissionTypeId: conf.admissionTypeId,
          admissionCycleId: conf.admissionCycleId,
          collegeId: conf.collegeId,
          courseId: null,
          policyOrderReference: memo.memoReference,
          reason: `Defect Memo ${memo.memoReference} resolved — student re-admitted to join the same college.`,
          conditionsText: remarksMsg || 'Student eligible to complete joining at the same allotted college.',
          validUntil: validUntilDate,
          status: SectionMemoStatus.ISSUED,
          decisionRemarks: remarksMsg || 'Resolved & Re-Admitted to same college.',
          createdBy: actor.id,
          approvedBy: actor.id,
          approvedAt: now,
          issuedAt: now,
        } as unknown as SectionAdmissionMemo);

        const studentUserId = conf.application?.studentProfile?.userId;
        if (studentUserId) {
          await this.notificationModel.create({
            userId: studentUserId,
            applicationId: conf.applicationId,
            eventCode: 'DEFECT_MEMO_RESOLVED_READMIT',
            title: 'Defect Memo Resolved — Re-Admitted to Same College',
            message:
              remarksMsg ||
              `Your defect memo (${memo.memoReference}) has been resolved by the University Section. You are re-admitted and eligible to join your allotted college.`,
            isRead: false,
          } as unknown as StudentNotification);
        }
      }
    }

    return memo;
  }

  // =========================================================================
  // TEMPORARY JOINING, PERMANENT JOINING, CONVERSION & CANCELLATION
  // =========================================================================

  async recordTemporaryJoining(
    confirmationPublicId: string,
    dto: RecordJoiningDto,
    actor: AuthenticatedUser,
  ) {
    await assertPortalControlEnabled(
      'college_admission_open',
      'College admission & joining window is currently closed by University Super Admin.',
      actor,
    );
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    const errors = this.statusService.validateTemporaryJoiningEligibility({
      responseStatus: conf.responseStatus,
      paymentStatus: conf.paymentStatus,
      reportingStatus: conf.reportingStatus,
      documentVerificationStatus: conf.documentVerificationStatus,
      joiningStatus: conf.joiningStatus,
    });
    if (errors.length > 0) {
      throw new BadRequestException({ message: 'Temporary joining conditions not met.', errors });
    }

    const prev = conf.joiningStatus;
    conf.joiningStatus = JoiningStatus.TEMPORARILY_JOINED;

    await this.joiningEventModel.create({
      admissionConfirmationId: conf.id,
      joiningType: JoiningEventType.TEMPORARY,
      pendingConditions: dto.pendingConditions?.trim() ?? null,
      provisionalDeadline: dto.provisionalDeadline ? new Date(dto.provisionalDeadline) : null,
      remarks: dto.remarks?.trim() ?? null,
      recordedBy: actor.id,
      recordedAt: new Date(),
    } as unknown as StudentJoiningEvent);

    await this.saveDimensionTransition(
      conf,
      'JOINING',
      prev,
      JoiningStatus.TEMPORARILY_JOINED,
      actor.id,
      dto.remarks?.trim() || 'Temporary joining recorded by college.',
    );

    return this.loadFullConfirmation(conf.id);
  }

  async recordPermanentJoining(
    confirmationPublicId: string,
    isConversion: boolean,
    dto: RecordJoiningDto,
    actor: AuthenticatedUser,
  ) {
    await assertPortalControlEnabled(
      'college_admission_open',
      'College admission & joining window is currently closed by University Super Admin.',
      actor,
    );
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    if (isConversion && conf.joiningStatus !== JoiningStatus.TEMPORARILY_JOINED) {
      throw new BadRequestException('Only TEMPORARILY_JOINED records can be converted to permanent.');
    }

    const unresolvedBlocking = await this.defectMemoModel.count({
      where: {
        admissionConfirmationId: conf.id,
        isBlockingJoining: true,
        status: { [Op.notIn]: [DefectMemoStatus.RESOLVED, DefectMemoStatus.CANCELLED] },
      },
    });

    const errors = this.statusService.validatePermanentJoiningEligibility(
      {
        responseStatus: conf.responseStatus,
        paymentStatus: conf.paymentStatus,
        reportingStatus: conf.reportingStatus,
        documentVerificationStatus: conf.documentVerificationStatus,
        joiningStatus: conf.joiningStatus,
      },
      unresolvedBlocking,
    );
    if (errors.length > 0) {
      throw new BadRequestException({
        message: 'Permanent joining blocked — mandatory conditions not met.',
        errors,
      });
    }

    const prev = conf.joiningStatus;
    conf.joiningStatus = JoiningStatus.PERMANENTLY_JOINED;

    await this.joiningEventModel.create({
      admissionConfirmationId: conf.id,
      joiningType: isConversion
        ? JoiningEventType.CONVERT_TO_PERMANENT
        : JoiningEventType.PERMANENT,
      remarks: dto.remarks?.trim() ?? null,
      checklistSnapshot: {
        paymentStatus: conf.paymentStatus,
        documentVerificationStatus: conf.documentVerificationStatus,
        verifiedDocumentsCount: (conf.documentVerifications ?? []).length,
      },
      recordedBy: actor.id,
      recordedAt: new Date(),
    } as unknown as StudentJoiningEvent);

    await this.studentAllotmentModel.update(
      { status: StudentAllotmentStatus.JOINED },
      { where: { id: conf.studentAllotmentId } },
    );

    await this.saveDimensionTransition(
      conf,
      'JOINING',
      prev,
      JoiningStatus.PERMANENTLY_JOINED,
      actor.id,
      isConversion
        ? 'Temporary joining converted to permanent admission.'
        : 'Permanent joining recorded by college.',
    );

    return this.loadFullConfirmation(conf.id);
  }

  async cancelJoining(
    confirmationPublicId: string,
    dto: RecordJoiningDto,
    actor: AuthenticatedUser,
  ) {
    const conf = await this.loadConfirmationWithCollegeScope(confirmationPublicId, actor);
    if (conf.joiningStatus === JoiningStatus.NOT_JOINED) {
      throw new BadRequestException('Student has not joined yet.');
    }
    const prev = conf.joiningStatus;
    conf.joiningStatus = JoiningStatus.JOINING_CANCELLED;

    await this.joiningEventModel.create({
      admissionConfirmationId: conf.id,
      joiningType: JoiningEventType.CANCELLED,
      remarks: dto.remarks?.trim() || 'Joining cancelled by authorised authority.',
      recordedBy: actor.id,
      recordedAt: new Date(),
    } as unknown as StudentJoiningEvent);

    await this.saveDimensionTransition(
      conf,
      'JOINING',
      prev,
      JoiningStatus.JOINING_CANCELLED,
      actor.id,
      dto.remarks?.trim() || 'Joining cancelled.',
    );

    return this.loadFullConfirmation(conf.id);
  }
}
