import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CollegeOperationsService } from './college-operations.service';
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

@ApiTags('College Operations (Level 10)')
@ApiBearerAuth()
@Controller('college')
export class CollegeOperationsController {
  constructor(private readonly service: CollegeOperationsService) {}

  @Get('dashboard')
  @RequirePermissions(PERMISSIONS.COLLEGE_STUDENTS_VIEW)
  @ResponseMessage('College admission dashboard fetched successfully')
  getDashboard(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getDashboard(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('admissions')
  @RequirePermissions(PERMISSIONS.COLLEGE_STUDENTS_VIEW)
  @ResponseMessage('College allotted and admitted students fetched successfully')
  listAdmissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
    @Query('filter') filter?: string,
    @Query('search') search?: string,
    @Query('courseOfferingPublicId') courseOfferingPublicId?: string,
    @Query('poolCode') poolCode?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.listCollegeAdmissions(
      actor,
      { admissionTypeId, admissionCycleId },
      { collegePublicId, filter, search, courseOfferingPublicId, poolCode, page, limit },
    );
  }

  @Get('rank-lists')
  @RequirePermissions(PERMISSIONS.COLLEGE_RANK_LISTS_VIEW)
  @ResponseMessage('College scoped published rank lists fetched successfully')
  listRankLists(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.listCollegeRankLists(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('rank-lists/:rankListPublicId/entries')
  @RequirePermissions(PERMISSIONS.COLLEGE_RANK_LISTS_VIEW)
  @ResponseMessage('Published rank list entries fetched successfully')
  getRankListEntries(
    @Param('rankListPublicId') rankListPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.service.getCollegeRankListEntries(
      rankListPublicId,
      actor,
      { admissionTypeId, admissionCycleId },
      { search, page, limit },
    );
  }

  @Get('transfers')
  @RequirePermissions(PERMISSIONS.COLLEGE_TRANSFERS_VIEW)
  @ResponseMessage('Student transfers fetched successfully')
  listTransfers(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
    @Query('direction') direction?: 'ALL' | 'IN' | 'OUT',
  ) {
    return this.service.listTransfers(
      actor,
      { admissionTypeId, admissionCycleId },
      { collegePublicId, direction },
    );
  }

  @Post('transfers')
  @RequirePermissions(PERMISSIONS.COLLEGE_TRANSFERS_MANAGE)
  @ResponseMessage('Official student transfer created successfully')
  createTransfer(
    @Body() dto: CreateTransferDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createOfficialTransfer(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Post('transfers/:transferPublicId/acknowledge')
  @RequirePermissions(PERMISSIONS.COLLEGE_TRANSFERS_ACKNOWLEDGE)
  @ResponseMessage('Student transfer acknowledged successfully')
  acknowledgeTransfer(
    @Param('transferPublicId') transferPublicId: string,
    @Body() dto: AcknowledgeTransferDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.acknowledgeTransfer(
      transferPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('transfer-certificates')
  @RequirePermissions(PERMISSIONS.COLLEGE_TC_VIEW)
  @ResponseMessage('Transfer Certificates fetched successfully')
  listTransferCertificates(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.listTransferCertificates(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Post('transfer-certificates')
  @RequirePermissions(PERMISSIONS.COLLEGE_TC_ISSUE)
  @ResponseMessage('Transfer Certificate issued successfully')
  issueTransferCertificate(
    @Body() dto: IssueTransferCertificateDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.issueTransferCertificate(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('seat-matrix')
  @RequirePermissions(PERMISSIONS.COLLEGE_VACANCY_VIEW)
  @ResponseMessage('Approved seat matrix and live vacancies fetched successfully')
  getSeatMatrix(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getSeatMatrixAndVacancies(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('vacancies')
  @RequirePermissions(PERMISSIONS.COLLEGE_VACANCY_VIEW)
  @ResponseMessage('Live college vacancies fetched successfully')
  getVacancies(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getSeatMatrixAndVacancies(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('quota-admissions')
  @RequirePermissions(PERMISSIONS.COLLEGE_VACANCY_VIEW)
  @ResponseMessage('Quota-based admissions fetched successfully')
  getQuotaAdmissions(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getQuotaAdmissions(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('spot-admissions/sessions')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE)
  @ResponseMessage('Spot admission sessions fetched successfully')
  listSpotSessions(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.listSpotSessions(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Post('spot-admissions/sessions')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_CONFIGURE)
  @ResponseMessage('Spot admission session authorised successfully')
  createSpotSession(
    @Body() dto: CreateSpotSessionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createSpotSession(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Patch('spot-admissions/sessions/:sessionPublicId/status')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_CONFIGURE)
  @ResponseMessage('Spot admission session status updated successfully')
  updateSpotSessionStatus(
    @Param('sessionPublicId') sessionPublicId: string,
    @Body() dto: UpdateSpotSessionStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateSpotSessionStatus(
      sessionPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('spot-admissions/sessions/:sessionPublicId/candidates')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE)
  @ResponseMessage('Eligible spot admission candidates fetched successfully')
  getSpotCandidates(
    @Param('sessionPublicId') sessionPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Query('courseOfferingPublicId') courseOfferingPublicId?: string,
    @Query('search') search?: string,
  ) {
    return this.service.getSpotSessionCandidates(sessionPublicId, actor, {
      courseOfferingPublicId,
      search,
    });
  }

  @Get('spot-admissions/sessions/:sessionPublicId/candidates/:applicationPublicId/dossier')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE)
  @ResponseMessage('Candidate verification dossier fetched successfully')
  getSpotCandidateDossier(
    @Param('sessionPublicId') sessionPublicId: string,
    @Param('applicationPublicId') applicationPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getSpotCandidateDossier(
      sessionPublicId,
      applicationPublicId,
      actor,
    );
  }

  @Post('spot-admissions/sessions/:sessionPublicId/allocations')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE)
  @ResponseMessage('Spot admission seat allocated successfully')
  allocateSpotSeat(
    @Param('sessionPublicId') sessionPublicId: string,
    @Body() dto: CreateSpotAllocationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.allocateSpotSeat(
      sessionPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('spot-admissions/records')
  @RequirePermissions(PERMISSIONS.COLLEGE_SPOT_ADMISSION_MANAGE)
  @ResponseMessage('Spot admission records fetched successfully')
  listSpotAllocations(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.listSpotAllocations(
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
    );
  }

  @Get('messages/recipients/colleges')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('College message recipients fetched successfully')
  listCollegeRecipients(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listCollegeRecipients(actor);
  }

  @Get('messages/recipients/section-staff')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('Section staff message recipients fetched successfully')
  listSectionStaffRecipients(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listSectionStaffRecipients(actor);
  }

  @Get('messages')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('College-section conversations fetched successfully')
  listConversations(
    @CurrentUser() actor: AuthenticatedUser,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
    @Query('targetType') targetType?: 'ALL' | 'COLLEGE' | 'SECTION_STAFF',
    @Query('category') category?: string,
    @Query('status') status?: string,
  ) {
    return this.service.listConversations(
      actor,
      { admissionTypeId, admissionCycleId },
      { collegePublicId, targetType, category, status },
    );
  }

  @Post('messages')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('Conversation started successfully')
  createConversation(
    @Body() dto: CreateConversationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
  ) {
    return this.service.createConversation(
      dto,
      actor,
      { admissionTypeId, admissionCycleId },
      extractRequestMeta(req),
    );
  }

  @Get('messages/:conversationPublicId')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('Conversation details fetched successfully')
  getConversation(
    @Param('conversationPublicId') conversationPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getConversationDetails(conversationPublicId, actor);
  }

  @Post('messages/:conversationPublicId/replies')
  @RequirePermissions(PERMISSIONS.COLLEGE_MESSAGES_MANAGE)
  @ResponseMessage('Reply posted successfully')
  replyToConversation(
    @Param('conversationPublicId') conversationPublicId: string,
    @Body() dto: ReplyConversationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.replyToConversation(
      conversationPublicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('reports/:reportType')
  @RequirePermissions(PERMISSIONS.COLLEGE_REPORTS_EXPORT)
  @ResponseMessage('College register generated successfully')
  getReport(
    @Param('reportType') reportType: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Headers('x-admission-type-id') admissionTypeId?: string,
    @Headers('x-admission-cycle-id') admissionCycleId?: string,
    @Query('collegePublicId') collegePublicId?: string,
  ) {
    return this.service.getCollegeReport(
      reportType,
      actor,
      { admissionTypeId, admissionCycleId },
      collegePublicId,
      extractRequestMeta(req),
    );
  }
}
