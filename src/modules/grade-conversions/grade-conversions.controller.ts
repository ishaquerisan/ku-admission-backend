import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GradeConversionsService } from './grade-conversions.service';
import {
  CreateGradeConversionRuleDto,
  UpdateGradeConversionRuleDto,
} from './dto/grade-conversions.dto';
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

@ApiTags('Grade Conversion Rules')
@ApiBearerAuth()
@Controller('grade-conversion-rules')
export class GradeConversionsController {
  constructor(private readonly service: GradeConversionsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.GRADE_CONVERSION_RULES_READ)
  @ResponseMessage('Grade conversion rules fetched successfully')
  findAll(@Query('schemePublicId') schemePublicId?: string) {
    return this.service.findAll(schemePublicId);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.GRADE_CONVERSION_RULES_MANAGE)
  @ResponseMessage('Grade conversion rule created successfully')
  create(
    @Body() dto: CreateGradeConversionRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.create(dto, actor, extractRequestMeta(req));
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.GRADE_CONVERSION_RULES_MANAGE)
  @ResponseMessage('Grade conversion rule updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateGradeConversionRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.update(publicId, dto, actor, extractRequestMeta(req));
  }
}
