import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
  RequestWithContext,
} from '../../common/decorators/current-user.decorator';
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';
import { PERMISSIONS } from '../../common/constants/permissions.constant';
import { EligibilityIndexService } from './eligibility-index.service';
import {
  CreateRuleSetDto,
  QueryEvaluationsDto,
  QueryRuleSetsDto,
  RecalculateEvaluationDto,
  RuleSetActionRemarksDto,
  RunBatchEvaluationDto,
  SimulateRuleSetDto,
  UpdateRuleSetDto,
  UpsertAttemptDeductionRuleDto,
  UpsertBoardRuleDto,
  UpsertEligibilityRuleDto,
  UpsertProgrammeIndexRuleDto,
  UpsertWeightageRuleDto,
} from './dto/eligibility-index.dto';

@ApiTags('Eligibility & Index Calculation Engine')
@ApiBearerAuth()
@Controller()
export class EligibilityIndexController {
  constructor(private readonly service: EligibilityIndexService) {}

  // =========================================================================
  // RULE SETS & SUB-RULES
  // =========================================================================

  @Get('calculation-rule-sets')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'List calculation rule sets' })
  async listRuleSets(@Query() query: QueryRuleSetsDto) {
    return this.service.listRuleSets(query);
  }

  @Post('calculation-rule-sets')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_CREATE)
  @ApiOperation({ summary: 'Create a new draft calculation rule set' })
  async createRuleSet(
    @Body() dto: CreateRuleSetDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createRuleSet(dto, actor);
  }

  @Get('calculation-rule-sets/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'Get calculation rule set with all configured sub-rules' })
  async getRuleSet(@Param('publicId') publicId: string) {
    return this.service.getRuleSet(publicId);
  }

  @Patch('calculation-rule-sets/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Update a mutable calculation rule set' })
  async updateRuleSet(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateRuleSetDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateRuleSet(publicId, dto, actor);
  }

  @Put('calculation-rule-sets/:publicId/eligibility-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Create or update a programme eligibility rule in a rule set' })
  async upsertEligibilityRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertEligibilityRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.upsertEligibilityRule(publicId, dto, actor);
  }

  @Put('calculation-rule-sets/:publicId/board-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Create or update a board base-total calculation rule' })
  async upsertBoardRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertBoardRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.upsertBoardRule(publicId, dto, actor);
  }

  @Put('calculation-rule-sets/:publicId/programme-index-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Create or update a programme-specific index formula rule' })
  async upsertProgrammeIndexRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertProgrammeIndexRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.upsertProgrammeIndexRule(publicId, dto, actor);
  }

  @Put('calculation-rule-sets/:publicId/weightage-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Create or update a weightage/bonus rule' })
  async upsertWeightageRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertWeightageRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.upsertWeightageRule(publicId, dto, actor);
  }

  @Put('calculation-rule-sets/:publicId/attempt-deduction-rule')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Configure attempt deduction rule for a rule set' })
  async upsertAttemptDeductionRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertAttemptDeductionRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.upsertAttemptDeductionRule(publicId, dto, actor);
  }

  @Post('calculation-rule-sets/:publicId/validate')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_TEST)
  @ApiOperation({ summary: 'Validate rule set coverage and readiness' })
  async validateRuleSet(@Param('publicId') publicId: string) {
    return this.service.validateRuleSet(publicId);
  }

  @Post('calculation-rule-sets/:publicId/simulate')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_TEST)
  @ApiOperation({ summary: 'Simulate eligibility and index calculation with sample inputs' })
  async simulateRuleSet(
    @Param('publicId') publicId: string,
    @Body() dto: SimulateRuleSetDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.simulateRuleSet(publicId, dto, actor);
  }

  @Post('calculation-rule-sets/:publicId/submit')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_SUBMIT_APPROVAL)
  @ApiOperation({ summary: 'Submit rule set for approval' })
  async submitRuleSet(
    @Param('publicId') publicId: string,
    @Body() dto: RuleSetActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.submitRuleSet(publicId, dto, actor);
  }

  @Post('calculation-rule-sets/:publicId/approve')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_APPROVE)
  @ApiOperation({ summary: 'Approve submitted rule set (maker-checker enforced)' })
  async approveRuleSet(
    @Param('publicId') publicId: string,
    @Body() dto: RuleSetActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.approveRuleSet(publicId, dto, actor);
  }

  @Post('calculation-rule-sets/:publicId/publish')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_PUBLISH)
  @ApiOperation({ summary: 'Publish approved rule set for official evaluations' })
  async publishRuleSet(
    @Param('publicId') publicId: string,
    @Body() dto: RuleSetActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.publishRuleSet(publicId, dto, actor);
  }

  @Get('calculation-rule-sets/:publicId/history')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'Get approval/lifecycle history for a rule set' })
  async getRuleSetHistory(@Param('publicId') publicId: string) {
    return this.service.getRuleSetHistory(publicId);
  }

  // =========================================================================
  // STUDENT PREVIEW & OFFICIAL EVALUATIONS / BATCHES
  // =========================================================================

  @Post('student/applications/:applicationPublicId/preview-course/:coursePublicId')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_PREVIEW)
  @ApiOperation({ summary: 'Preview student eligibility and index for a course (non-official)' })
  async previewForStudent(
    @Param('applicationPublicId') applicationPublicId: string,
    @Param('coursePublicId') coursePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.previewForStudent(applicationPublicId, coursePublicId, actor);
  }

  @Get('course-evaluations')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_READ)
  @ApiOperation({ summary: 'List persisted course evaluations with filters and pagination' })
  async listEvaluations(
    @Query() query: QueryEvaluationsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.listEvaluations(query, ctx?.admissionTypeId);
  }

  @Get('course-evaluations/:publicId')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_READ)
  @ApiOperation({ summary: 'Get detailed evaluation breakdown by publicId' })
  async getEvaluation(@Param('publicId') publicId: string) {
    return this.service.getEvaluation(publicId);
  }

  @Post('course-evaluations/:publicId/recalculate')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_RECALCULATE)
  @ApiOperation({ summary: 'Recalculate an evaluation, superseding prior record with audit trail' })
  async recalculateEvaluation(
    @Param('publicId') publicId: string,
    @Body() dto: RecalculateEvaluationDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.recalculateEvaluation(publicId, dto, actor);
  }

  @Post('calculation-batches')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_RUN_BATCH)
  @ApiOperation({ summary: 'Run bulk official eligibility & index evaluation for a course and academic year' })
  async runBatchEvaluation(
    @Body() dto: RunBatchEvaluationDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.runBatchEvaluation(dto, actor);
  }

  @Get('calculation-batches')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_READ)
  @ApiOperation({ summary: 'List calculation batch runs' })
  async listBatches(@Query('academicYearId') academicYearId?: string) {
    return this.service.listBatches(academicYearId ? Number(academicYearId) : undefined);
  }

  @Get('calculation-batches/:publicId')
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_READ)
  @ApiOperation({ summary: 'Get calculation batch details' })
  async getBatch(@Param('publicId') publicId: string) {
    return this.service.getBatch(publicId);
  }
}
