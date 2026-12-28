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
import { AffiliationsService } from './affiliations.service';
import {
  CreateAffiliationDto,
  QueryAffiliationsDto,
  UpdateAffiliationDto,
  VerifyAffiliationDto,
} from './dto/affiliations.dto';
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

@ApiTags('Affiliations')
@ApiBearerAuth()
@Controller('affiliations')
export class AffiliationsController {
  constructor(private readonly affiliationsService: AffiliationsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AFFILIATIONS_READ)
  @ResponseMessage('Affiliations fetched successfully')
  findAll(
    @Query() query: QueryAffiliationsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.affiliationsService.findAll(query, actor);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.AFFILIATIONS_CREATE)
  @ResponseMessage('Affiliation created successfully')
  create(
    @Body() dto: CreateAffiliationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.affiliationsService.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.AFFILIATIONS_READ)
  @ResponseMessage('Affiliation fetched successfully')
  findOne(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.affiliationsService.findOne(publicId, actor);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.AFFILIATIONS_UPDATE)
  @ResponseMessage('Affiliation updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAffiliationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.affiliationsService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/verify')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.AFFILIATIONS_VERIFY)
  @ResponseMessage('Affiliation verification status updated')
  verify(
    @Param('publicId') publicId: string,
    @Body() dto: VerifyAffiliationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.affiliationsService.verify(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
