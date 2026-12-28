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
import { EducationBoardsService } from './education-boards.service';
import {
  CreateEducationBoardDto,
  CreateExaminationSchemeDto,
  QueryEducationBoardsDto,
  QueryExaminationSchemesDto,
  UpdateBoardStatusDto,
  UpdateEducationBoardDto,
  UpdateExaminationSchemeDto,
} from './dto/education-boards.dto';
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

@ApiTags('Education Boards & Examination Schemes')
@ApiBearerAuth()
@Controller()
export class EducationBoardsController {
  constructor(private readonly service: EducationBoardsService) {}

  @Get('education-boards')
  @RequirePermissions(PERMISSIONS.EDUCATION_BOARDS_READ)
  @ResponseMessage('Education boards fetched successfully')
  findAllBoards(@Query() query: QueryEducationBoardsDto) {
    return this.service.findAllBoards(query);
  }

  @Post('education-boards')
  @RequirePermissions(PERMISSIONS.EDUCATION_BOARDS_CREATE)
  @ResponseMessage('Education board created successfully')
  createBoard(
    @Body() dto: CreateEducationBoardDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createBoard(dto, actor, extractRequestMeta(req));
  }

  @Get('education-boards/:publicId')
  @RequirePermissions(PERMISSIONS.EDUCATION_BOARDS_READ)
  @ResponseMessage('Education board fetched successfully')
  findOneBoard(@Param('publicId') publicId: string) {
    return this.service.findOneBoard(publicId);
  }

  @Patch('education-boards/:publicId')
  @RequirePermissions(PERMISSIONS.EDUCATION_BOARDS_UPDATE)
  @ResponseMessage('Education board updated successfully')
  updateBoard(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateEducationBoardDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateBoard(publicId, dto, actor, extractRequestMeta(req));
  }

  @Patch('education-boards/:publicId/status')
  @RequirePermissions(PERMISSIONS.EDUCATION_BOARDS_CHANGE_STATUS)
  @ResponseMessage('Education board status updated successfully')
  updateBoardStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateBoardStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateBoardStatus(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  // --- Examination Schemes ---
  @Get('examination-schemes')
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_READ)
  @ResponseMessage('Examination schemes fetched successfully')
  findAllSchemes(@Query() query: QueryExaminationSchemesDto) {
    return this.service.findAllSchemes(query);
  }

  @Post('examination-schemes')
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_CREATE)
  @ResponseMessage('Examination scheme created successfully')
  createScheme(
    @Body() dto: CreateExaminationSchemeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createScheme(dto, actor, extractRequestMeta(req));
  }

  @Get('examination-schemes/:publicId')
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_READ)
  @ResponseMessage('Examination scheme fetched successfully')
  findOneScheme(@Param('publicId') publicId: string) {
    return this.service.findOneScheme(publicId);
  }

  @Patch('examination-schemes/:publicId')
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_UPDATE)
  @ResponseMessage('Examination scheme updated successfully')
  updateScheme(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateExaminationSchemeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateScheme(publicId, dto, actor, extractRequestMeta(req));
  }

  @Post('examination-schemes/:publicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_SUBMIT)
  @ResponseMessage('Examination scheme submitted for approval')
  submitScheme(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.submitScheme(publicId, actor, extractRequestMeta(req));
  }

  @Post('examination-schemes/:publicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_APPROVE)
  @ResponseMessage('Examination scheme approved')
  approveScheme(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.approveScheme(publicId, actor, extractRequestMeta(req));
  }

  @Post('examination-schemes/:publicId/activate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_ACTIVATE)
  @ResponseMessage('Examination scheme activated')
  activateScheme(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.activateScheme(publicId, actor, extractRequestMeta(req));
  }

  @Post('examination-schemes/:publicId/retire')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.EXAMINATION_SCHEMES_RETIRE)
  @ResponseMessage('Examination scheme retired')
  retireScheme(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.retireScheme(publicId, actor, extractRequestMeta(req));
  }
}
