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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BoardStreamMappingsService } from './board-stream-mappings.service';
import {
  CreateBoardStreamDto,
  CreateBoardStreamSubjectDto,
  CreateSubjectCombinationRuleDto,
  UpdateBoardStreamDto,
  UpdateBoardStreamSubjectDto,
  ValidateSubjectCombinationDto,
} from './dto/board-stream-mappings.dto';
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

@ApiTags('Board-Stream & Subject Configuration')
@ApiBearerAuth()
@Controller()
export class BoardStreamMappingsController {
  constructor(private readonly service: BoardStreamMappingsService) {}

  // --- Board Streams ---
  @Get('board-streams')
  @RequirePermissions(PERMISSIONS.BOARD_STREAMS_READ)
  @ResponseMessage('Board-stream mappings fetched successfully')
  listBoardStreams(
    @Query('schemePublicId') schemePublicId?: string,
    @Query('boardPublicId') boardPublicId?: string,
  ) {
    return this.service.listBoardStreams(schemePublicId, boardPublicId);
  }

  @Get('education-boards/:publicId/streams')
  @RequirePermissions(PERMISSIONS.BOARD_STREAMS_READ)
  @ResponseMessage('Board streams fetched successfully')
  listStreamsForBoard(@Param('publicId') boardPublicId: string) {
    return this.service.listBoardStreams(undefined, boardPublicId);
  }

  @Post('board-streams')
  @RequirePermissions(PERMISSIONS.BOARD_STREAMS_MANAGE)
  @ResponseMessage('Board-stream mapping created successfully')
  createBoardStream(
    @Body() dto: CreateBoardStreamDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createBoardStream(dto, actor, extractRequestMeta(req));
  }

  @Get('board-streams/:publicId')
  @RequirePermissions(PERMISSIONS.BOARD_STREAMS_READ)
  @ResponseMessage('Board-stream mapping fetched successfully')
  getBoardStream(@Param('publicId') publicId: string) {
    return this.service.getBoardStream(publicId);
  }

  @Patch('board-streams/:publicId')
  @RequirePermissions(PERMISSIONS.BOARD_STREAMS_MANAGE)
  @ResponseMessage('Board-stream mapping updated successfully')
  updateBoardStream(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateBoardStreamDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateBoardStream(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  // --- Board-Stream Subjects ---
  @Get('board-stream-subjects')
  @RequirePermissions(PERMISSIONS.BOARD_STREAM_SUBJECTS_READ)
  @ResponseMessage('Board-stream subjects fetched successfully')
  listBoardStreamSubjects(
    @Query('boardStreamPublicId') boardStreamPublicId?: string,
  ) {
    return this.service.listBoardStreamSubjects(boardStreamPublicId);
  }

  @Get('board-streams/:publicId/subjects')
  @RequirePermissions(PERMISSIONS.BOARD_STREAM_SUBJECTS_READ)
  @ResponseMessage('Subjects for board-stream fetched successfully')
  listSubjectsForBoardStream(@Param('publicId') boardStreamPublicId: string) {
    return this.service.listBoardStreamSubjects(boardStreamPublicId);
  }

  @Post('board-stream-subjects')
  @RequirePermissions(PERMISSIONS.BOARD_STREAM_SUBJECTS_MANAGE)
  @ResponseMessage('Board-stream subject mapping created successfully')
  createBoardStreamSubject(
    @Body() dto: CreateBoardStreamSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createBoardStreamSubject(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('board-stream-subjects/:publicId')
  @RequirePermissions(PERMISSIONS.BOARD_STREAM_SUBJECTS_READ)
  @ResponseMessage('Board-stream subject mapping fetched successfully')
  getBoardStreamSubject(@Param('publicId') publicId: string) {
    return this.service.getBoardStreamSubject(publicId);
  }

  @Patch('board-stream-subjects/:publicId')
  @RequirePermissions(PERMISSIONS.BOARD_STREAM_SUBJECTS_MANAGE)
  @ResponseMessage('Board-stream subject mapping updated successfully')
  updateBoardStreamSubject(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateBoardStreamSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateBoardStreamSubject(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  // --- Subject Combination Rules ---
  @Get('subject-combination-rules')
  @RequirePermissions(PERMISSIONS.SUBJECT_COMBINATION_RULES_READ)
  @ResponseMessage('Subject combination rules fetched successfully')
  listRules(@Query('boardStreamPublicId') boardStreamPublicId?: string) {
    return this.service.listCombinationRules(boardStreamPublicId);
  }

  @Post('subject-combination-rules')
  @RequirePermissions(PERMISSIONS.SUBJECT_COMBINATION_RULES_MANAGE)
  @ResponseMessage('Subject combination rule created successfully')
  createRule(
    @Body() dto: CreateSubjectCombinationRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createCombinationRule(dto, actor, extractRequestMeta(req));
  }

  @Post('subject-combination-rules/:publicId/validate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SUBJECT_COMBINATION_RULES_READ)
  @ResponseMessage('Subject combination validated')
  validateRule(
    @Param('publicId') publicId: string,
    @Body() dto: ValidateSubjectCombinationDto,
  ) {
    return this.service.validateCombination(publicId, dto);
  }

  // --- Student-Facing Public Admission Config (Approved Active Only) ---
  @Get('public-admission-config/boards')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC)
  @ResponseMessage('Recognised admission boards fetched')
  getPublicBoards() {
    return this.service.getPublicBoards();
  }

  @Get('public-admission-config/boards/:boardPublicId/schemes')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC)
  @ResponseMessage('Approved examination schemes fetched')
  getPublicSchemes(
    @Param('boardPublicId') boardPublicId: string,
    @Query('examYear') examYear?: string,
  ) {
    const parsed = examYear ? parseInt(examYear, 10) : undefined;
    return this.service.getPublicSchemesForBoard(
      boardPublicId,
      parsed && !Number.isNaN(parsed) ? parsed : undefined,
    );
  }

  @Get('public-admission-config/boards/:boardPublicId/streams')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC)
  @ResponseMessage('Approved streams for board fetched')
  getPublicStreamsForBoard(@Param('boardPublicId') boardPublicId: string) {
    return this.service.getPublicStreamsForBoard(boardPublicId);
  }

  @Get('public-admission-config/schemes/:schemePublicId/streams')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC)
  @ResponseMessage('Approved streams for scheme fetched')
  getPublicStreams(@Param('schemePublicId') schemePublicId: string) {
    return this.service.getPublicStreamsForScheme(schemePublicId);
  }

  @Get('public-admission-config/board-streams/:boardStreamPublicId/subjects')
  @RequirePermissions(PERMISSIONS.ADMISSION_CONFIG_READ_PUBLIC)
  @ResponseMessage('Authoritative subjects and maximum marks fetched')
  getPublicSubjects(@Param('boardStreamPublicId') boardStreamPublicId: string) {
    return this.service.getPublicSubjectsForBoardStream(boardStreamPublicId);
  }
}
