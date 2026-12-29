import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  Public,
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
  RequestWithContext,
} from '../../common/decorators/current-user.decorator';
import { PERMISSIONS } from '../../common/constants/permissions.constant';
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';
import { AdmissionConfirmationService } from './admission-confirmation.service';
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

@ApiTags('Level 9 — Admission Confirmation, SBI e-Pay, College Verification & Joining')
@ApiBearerAuth()
@Controller()
export class AdmissionConfirmationController {
  constructor(private readonly service: AdmissionConfirmationService) {}

  // =========================================================================
  // ADMIN FEE SCHEDULES & PAYMENT MONITORING
  // =========================================================================

  @Get('admin/admission-fee-schedules')
  @RequirePermissions(PERMISSIONS.ADMISSION_FEE_VIEW)
  @ResponseMessage('Admission fee schedules fetched')
  async listFeeSchedules(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.listFeeSchedules(ctx?.admissionTypeId);
  }

  @Post('admin/admission-fee-schedules')
  @RequirePermissions(PERMISSIONS.ADMISSION_FEE_MANAGE)
  @ResponseMessage('Admission fee schedule created')
  async createFeeSchedule(
    @Body() dto: CreateFeeScheduleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.createFeeSchedule(dto, actor, ctx?.admissionTypeId);
  }

  @Post('admin/admission-fee-schedules/:publicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ADMISSION_FEE_MANAGE)
  @ResponseMessage('Admission fee schedule published')
  publishFeeSchedule(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.publishFeeSchedule(publicId, actor);
  }

  @Get('admin/payments/summary')
  @RequirePermissions(PERMISSIONS.PAYMENT_VIEW_UNIVERSITY_SCOPE)
  @ResponseMessage('University admission payment summary fetched')
  async adminPaymentSummary(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.adminPaymentSummary(ctx?.admissionTypeId);
  }

  // =========================================================================
  // STUDENT ACCEPTANCE, FEE ASSESSMENT & SBI e-PAY
  // =========================================================================

  @Get('student/my-allotment/confirmation')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIRMATION_VIEW)
  @ResponseMessage('Student admission confirmation fetched')
  getStudentConfirmation(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getStudentConfirmation(actor);
  }

  @Post('student/my-allotment/accept')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIRMATION_ACCEPT_STUDENT)
  @ResponseMessage('Allotment accepted successfully')
  acceptAllotment(
    @Body() dto: StudentAllotmentDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.acceptAllotment(dto, actor);
  }

  @Post('student/my-allotment/decline')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIRMATION_DECLINE_STUDENT)
  @ResponseMessage('Allotment declined')
  declineAllotment(
    @Body() dto: StudentAllotmentDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.declineAllotment(dto, actor);
  }

  @Post('student/my-admission-fee/assess')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ADMISSION_FEE_VIEW)
  @ResponseMessage('University admission fee assessed')
  assessStudentFee(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.assessStudentFee(actor);
  }

  @Post('student/my-admission-fee/payments')
  @RequirePermissions(PERMISSIONS.PAYMENT_INITIATE)
  @ResponseMessage('SBI e-Pay payment order initiated')
  initiateSbiPayment(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.initiateSbiPayment(actor);
  }

  @Post('student/my-admission-fee/payments/dummy')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PAYMENT_INITIATE)
  @ResponseMessage('University admission fee payment completed successfully')
  completeDummyUniversityPayment(
    @Body() dto: DummyUniversityPaymentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.completeDummyUniversityPayment(dto, actor);
  }

  /**
   * Server-to-server SBI e-Pay callback endpoint (authenticated via HMAC signature verification,
   * merchant/order/amount matching, and replay idempotency — never trusting client status).
   */
  @Public()
  @Post('payments/sbi-epay/callback')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('SBI e-Pay callback processed')
  handleSbiCallback(@Body() dto: SbiCallbackDto) {
    return this.service.handleSbiCallback(dto);
  }

  @Post('student/my-defect-memos/:memoPublicId/respond')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.DEFECT_MEMO_RESPOND_STUDENT)
  @ResponseMessage('Defect memo response submitted for college re-verification')
  studentRespondDefectMemo(
    @Param('memoPublicId') memoPublicId: string,
    @Body() dto: RespondDefectMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.studentRespondDefectMemo(memoPublicId, dto, actor);
  }

  // =========================================================================
  // COLLEGE REPORTING, ORIGINAL DOCUMENT VERIFICATION, DEFECT MEMOS & JOINING
  // =========================================================================

  @Get('college/admission-students')
  @RequirePermissions(PERMISSIONS.COLLEGE_REPORTING_VIEW)
  @ResponseMessage('Allotted students fetched for college/admin scope')
  async listCollegeAdmissionStudents(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.listCollegeAdmissionStudents(actor, ctx?.admissionTypeId);
  }

  @Get('college/admission-students/:confirmationPublicId')
  @RequirePermissions(PERMISSIONS.COLLEGE_REPORTING_VIEW)
  @ResponseMessage('Allotted student admission confirmation details fetched')
  getCollegeAdmissionStudentDetails(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getCollegeAdmissionStudentDetails(confirmationPublicId, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/reporting')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COLLEGE_REPORTING_RECORD)
  @ResponseMessage('Physical college reporting recorded')
  recordReporting(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordReportingDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordCollegeReporting(confirmationPublicId, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/document-verifications')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.DOCUMENT_VERIFICATION_VERIFY)
  @ResponseMessage('Original document verification recorded')
  recordDocumentVerification(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordDocumentVerificationDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordDocumentVerification(confirmationPublicId, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/defect-memos')
  @RequirePermissions(PERMISSIONS.DEFECT_MEMO_CREATE)
  @ResponseMessage('Defect memo issued')
  issueDefectMemo(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: IssueDefectMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.issueDefectMemo(confirmationPublicId, dto, actor);
  }

  @Post('college/defect-memos/:memoPublicId/resolve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.DEFECT_MEMO_RESOLVE)
  @ResponseMessage('Defect memo resolved')
  resolveDefectMemo(
    @Param('memoPublicId') memoPublicId: string,
    @Body() dto: ResolveDefectMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.resolveDefectMemo(memoPublicId, true, dto, actor);
  }

  @Post('college/defect-memos/:memoPublicId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.DEFECT_MEMO_RESOLVE)
  @ResponseMessage('Defect memo rejected')
  rejectDefectMemo(
    @Param('memoPublicId') memoPublicId: string,
    @Body() dto: ResolveDefectMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.resolveDefectMemo(memoPublicId, false, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/temporary-join')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.JOINING_TEMPORARY)
  @ResponseMessage('Temporary joining recorded')
  recordTemporaryJoining(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordJoiningDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordTemporaryJoining(confirmationPublicId, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/permanent-join')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.JOINING_PERMANENT)
  @ResponseMessage('Permanent joining recorded')
  recordPermanentJoining(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordJoiningDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordPermanentJoining(confirmationPublicId, false, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/convert-to-permanent')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.JOINING_CONVERT_TO_PERMANENT)
  @ResponseMessage('Temporary joining converted to permanent admission')
  convertToPermanent(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordJoiningDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recordPermanentJoining(confirmationPublicId, true, dto, actor);
  }

  @Post('college/admission-students/:confirmationPublicId/cancel-joining')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.JOINING_CANCEL)
  @ResponseMessage('Joining cancelled with audit trail')
  cancelJoining(
    @Param('confirmationPublicId') confirmationPublicId: string,
    @Body() dto: RecordJoiningDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.cancelJoining(confirmationPublicId, dto, actor);
  }
}
