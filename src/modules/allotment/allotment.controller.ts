import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';
import { PreferenceManagementService } from './preference-management.service';
import { AllotmentService } from './allotment.service';
import {
  AllotmentActionRemarksDto,
  CreateAllotmentPolicyDto,
  CreateAllotmentRoundDto,
  ExecuteAllotmentRunDto,
  ReopenPreferenceDto,
  ReorderPreferencesDto,
  SaveStudentPreferencesDto,
} from './dto/allotment.dto';
import { AllotmentRoundStatus, AllotmentRunMode } from './models/allotment.enums';

@ApiTags('Level 8 — Preferences & Iterative Allotment (IGCVR)')
@ApiBearerAuth()
@Controller()
export class AllotmentController {
  constructor(
    private readonly preferenceService: PreferenceManagementService,
    private readonly allotmentService: AllotmentService,
  ) {}

  // =========================================================================
  // STUDENT PREFERENCES
  // =========================================================================

  @Get('student/preferences/available-offerings')
  @RequirePermissions(PERMISSIONS.PREFERENCE_VIEW)
  @ResponseMessage('Available offerings fetched')
  listAvailableOfferings(@Query('cyclePublicId') cyclePublicId?: string) {
    return this.preferenceService.listAvailableOfferings(cyclePublicId);
  }

  @Get('student/preferences')
  @RequirePermissions(PERMISSIONS.PREFERENCE_VIEW)
  @ResponseMessage('Student preferences fetched')
  listOwnPreferences(@CurrentUser() actor: AuthenticatedUser) {
    return this.preferenceService.listOwnPreferences(actor);
  }

  @Post('student/preferences')
  @RequirePermissions(PERMISSIONS.PREFERENCE_CREATE)
  @ResponseMessage('Student preferences saved')
  savePreferences(
    @Body() dto: SaveStudentPreferencesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.preferenceService.savePreferences(dto, actor);
  }

  @Put('student/preferences/:publicId/reorder')
  @RequirePermissions(PERMISSIONS.PREFERENCE_UPDATE)
  @ResponseMessage('Student preferences reordered')
  reorderPreferences(
    @Param('publicId') publicId: string,
    @Body() dto: ReorderPreferencesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.preferenceService.reorderPreferences(publicId, dto, actor);
  }

  @Post('student/preferences/:publicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PREFERENCE_SUBMIT)
  @ResponseMessage('Student preferences submitted')
  submitPreferences(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.preferenceService.submitOrLock(publicId, false, actor);
  }

  @Post('student/preferences/:publicId/lock')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PREFERENCE_LOCK)
  @ResponseMessage('Student preferences locked')
  lockPreferences(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.preferenceService.submitOrLock(publicId, true, actor);
  }

  @Get('admin/admission-cycles/:cyclePublicId/preferences')
  @RequirePermissions(PERMISSIONS.PREFERENCE_VIEW_ADMIN)
  @ResponseMessage('Cycle preferences fetched')
  adminListPreferences(@Param('cyclePublicId') cyclePublicId: string) {
    return this.preferenceService.adminListPreferences(cyclePublicId);
  }

  @Post('admin/preferences/:publicId/reopen')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PREFERENCE_REOPEN)
  @ResponseMessage('Student preference list reopened')
  adminReopenPreference(
    @Param('publicId') publicId: string,
    @Body() dto: ReopenPreferenceDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.preferenceService.adminReopenPreference(publicId, dto, actor);
  }

  // =========================================================================
  // ALLOTMENT POLICIES & ROUNDS
  // =========================================================================

  @Get('admission-cycles/:cyclePublicId/allotment-config')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_CONFIG_VIEW)
  @ResponseMessage('Allotment policy versions fetched')
  async listPolicies(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.listPolicies(cyclePublicId, ctx?.admissionTypeId);
  }

  @Post('admission-cycles/:cyclePublicId/allotment-config/versions')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_CONFIG_MANAGE)
  @ResponseMessage('Allotment policy version created')
  async createPolicy(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: CreateAllotmentPolicyDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.createPolicyVersion(
      cyclePublicId,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Get('admission-cycles/:cyclePublicId/allotment-rounds')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_VIEW)
  @ResponseMessage('Allotment rounds fetched')
  async listRounds(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.listRounds(cyclePublicId, ctx?.admissionTypeId);
  }

  @Get('admission-cycles/:cyclePublicId/allotment/vacancy-seat-matrix')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_VIEW)
  @ResponseMessage('Vacancy seat matrix fetched')
  async getVacancySeatMatrix(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.getVacancySeatMatrix(
      cyclePublicId,
      ctx?.admissionTypeId,
    );
  }

  @Post('admission-cycles/:cyclePublicId/allotment-rounds')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_ROUND_MANAGE)
  @ResponseMessage('Allotment round created')
  async createRound(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: CreateAllotmentRoundDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.createRound(
      cyclePublicId,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Post('allotment-rounds/:roundPublicId/open')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_ROUND_MANAGE)
  @ResponseMessage('Allotment round opened')
  openRound(@Param('roundPublicId') roundPublicId: string) {
    return this.allotmentService.setRoundStatus(roundPublicId, AllotmentRoundStatus.OPEN);
  }

  @Post('allotment-rounds/:roundPublicId/close')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_ROUND_MANAGE)
  @ResponseMessage('Allotment round closed')
  closeRound(@Param('roundPublicId') roundPublicId: string) {
    return this.allotmentService.setRoundStatus(roundPublicId, AllotmentRoundStatus.CLOSED);
  }

  // =========================================================================
  // TRIAL & OFFICIAL IGCVR RUNS, APPROVAL & PUBLICATION
  // =========================================================================

  @Post('allotment-rounds/:roundPublicId/runs/validate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_VALIDATE)
  @ResponseMessage('Allotment round pre-run validation completed')
  validateRound(@Param('roundPublicId') roundPublicId: string) {
    return this.allotmentService.validateRoundInputs(roundPublicId);
  }

  @Post('allotment-rounds/:roundPublicId/trial-runs')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_TRIAL_RUN)
  @ResponseMessage('IGCVR Trial Allotment completed (simulation only)')
  async runTrial(
    @Param('roundPublicId') roundPublicId: string,
    @Body() dto: ExecuteAllotmentRunDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.executeRun(
      roundPublicId,
      AllotmentRunMode.TRIAL,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Post('allotment-rounds/:roundPublicId/runs')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_EXECUTE)
  @ResponseMessage('IGCVR Official Allotment run completed')
  async runOfficial(
    @Param('roundPublicId') roundPublicId: string,
    @Body() dto: ExecuteAllotmentRunDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.executeRun(
      roundPublicId,
      AllotmentRunMode.OFFICIAL,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Get('allotment-runs')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_VIEW)
  @ResponseMessage('Allotment runs fetched')
  async listRuns(
    @Query('cyclePublicId') cyclePublicId: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.allotmentService.listRuns(ctx?.admissionTypeId, cyclePublicId);
  }

  @Get('allotment-runs/:runPublicId')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_VIEW)
  @ResponseMessage('Allotment run details fetched')
  getRun(@Param('runPublicId') runPublicId: string) {
    return this.allotmentService.getRun(runPublicId);
  }

  @Get('allotment-runs/:runPublicId/results')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RESULT_VIEW)
  @ResponseMessage('Allotment run results fetched')
  getRunResults(@Param('runPublicId') runPublicId: string) {
    return this.allotmentService.getRunResults(runPublicId);
  }

  @Get('allotment-runs/:runPublicId/seat-movements')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_HISTORY_VIEW)
  @ResponseMessage('Allotment seat movement ledger fetched')
  getRunMovements(@Param('runPublicId') runPublicId: string) {
    return this.allotmentService.getRunMovements(runPublicId);
  }

  @Post('allotment-runs/:runPublicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RUN_EXECUTE)
  @ResponseMessage('Allotment run submitted for approval')
  submitRun(
    @Param('runPublicId') runPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.allotmentService.submitRun(runPublicId, actor);
  }

  @Post('allotment-runs/:runPublicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_APPROVE)
  @ResponseMessage('Allotment run approved')
  approveRun(
    @Param('runPublicId') runPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.allotmentService.approveRun(runPublicId, actor);
  }

  @Post('allotment-runs/:runPublicId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_APPROVE)
  @ResponseMessage('Allotment run returned for review')
  rejectRun(
    @Param('runPublicId') runPublicId: string,
    @Body() dto: AllotmentActionRemarksDto,
  ) {
    return this.allotmentService.rejectRun(runPublicId, dto);
  }

  @Post('allotment-runs/:runPublicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ALLOTMENT_PUBLISH)
  @ResponseMessage('Official allotment run published')
  publishRun(
    @Param('runPublicId') runPublicId: string,
    @Body() dto: AllotmentActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.allotmentService.publishRun(runPublicId, dto, actor);
  }

  // =========================================================================
  // STUDENT SELF-VIEW
  // =========================================================================

  @Get('student/my-allotments')
  @RequirePermissions(PERMISSIONS.ALLOTMENT_RESULT_VIEW)
  @ResponseMessage('Student official allotments fetched')
  getStudentMyAllotments(@CurrentUser() actor: AuthenticatedUser) {
    return this.allotmentService.getStudentMyAllotments(actor);
  }
}
