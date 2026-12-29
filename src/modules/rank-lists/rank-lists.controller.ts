import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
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
import { RankListPolicyService } from './rank-list-policy.service';
import { RankListsService } from './rank-lists.service';
import {
  AddPolicyCategoryListDto,
  AddTieBreakRuleDto,
  CreateRankListPolicySetDto,
  CreateRankListPolicyVersionDto,
  DecideRankCorrectionDto,
  GenerateRankListBatchDto,
  RankListActionRemarksDto,
  RequestRankCorrectionDto,
  UpdateRankListPolicyVersionDto,
} from './dto/rank-lists.dto';
import { RankListGenerationMode } from './models/rank-lists.enums';

@ApiTags('Level 7 — Rank Lists & Publication')
@ApiBearerAuth()
@Controller()
export class RankListsController {
  constructor(
    private readonly policyService: RankListPolicyService,
    private readonly rankListsService: RankListsService,
  ) {}

  // =========================================================================
  // RANKING POLICIES
  // =========================================================================

  @Get('rank-list-policies')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_VIEW)
  @ResponseMessage('Rank list policy sets fetched')
  async listPolicySets(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.policyService.listPolicySets(ctx?.admissionTypeId);
  }

  @Post('rank-list-policies')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_CREATE)
  @ResponseMessage('Rank list policy set created')
  async createPolicySet(
    @Body() dto: CreateRankListPolicySetDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.policyService.createPolicySet(dto, actor, ctx?.admissionTypeId);
  }

  @Get('rank-list-policies/:publicId')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_VIEW)
  @ResponseMessage('Rank list policy set fetched')
  getPolicySet(@Param('publicId') publicId: string) {
    return this.policyService.getPolicySet(publicId);
  }

  @Post('rank-list-policies/:publicId/versions')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_CREATE)
  @ResponseMessage('Rank list policy version created')
  createPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: CreateRankListPolicyVersionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.createPolicyVersion(publicId, dto, actor);
  }

  @Get('rank-list-policy-versions/:publicId')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_VIEW)
  @ResponseMessage('Rank list policy version fetched')
  getPolicyVersion(@Param('publicId') publicId: string) {
    return this.policyService.getPolicyVersion(publicId);
  }

  @Patch('rank-list-policy-versions/:publicId')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_UPDATE)
  @ResponseMessage('Rank list policy version updated')
  updatePolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateRankListPolicyVersionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.updatePolicyVersion(publicId, dto, actor);
  }

  @Post('rank-list-policy-versions/:publicId/categories')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_UPDATE)
  @ResponseMessage('Category rank list added to policy')
  addCategoryList(
    @Param('publicId') publicId: string,
    @Body() dto: AddPolicyCategoryListDto,
  ) {
    return this.policyService.addCategoryList(publicId, dto);
  }

  @Post('rank-list-policy-versions/:publicId/tie-break-rules')
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_UPDATE)
  @ResponseMessage('Tie-break rule added to policy')
  addTieBreakRule(
    @Param('publicId') publicId: string,
    @Body() dto: AddTieBreakRuleDto,
  ) {
    return this.policyService.addTieBreakRule(publicId, dto);
  }

  @Post('rank-list-policy-versions/:publicId/validate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_VIEW)
  @ResponseMessage('Rank list policy validated')
  validatePolicyVersion(@Param('publicId') publicId: string) {
    return this.policyService.validatePolicyVersion(publicId);
  }

  @Post('rank-list-policy-versions/:publicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_SUBMIT)
  @ResponseMessage('Rank list policy submitted')
  submitPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.submitPolicyVersion(publicId, dto, actor);
  }

  @Post('rank-list-policy-versions/:publicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_APPROVE)
  @ResponseMessage('Rank list policy approved')
  approvePolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.approvePolicyVersion(publicId, dto, actor);
  }

  @Post('rank-list-policy-versions/:publicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_POLICY_PUBLISH)
  @ResponseMessage('Rank list policy published')
  publishPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.publishPolicyVersion(publicId, dto, actor);
  }

  // =========================================================================
  // GENERATION, BATCHES, APPROVAL & PUBLICATION
  // =========================================================================

  @Post('admission-cycles/:cyclePublicId/rank-lists/preview')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_GENERATE_PREVIEW)
  @ResponseMessage('Preview rank list batch generated')
  async generatePreview(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: GenerateRankListBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.rankListsService.generateBatch(
      cyclePublicId,
      { ...dto, generationMode: RankListGenerationMode.PREVIEW },
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Post('admission-cycles/:cyclePublicId/rank-lists/batches')
  @RequirePermissions(PERMISSIONS.RANK_LIST_GENERATE_OFFICIAL)
  @ResponseMessage('Official rank list batch generated')
  async generateOfficial(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: GenerateRankListBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.rankListsService.generateBatch(
      cyclePublicId,
      { ...dto, generationMode: dto.generationMode ?? RankListGenerationMode.OFFICIAL },
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Get('admission-cycles/:cyclePublicId/rank-lists/batches')
  @RequirePermissions(PERMISSIONS.RANK_LIST_VIEW)
  @ResponseMessage('Rank list batches fetched')
  async listBatches(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.rankListsService.listBatches(cyclePublicId, ctx?.admissionTypeId);
  }

  @Get('rank-list-batches/:batchPublicId')
  @RequirePermissions(PERMISSIONS.RANK_LIST_VIEW)
  @ResponseMessage('Rank list batch details fetched')
  getBatch(@Param('batchPublicId') batchPublicId: string) {
    return this.rankListsService.getBatch(batchPublicId);
  }

  @Post('rank-list-batches/:batchPublicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_SUBMIT)
  @ResponseMessage('Rank list batch submitted for approval')
  submitBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.submitBatch(batchPublicId, dto, actor);
  }

  @Post('rank-list-batches/:batchPublicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_APPROVE)
  @ResponseMessage('Rank list batch approved')
  approveBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.approveBatch(batchPublicId, dto, actor);
  }

  @Post('rank-list-batches/:batchPublicId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_REJECT)
  @ResponseMessage('Rank list batch returned for correction')
  rejectBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.rejectBatch(batchPublicId, dto, actor);
  }

  @Post('rank-list-batches/:batchPublicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_PUBLISH)
  @ResponseMessage('Rank list batch published')
  publishBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: RankListActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.publishBatch(batchPublicId, dto, actor);
  }

  // =========================================================================
  // RANK LISTS, ENTRIES, EXPORTS & CORRECTIONS
  // =========================================================================

  @Get('rank-lists')
  @RequirePermissions(PERMISSIONS.RANK_LIST_VIEW)
  @ResponseMessage('Rank lists fetched')
  async listRankLists(
    @Query('cyclePublicId') cyclePublicId: string | undefined,
    @Query('collegePublicId') collegePublicId: string | undefined,
    @Query('coursePublicId') coursePublicId: string | undefined,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.rankListsService.listRankLists(
      ctx?.admissionTypeId,
      cyclePublicId,
      collegePublicId,
      coursePublicId,
    );
  }

  @Get('rank-lists/:rankListPublicId')
  @RequirePermissions(PERMISSIONS.RANK_LIST_VIEW)
  @ResponseMessage('Rank list with entries fetched')
  getRankList(@Param('rankListPublicId') rankListPublicId: string) {
    return this.rankListsService.getRankListWithEntries(rankListPublicId);
  }

  @Get('rank-lists/:rankListPublicId/export')
  @RequirePermissions(PERMISSIONS.RANK_LIST_EXPORT)
  async exportCsv(
    @Param('rankListPublicId') rankListPublicId: string,
    @Res() res: Response,
  ) {
    const { fileName, csv } = await this.rankListsService.exportRankListCsv(rankListPublicId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(csv);
  }

  @Post('rank-list-entries/:entryPublicId/correction-requests')
  @RequirePermissions(PERMISSIONS.RANK_LIST_CORRECTION_REQUEST)
  @ResponseMessage('Rank correction request submitted')
  requestCorrection(
    @Param('entryPublicId') entryPublicId: string,
    @Body() dto: RequestRankCorrectionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.requestCorrection(entryPublicId, dto, actor);
  }

  @Post('rank-list-correction-requests/:requestPublicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_CORRECTION_APPROVE)
  @ResponseMessage('Rank correction request approved')
  approveCorrection(
    @Param('requestPublicId') requestPublicId: string,
    @Body() dto: DecideRankCorrectionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.decideCorrection(requestPublicId, true, dto, actor);
  }

  @Post('rank-list-correction-requests/:requestPublicId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANK_LIST_CORRECTION_APPROVE)
  @ResponseMessage('Rank correction request rejected')
  rejectCorrection(
    @Param('requestPublicId') requestPublicId: string,
    @Body() dto: DecideRankCorrectionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.rankListsService.decideCorrection(requestPublicId, false, dto, actor);
  }

  // =========================================================================
  // STUDENT PRIVACY-SAFE SELF VIEW
  // =========================================================================

  @Get('student/my-rank-lists')
  @RequirePermissions(PERMISSIONS.RANK_LIST_STUDENT_VIEW)
  @ResponseMessage('Published student rank positions fetched')
  getStudentMyRankLists(@CurrentUser() actor: AuthenticatedUser) {
    return this.rankListsService.getStudentMyRankLists(actor);
  }

  // =========================================================================
  // LEVEL 8 READ-ONLY INTEGRATION CONTRACT
  // =========================================================================

  @Get('admission-cycles/:cyclePublicId/level8-rank-lists')
  @RequirePermissions(PERMISSIONS.RANK_LIST_VIEW)
  @ApiOperation({
    summary:
      'Level 8 Integration Contract: returns only PUBLISHED current rank lists and entries for a cycle.',
  })
  @ResponseMessage('Level 8 published rank lists fetched')
  async getLevel8PublishedRankLists(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.rankListsService.getLevel8PublishedRankLists(
      cyclePublicId,
      ctx?.admissionTypeId,
    );
  }
}
