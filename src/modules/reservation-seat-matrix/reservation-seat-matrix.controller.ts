import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
import { ReservationPolicyService } from './reservation-policy.service';
import { SeatMatrixService } from './seat-matrix.service';
import {
  AcknowledgeSeatMatrixDto,
  AddPolicyApplicabilityDto,
  AutoGenerateSeatMatrixDto,
  CreateAdditionalSeatRuleDto,
  CreateConversionRuleDto,
  CreatePolicyPoolDto,
  CreatePolicySetDto,
  CreatePolicyVersionDto,
  CreatePoolAllocationDto,
  CreateReservationCategoryDto,
  DecideAdjustmentDto,
  GenerateSeatMatrixBatchDto,
  PolicyActionRemarksDto,
  RequestSeatMatrixAdjustmentDto,
  ResolveManualSeatsDto,
  SaveOfferingSeatMatrixDto,
  SimulatePolicyVersionDto,
  UpdatePolicyVersionDto,
} from './dto/reservation-seat-matrix.dto';
import { SeatMatrixGenerationMode } from './models/reservation-seat-matrix.enums';

@ApiTags('Level 6 — Reservation Policies & Seat Matrix')
@ApiBearerAuth()
@Controller()
export class ReservationSeatMatrixController {
  constructor(
    private readonly policyService: ReservationPolicyService,
    private readonly matrixService: SeatMatrixService,
  ) {}

  // =========================================================================
  // CATEGORIES & SUBCATEGORIES
  // =========================================================================

  @Get('reservation/categories')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Reservation categories fetched successfully')
  listCategories() {
    return this.policyService.listCategories();
  }

  @Post('reservation/categories')
  @RequirePermissions(PERMISSIONS.RESERVATION_CATEGORY_MANAGE)
  @ResponseMessage('Reservation category created successfully')
  createCategory(
    @Body() dto: CreateReservationCategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.createCategory(dto, actor);
  }

  // =========================================================================
  // POLICY SETS & IMMUTABLE VERSIONS (STREAM-SCOPED)
  // =========================================================================

  @Get('reservation/policy-sets')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Reservation policy sets fetched successfully')
  async listPolicySets(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.policyService.listPolicySets(ctx?.admissionTypeId);
  }

  @Post('reservation/policy-sets')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_CREATE)
  @ResponseMessage('Reservation policy set created successfully')
  async createPolicySet(
    @Body() dto: CreatePolicySetDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.policyService.createPolicySet(dto, actor, ctx?.admissionTypeId);
  }

  @Get('reservation/policy-sets/:publicId')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Reservation policy set fetched successfully')
  getPolicySet(@Param('publicId') publicId: string) {
    return this.policyService.getPolicySet(publicId);
  }

  @Post('reservation/policy-sets/:publicId/versions')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_CREATE)
  @ResponseMessage('Reservation policy version created successfully')
  createPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: CreatePolicyVersionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.createPolicyVersion(publicId, dto, actor);
  }

  @Get('reservation/policy-versions/:publicId')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Reservation policy version fetched successfully')
  getPolicyVersion(@Param('publicId') publicId: string) {
    return this.policyService.getPolicyVersion(publicId);
  }

  @Patch('reservation/policy-versions/:publicId')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_UPDATE)
  @ResponseMessage('Reservation policy version updated successfully')
  updatePolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: UpdatePolicyVersionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.updatePolicyVersion(publicId, dto, actor);
  }

  @Post('reservation/policy-versions/:publicId/applicability')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_UPDATE)
  @ResponseMessage('Policy applicability rule added')
  addApplicability(
    @Param('publicId') publicId: string,
    @Body() dto: AddPolicyApplicabilityDto,
  ) {
    return this.policyService.addApplicability(publicId, dto);
  }

  @Post('reservation/policy-versions/:publicId/pools')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_UPDATE)
  @ResponseMessage('Policy seat pool added')
  addPool(
    @Param('publicId') publicId: string,
    @Body() dto: CreatePolicyPoolDto,
  ) {
    return this.policyService.addPool(publicId, dto);
  }

  @Post('reservation/pools/:poolPublicId/allocations')
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_UPDATE)
  @ResponseMessage('Pool category allocation added')
  addPoolAllocation(
    @Param('poolPublicId') poolPublicId: string,
    @Body() dto: CreatePoolAllocationDto,
  ) {
    return this.policyService.addPoolAllocation(poolPublicId, dto);
  }

  @Post('reservation/policy-versions/:publicId/conversion-rules')
  @RequirePermissions(PERMISSIONS.RESERVATION_CONVERSION_MANAGE)
  @ResponseMessage('Vacancy conversion rule added')
  addConversionRule(
    @Param('publicId') publicId: string,
    @Body() dto: CreateConversionRuleDto,
  ) {
    return this.policyService.addConversionRule(publicId, dto);
  }

  @Post('reservation/policy-versions/:publicId/additional-seat-rules')
  @RequirePermissions(PERMISSIONS.RESERVATION_ADDITIONAL_SEATS_MANAGE)
  @ResponseMessage('Additional seat rule added')
  addAdditionalSeatRule(
    @Param('publicId') publicId: string,
    @Body() dto: CreateAdditionalSeatRuleDto,
  ) {
    return this.policyService.addAdditionalSeatRule(publicId, dto);
  }

  @Post('reservation/policy-versions/:publicId/validate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Policy version validated')
  validatePolicyVersion(@Param('publicId') publicId: string) {
    return this.policyService.validatePolicyVersion(publicId);
  }

  @Post('reservation/policy-versions/:publicId/simulate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_VIEW)
  @ResponseMessage('Policy version simulated successfully')
  simulatePolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: SimulatePolicyVersionDto,
  ) {
    return this.policyService.simulatePolicyVersion(publicId, dto);
  }

  @Post('reservation/policy-versions/:publicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_SUBMIT)
  @ResponseMessage('Policy version submitted for approval')
  submitPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.submitPolicyVersion(publicId, dto, actor);
  }

  @Post('reservation/policy-versions/:publicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_APPROVE)
  @ResponseMessage('Policy version approved')
  approvePolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.approvePolicyVersion(publicId, dto, actor);
  }

  @Post('reservation/policy-versions/:publicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RESERVATION_POLICY_PUBLISH)
  @ResponseMessage('Policy version published')
  publishPolicyVersion(
    @Param('publicId') publicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.policyService.publishPolicyVersion(publicId, dto, actor);
  }

  // =========================================================================
  // SEAT MATRIX GENERATION, BATCHES, APPROVALS & ADJUSTMENTS
  // =========================================================================

  @Post('admission-cycles/:cyclePublicId/seat-matrix/preview')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_GENERATE)
  @ResponseMessage('Seat matrix preview batch generated')
  async generatePreviewBatch(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: GenerateSeatMatrixBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.generateBatch(
      cyclePublicId,
      { ...dto, generationMode: SeatMatrixGenerationMode.PREVIEW },
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Post('admission-cycles/:cyclePublicId/seat-matrix/batches')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_GENERATE)
  @ResponseMessage('Seat matrix batch generated')
  async generateOfficialBatch(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: GenerateSeatMatrixBatchDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.generateBatch(
      cyclePublicId,
      { ...dto, generationMode: dto.generationMode ?? SeatMatrixGenerationMode.OFFICIAL },
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Get('admission-cycles/:cyclePublicId/seat-matrix/batches')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ResponseMessage('Seat matrix batches fetched')
  async listBatches(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.listBatches(cyclePublicId, ctx?.admissionTypeId);
  }

  @Get('admission-cycles/:cyclePublicId/seat-matrices')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ResponseMessage('Seat matrices fetched for cycle')
  async listMatricesForCycle(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.listMatricesForCycle(cyclePublicId, ctx?.admissionTypeId);
  }

  @Get('admission-cycles/:cyclePublicId/seat-matrix/groups')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ResponseMessage('Grouped seat matrix overview fetched for cycle')
  async getGroupedOfferingsForCycle(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.getGroupedOfferingsForCycle(
      cyclePublicId,
      ctx?.admissionTypeId,
    );
  }

  @Post('admission-cycles/:cyclePublicId/seat-matrix/offering-save')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_GENERATE)
  @ResponseMessage('College-course seat matrix saved successfully')
  async saveOfferingSeatMatrix(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: SaveOfferingSeatMatrixDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.saveOfferingSeatMatrix(
      cyclePublicId,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Post('admission-cycles/:cyclePublicId/seat-matrix/auto-generate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_GENERATE)
  @ResponseMessage('Seat matrices auto-generated successfully')
  async autoGenerateSeatMatrices(
    @Param('cyclePublicId') cyclePublicId: string,
    @Body() dto: AutoGenerateSeatMatrixDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.autoGenerateSeatMatrices(
      cyclePublicId,
      dto,
      actor,
      ctx?.admissionTypeId,
    );
  }

  @Get('seat-matrix/batches/:batchPublicId')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ResponseMessage('Seat matrix batch fetched')
  getBatch(@Param('batchPublicId') batchPublicId: string) {
    return this.matrixService.getBatch(batchPublicId);
  }

  @Post('seat-matrix/batches/:batchPublicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_SUBMIT)
  @ResponseMessage('Seat matrix batch submitted for approval')
  submitBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.submitBatch(batchPublicId, dto, actor);
  }

  @Post('seat-matrix/batches/:batchPublicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_APPROVE)
  @ResponseMessage('Seat matrix batch approved')
  approveBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.approveBatch(batchPublicId, dto, actor);
  }

  @Post('seat-matrix/batches/:batchPublicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_PUBLISH)
  @ResponseMessage('Seat matrix batch published')
  publishBatch(
    @Param('batchPublicId') batchPublicId: string,
    @Body() dto: PolicyActionRemarksDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.publishBatch(batchPublicId, dto, actor);
  }

  @Get('seat-matrix/:matrixPublicId')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ResponseMessage('Seat matrix detail fetched')
  getMatrixDetail(@Param('matrixPublicId') matrixPublicId: string) {
    return this.matrixService.getMatrixDetail(matrixPublicId);
  }

  @Post('seat-matrix/:matrixPublicId/resolve-manual-seats')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_GENERATE)
  @ResponseMessage('Manual seat counts confirmed and reconciled')
  resolveManualSeats(
    @Param('matrixPublicId') matrixPublicId: string,
    @Body() dto: ResolveManualSeatsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.resolveManualSeats(matrixPublicId, dto, actor);
  }

  @Post('seat-matrix/:matrixPublicId/adjustments')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_ADJUST_REQUEST)
  @ResponseMessage('Manual seat matrix adjustment requested')
  requestAdjustment(
    @Param('matrixPublicId') matrixPublicId: string,
    @Body() dto: RequestSeatMatrixAdjustmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.requestAdjustment(matrixPublicId, dto, actor);
  }

  @Post('seat-matrix/:matrixPublicId/adjustments/:adjustmentPublicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_ADJUST_APPROVE)
  @ResponseMessage('Manual seat matrix adjustment decided')
  decideAdjustment(
    @Param('matrixPublicId') matrixPublicId: string,
    @Param('adjustmentPublicId') adjustmentPublicId: string,
    @Body() dto: DecideAdjustmentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.decideAdjustment(
      matrixPublicId,
      adjustmentPublicId,
      dto,
      actor,
    );
  }

  // =========================================================================
  // COLLEGE / DEPARTMENT PORTAL (PUBLISHED MATRICES ONLY)
  // =========================================================================

  @Get('college/seat-matrices')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_COLLEGE_VIEW)
  @ResponseMessage('Published college seat matrices fetched')
  listPublishedForCollege(@CurrentUser() actor: AuthenticatedUser) {
    return this.matrixService.listPublishedForCollege(actor);
  }

  @Post('college/seat-matrices/:matrixPublicId/acknowledge')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_COLLEGE_ACKNOWLEDGE)
  @ResponseMessage('Seat matrix acknowledgement / query recorded')
  acknowledgeMatrix(
    @Param('matrixPublicId') matrixPublicId: string,
    @Body() dto: AcknowledgeSeatMatrixDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.matrixService.acknowledgePublishedMatrix(matrixPublicId, dto, actor);
  }

  // =========================================================================
  // LEVEL 7 READ-ONLY INTEGRATION CONTRACT
  // =========================================================================

  @Get('admission-cycles/:cyclePublicId/level7-seat-matrices')
  @RequirePermissions(PERMISSIONS.SEAT_MATRIX_VIEW)
  @ApiOperation({
    summary:
      'Level 7 Integration Contract: returns only PUBLISHED seat matrices and conversion chains for a cycle.',
  })
  @ResponseMessage('Level 7 published seat matrices fetched')
  async getLevel7PublishedMatrices(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.matrixService.getLevel7PublishedMatrices(
      cyclePublicId,
      ctx?.admissionTypeId,
    );
  }
}
