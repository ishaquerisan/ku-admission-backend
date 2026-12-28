import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SystemSettingsService } from './system-settings.service';
import { UpdateSystemSettingsDto } from './dto/system-settings.dto';
import {
  Public,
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

@ApiTags('System Settings')
@Controller('system-settings')
export class SystemSettingsController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  @Public()
  @Get('public')
  @ResponseMessage('Public system settings fetched successfully')
  getPublicSettings() {
    return this.systemSettingsService.getPublicSettings();
  }

  @ApiBearerAuth()
  @Get()
  @RequirePermissions(PERMISSIONS.SYSTEM_SETTINGS_READ)
  @ResponseMessage('System settings fetched successfully')
  findAll() {
    return this.systemSettingsService.findAll();
  }

  @ApiBearerAuth()
  @Patch()
  @RequirePermissions(PERMISSIONS.SYSTEM_SETTINGS_UPDATE)
  @ResponseMessage('System settings updated successfully')
  updateMany(
    @Body() dto: UpdateSystemSettingsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.systemSettingsService.updateMany(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
