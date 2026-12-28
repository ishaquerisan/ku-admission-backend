import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UniversitiesService } from './universities.service';
import { UpdateUniversityProfileDto } from './dto/universities.dto';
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

@ApiTags('University Profile')
@ApiBearerAuth()
@Controller('university-profile')
export class UniversitiesController {
  constructor(private readonly universitiesService: UniversitiesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.UNIVERSITY_PROFILE_READ)
  @ResponseMessage('University profile fetched successfully')
  getProfile() {
    return this.universitiesService.getProfile();
  }

  @Patch()
  @RequirePermissions(PERMISSIONS.UNIVERSITY_PROFILE_UPDATE)
  @ResponseMessage('University profile updated successfully')
  updateProfile(
    @Body() dto: UpdateUniversityProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.universitiesService.updateProfile(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
