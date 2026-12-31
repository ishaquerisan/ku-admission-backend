import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PostAllotmentService } from './post-allotment.service';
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

@ApiTags('Post-Allotment, Final Register & Exam-Ready Dataset (Level 12)')
@ApiBearerAuth()
@Controller('post-allotment')
export class PostAllotmentController {
  constructor(private readonly service: PostAllotmentService) {}

  @Get('closeout/preview')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('Central allotment close-out preview fetched successfully')
  previewCloseout(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.previewCentralCloseout({ admissionTypeId, admissionCycleId });
  }

  @Post('closeout/confirm')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_CLOSEOUT)
  @ResponseMessage('Central allotment close-out snapshot confirmed successfully')
  confirmCloseout(
    @Body() dto: ConfirmCloseoutDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.confirmCentralCloseout(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Get('active-special-routes')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('Active university special quota routes fetched successfully')
  listActiveSpecialRoutes(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.listActiveSpecialRoutes({ admissionTypeId, admissionCycleId });
  }

  @Get('quota-candidates')
  @RequirePermissions(PERMISSIONS.COLLEGE_QUOTA_PROPOSE)
  @ResponseMessage('Eligible quota candidates fetched successfully')
  searchQuotaCandidates(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('courseOfferingPublicId') courseOfferingPublicId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.searchQuotaCandidates(
      { admissionTypeId, admissionCycleId },
      { courseOfferingPublicId, search },
    );
  }

  @Get('quota-candidates/:applicationPublicId/dossier')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('Quota candidate verification dossier fetched successfully')
  getQuotaCandidateDossier(
    @Param('applicationPublicId') applicationPublicId: string,
  ) {
    return this.service.getQuotaCandidateDossier(applicationPublicId);
  }

  @Get('quota-proposals')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('College quota admission proposals fetched successfully')
  listQuotaProposals(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.listQuotaProposals(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Post('quota-proposals')
  @RequirePermissions(PERMISSIONS.COLLEGE_QUOTA_PROPOSE)
  @ResponseMessage('College quota admission proposal submitted successfully')
  createQuotaProposal(
    @Body() dto: CreateQuotaProposalDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createQuotaProposal(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Post('quota-proposals/:proposalPublicId/decision')
  @RequirePermissions(PERMISSIONS.SECTION_QUOTA_DECIDE)
  @ResponseMessage('Quota admission proposal decision recorded successfully')
  decideQuotaProposal(
    @Param('proposalPublicId') proposalPublicId: string,
    @Body() dto: DecideQuotaProposalDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.decideQuotaProposal(
      proposalPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('college-register/preview')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('College final admission register preview fetched successfully')
  getCollegeRegisterPreview(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getCollegeRegisterPreview(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Post('college-register/submit')
  @RequirePermissions(PERMISSIONS.COLLEGE_FINAL_REGISTER_SUBMIT)
  @ResponseMessage('Final college admission register submitted for section review')
  submitCollegeRegister(
    @Body() dto: SubmitFinalCollegeRegisterDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.submitFinalCollegeRegister(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Get('college-registers')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('Final college admission submissions fetched successfully')
  listCollegeRegisters(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.listFinalCollegeSubmissions(actor, {
      admissionTypeId,
      admissionCycleId,
    });
  }

  @Post('college-registers/:submissionPublicId/decision')
  @RequirePermissions(PERMISSIONS.SECTION_FINAL_REGISTER_REVIEW)
  @ResponseMessage('Final college register review decision recorded')
  reviewCollegeRegister(
    @Param('submissionPublicId') submissionPublicId: string,
    @Body() dto: ReviewFinalCollegeRegisterDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.reviewFinalCollegeSubmission(
      submissionPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('final-dataset/preview')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_RECONCILE)
  @ResponseMessage('Final joined-student reconciliation preview generated')
  previewFinalDataset(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.reconcileFinalJoinedStudents({
      admissionTypeId,
      admissionCycleId,
    });
  }

  @Post('final-dataset/generate')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_RECONCILE)
  @ResponseMessage('Versioned final joined-student dataset snapshot generated')
  generateFinalDataset(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.generateFinalDatasetSnapshot(
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Get('final-dataset')
  @RequirePermissions(PERMISSIONS.POST_ALLOTMENT_VIEW)
  @ResponseMessage('Final admission datasets fetched successfully')
  listFinalDatasets(
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.listFinalDatasets({ admissionTypeId, admissionCycleId });
  }

  @Post('final-dataset/:datasetPublicId/approve')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_APPROVE_LOCK)
  @ResponseMessage('Final admission dataset approved successfully')
  approveDataset(
    @Param('datasetPublicId') datasetPublicId: string,
    @Body() dto: ApproveOrLockDatasetDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.approveFinalDataset(
      datasetPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('final-dataset/:datasetPublicId/lock')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_APPROVE_LOCK)
  @ResponseMessage('Final admission dataset permanently locked for exam hand-off')
  lockDataset(
    @Param('datasetPublicId') datasetPublicId: string,
    @Body() dto: ApproveOrLockDatasetDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.lockFinalDataset(
      datasetPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('final-dataset/:datasetPublicId/amendments')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_AMEND)
  @ResponseMessage('Controlled post-lock amendment requested')
  requestAmendment(
    @Param('datasetPublicId') datasetPublicId: string,
    @Body() dto: CreatePostLockAmendmentDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createPostLockAmendment(
      datasetPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('amendments/:amendmentPublicId/decision')
  @RequirePermissions(PERMISSIONS.FINAL_DATASET_APPROVE_LOCK)
  @ResponseMessage('Post-lock amendment decision recorded')
  decideAmendment(
    @Param('amendmentPublicId') amendmentPublicId: string,
    @Body() dto: DecidePostLockAmendmentDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.decidePostLockAmendment(
      amendmentPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post('final-dataset/:datasetPublicId/exam-export')
  @RequirePermissions(PERMISSIONS.EXAM_HANDOFF_EXPORT)
  @ResponseMessage('Exam-ready student dataset exported successfully')
  exportExamDataset(
    @Param('datasetPublicId') datasetPublicId: string,
    @Body() dto: ExportExamHandoffDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.exportExamReadyDataset(
      datasetPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
