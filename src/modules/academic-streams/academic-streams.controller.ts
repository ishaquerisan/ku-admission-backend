import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AcademicStreamsService } from './academic-streams.service';
import {
  CreateAcademicStreamDto,
  UpdateAcademicStreamDto,
  UpdateStreamStatusDto,
} from './dto/academic-streams.dto';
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

@ApiTags('Academic Streams')
@ApiBearerAuth()
@Controller('academic-streams')
export class AcademicStreamsController {
  constructor(private readonly service: AcademicStreamsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ACADEMIC_STREAMS_READ)
  @ResponseMessage('Academic streams fetched successfully')
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ACADEMIC_STREAMS_MANAGE)
  @ResponseMessage('Academic stream created successfully')
  create(
    @Body() dto: CreateAcademicStreamDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_STREAMS_READ)
  @ResponseMessage('Academic stream fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.service.findOne(publicId);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_STREAMS_MANAGE)
  @ResponseMessage('Academic stream updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAcademicStreamDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.update(publicId, dto, actor, extractRequestMeta(req));
  }

  @Patch(':publicId/status')
  @RequirePermissions(PERMISSIONS.ACADEMIC_STREAMS_MANAGE)
  @ResponseMessage('Academic stream status updated')
  updateStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateStreamStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateStatus(publicId, dto, actor, extractRequestMeta(req));
  }
}
