import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SubjectsService } from './subjects.service';
import {
  CreateAcademicSubjectDto,
  QueryAcademicSubjectsDto,
  UpdateAcademicSubjectDto,
  UpdateSubjectStatusDto,
} from './dto/subjects.dto';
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

@ApiTags('Academic Subjects')
@ApiBearerAuth()
@Controller('academic-subjects')
export class SubjectsController {
  constructor(private readonly service: SubjectsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ACADEMIC_SUBJECTS_READ)
  @ResponseMessage('Academic subjects fetched successfully')
  findAll(@Query() query: QueryAcademicSubjectsDto) {
    return this.service.findAll(query);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE)
  @ResponseMessage('Academic subject created successfully')
  create(
    @Body() dto: CreateAcademicSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_SUBJECTS_READ)
  @ResponseMessage('Academic subject fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.service.findOne(publicId);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE)
  @ResponseMessage('Academic subject updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAcademicSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.update(publicId, dto, actor, extractRequestMeta(req));
  }

  @Patch(':publicId/status')
  @RequirePermissions(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE)
  @ResponseMessage('Academic subject status updated')
  updateStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateSubjectStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateStatus(publicId, dto, actor, extractRequestMeta(req));
  }
}
