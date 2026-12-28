import { Body, Controller, Get, Param, Patch, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { StudentProfilesService } from './student-profiles.service';
import {
  QueryStudentProfilesDto,
  UpdateStudentProfileDto,
  UpsertStudentAddressesDto,
} from './dto/student-profiles.dto';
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

@ApiTags('Student Profiles')
@ApiBearerAuth()
@Controller()
export class StudentProfilesController {
  constructor(private readonly service: StudentProfilesService) {}

  @Get('student/profile')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILE_READ_OWN)
  @ResponseMessage('Student profile fetched')
  getOwnProfile(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getOrCreateOwnProfile(actor);
  }

  @Patch('student/profile')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILE_UPDATE_OWN)
  @ResponseMessage('Student profile updated')
  updateOwnProfile(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpdateStudentProfileDto,
    @Req() req: RequestWithContext,
  ) {
    return this.service.updateOwnProfile(actor, dto, extractRequestMeta(req));
  }

  @Get('student/profile/addresses')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILE_READ_OWN)
  @ResponseMessage('Student addresses fetched')
  getOwnAddresses(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getOwnAddresses(actor);
  }

  @Put('student/profile/addresses')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILE_UPDATE_OWN)
  @ResponseMessage('Student addresses saved')
  upsertOwnAddresses(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpsertStudentAddressesDto,
    @Req() req: RequestWithContext,
  ) {
    return this.service.upsertOwnAddresses(actor, dto, extractRequestMeta(req));
  }

  @Get('admin/student-profiles')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILES_READ)
  @ResponseMessage('Student profiles fetched')
  adminList(@Query() query: QueryStudentProfilesDto) {
    return this.service.adminList(query);
  }

  @Get('admin/student-profiles/:studentPublicId')
  @RequirePermissions(PERMISSIONS.STUDENT_PROFILES_READ)
  @ResponseMessage('Student profile fetched')
  adminFindOne(@Param('studentPublicId') studentPublicId: string) {
    return this.service.adminFindOne(studentPublicId);
  }
}
