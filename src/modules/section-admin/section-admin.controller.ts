import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SectionAdminService } from './section-admin.service';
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
import {
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
  RequestWithContext,
} from '../../common/decorators/current-user.decorator';
import { PERMISSIONS } from '../../common/constants/permissions.constant';
import { extractRequestMeta } from '../../common/utils/security.util';

@ApiTags('Section Administration & Special Routes (Level 11)')
@ApiBearerAuth()
@Controller('section')
export class SectionAdminController {
  constructor(private readonly service: SectionAdminService) {}

  @Get('dashboard')
  @RequirePermissions(PERMISSIONS.SECTION_DASHBOARD_VIEW)
  @ResponseMessage('Section administration dashboard fetched successfully')
  getDashboard(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.getDashboardAndStatistics({
      admissionTypeId,
      admissionCycleId,
    });
  }

  @Get('statistics')
  @RequirePermissions(PERMISSIONS.SECTION_STATISTICS_VIEW)
  @ResponseMessage('Live section admission statistics fetched successfully')
  getStatistics(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.getDashboardAndStatistics({
      admissionTypeId,
      admissionCycleId,
    });
  }

  @Get('students')
  @RequirePermissions(PERMISSIONS.SECTION_STUDENTS_VIEW)
  @ResponseMessage('Section students fetched successfully')
  searchStudents(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.searchStudents(
      { admissionTypeId, admissionCycleId },
      { search, status, page, limit },
    );
  }

  @Post('students/:applicationPublicId/verify')
  @RequirePermissions(PERMISSIONS.SECTION_STUDENTS_VERIFY)
  @ResponseMessage('Student profile verification recorded successfully')
  verifyProfile(
    @Param('applicationPublicId') applicationPublicId: string,
    @Body() dto: VerifyStudentProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.verifyStudentProfile(
      applicationPublicId,
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Patch('students/:applicationPublicId/profile')
  @RequirePermissions(PERMISSIONS.SECTION_STUDENTS_EDIT)
  @ResponseMessage('Student profile updated via controlled section workflow')
  editProfile(
    @Param('applicationPublicId') applicationPublicId: string,
    @Body() dto: ControlledEditStudentProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.controlledEditStudentProfile(
      applicationPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('correction-requests')
  @RequirePermissions(PERMISSIONS.SECTION_CORRECTIONS_PROCESS)
  @ResponseMessage('Correction requests fetched successfully')
  listCorrections(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listCorrectionRequests(
      { admissionTypeId, admissionCycleId },
      status,
    );
  }

  @Post('correction-requests')
  @RequirePermissions(PERMISSIONS.SECTION_CORRECTIONS_PROCESS)
  @ResponseMessage('Correction request created successfully')
  createCorrection(
    @Body() dto: CreateCorrectionRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createCorrectionRequest(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Post('correction-requests/:requestPublicId/decision')
  @RequirePermissions(PERMISSIONS.SECTION_CORRECTIONS_PROCESS)
  @ResponseMessage('Correction request decision processed successfully')
  decideCorrection(
    @Param('requestPublicId') requestPublicId: string,
    @Body() dto: DecideCorrectionRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.decideCorrectionRequest(
      requestPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('refunds')
  @RequirePermissions(PERMISSIONS.SECTION_REFUNDS_VIEW)
  @ResponseMessage('Refund queue fetched successfully')
  listRefunds(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listRefundRequests(
      { admissionTypeId, admissionCycleId },
      status,
    );
  }

  @Post('refunds')
  @RequirePermissions(PERMISSIONS.SECTION_REFUNDS_PROCESS)
  @ResponseMessage('Refund request created successfully')
  createRefund(
    @Body() dto: CreateRefundRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createRefundRequest(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Post('refunds/:refundPublicId/review')
  @RequirePermissions(PERMISSIONS.SECTION_REFUNDS_PROCESS)
  @ResponseMessage('Refund request updated successfully')
  reviewRefund(
    @Param('refundPublicId') refundPublicId: string,
    @Body() dto: ReviewRefundRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.reviewRefundRequest(
      refundPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('trial-registrations')
  @RequirePermissions(PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE)
  @ResponseMessage('Isolated trial registrations fetched successfully')
  listTrials(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.listTrialRegistrations({
      admissionTypeId,
      admissionCycleId,
    });
  }

  @Post('trial-registrations')
  @RequirePermissions(PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE)
  @ResponseMessage('Isolated trial registration created successfully')
  createTrial(
    @Body() dto: CreateTrialRegistrationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createTrialRegistration(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Delete('trial-registrations/:trialPublicId')
  @RequirePermissions(PERMISSIONS.SECTION_TRIAL_REGISTRATION_MANAGE)
  @ResponseMessage('Trial registration archived successfully')
  archiveTrial(
    @Param('trialPublicId') trialPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.archiveTrialRegistration(
      trialPublicId,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('memos')
  @RequirePermissions(PERMISSIONS.SECTION_MEMOS_ISSUE)
  @ResponseMessage('Section memos fetched successfully')
  listMemos(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('memoType') memoType?: string,
  ) {
    return this.service.listMemos({ admissionTypeId, admissionCycleId }, memoType);
  }

  @Get('student/reconsider-requests')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RESULT_VIEW)
  @ResponseMessage('Student reconsider status fetched successfully')
  listStudentReconsiderRequests(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listStudentReconsiderRequests(actor);
  }

  @Get('student/correction-hub')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Student correction fee and request status fetched successfully')
  getStudentCorrectionHub(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getStudentCorrectionHub(actor);
  }

  @Post('student/correction-fee/pay-dummy')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_CREATE_OWN)
  @ResponseMessage('Correction fee paid successfully')
  payStudentCorrectionFeeDummy(
    @Body() dto: StudentPayCorrectionFeeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.payStudentCorrectionFeeDummy(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('student/reconsider-requests')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_CREATE_OWN)
  @ResponseMessage('Reconsider request submitted successfully')
  submitStudentReconsiderRequest(
    @Body() dto: StudentSubmitReconsiderDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.submitStudentReconsiderRequest(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('student/profile-correction-requests')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_CREATE_OWN)
  @ResponseMessage('Profile edit request submitted successfully')
  submitStudentProfileCorrectionRequest(
    @Body() dto: StudentSubmitProfileCorrectionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.submitStudentProfileCorrectionRequest(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('student/refunds')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Student refund requests and eligible payments fetched successfully')
  listStudentRefunds(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listStudentRefunds(actor);
  }

  @Post('student/refunds')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_CREATE_OWN)
  @ResponseMessage('Refund request submitted successfully')
  submitStudentRefundRequest(
    @Body() dto: StudentSubmitRefundDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.submitStudentRefundRequest(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('memos')
  @RequirePermissions(PERMISSIONS.SECTION_MEMOS_ISSUE)
  @ResponseMessage('Section memo submitted for maker-checker approval')
  createMemo(
    @Body() dto: CreateSectionMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createMemo(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Post('memos/:memoPublicId/decision')
  @RequirePermissions(PERMISSIONS.SECTION_MEMOS_APPROVE)
  @ResponseMessage('Section memo decision recorded successfully')
  decideMemo(
    @Param('memoPublicId') memoPublicId: string,
    @Body() dto: DecideSectionMemoDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.decideMemo(
      memoPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('special-admission-routes')
  @RequirePermissions(PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE)
  @ResponseMessage('Special admission routes fetched successfully')
  listSpecialRoutes(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.listSpecialRoutes({ admissionTypeId, admissionCycleId });
  }

  @Post('special-admission-routes')
  @RequirePermissions(PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE)
  @ResponseMessage('Special admission route configured successfully')
  createSpecialRoute(
    @Body() dto: CreateSpecialRouteDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createSpecialRoute(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Get('special-admission-routes/:routePublicId/applications')
  @RequirePermissions(PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE)
  @ResponseMessage('Special route applications fetched successfully')
  listSpecialRouteApps(@Param('routePublicId') routePublicId: string) {
    return this.service.listSpecialRouteApplications(routePublicId);
  }

  @Post('special-admission-routes/:routePublicId/applications')
  @RequirePermissions(PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE)
  @ResponseMessage('Special route claim recorded successfully')
  createSpecialRouteApp(
    @Param('routePublicId') routePublicId: string,
    @Body() dto: CreateSpecialRouteApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createSpecialRouteApplication(
      routePublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('special-admission-routes/applications/:routeAppPublicId/evaluate')
  @RequirePermissions(PERMISSIONS.SECTION_SPECIAL_ADMISSIONS_MANAGE)
  @ResponseMessage('Special route evaluation recorded successfully')
  evaluateSpecialRouteApp(
    @Param('routeAppPublicId') routeAppPublicId: string,
    @Body() dto: EvaluateSpecialRouteApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.evaluateSpecialRouteApplication(
      routeAppPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('work-queue')
  @RequirePermissions(PERMISSIONS.SECTION_WORK_QUEUE_VIEW)
  @ResponseMessage('Section work queue fetched successfully')
  getWorkQueue(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.getWorkQueue({ admissionTypeId, admissionCycleId });
  }
}
