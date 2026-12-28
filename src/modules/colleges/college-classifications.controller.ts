import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CollegesService } from './colleges.service';
import { CreateLookupItemDto, UpdateLookupItemDto } from './dto/colleges.dto';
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

@ApiTags('College Classifications')
@ApiBearerAuth()
@Controller()
export class CollegeClassificationsController {
  constructor(private readonly collegesService: CollegesService) {}

  @Get('college-types')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('College types fetched successfully')
  listCollegeTypes() {
    return this.collegesService.listCollegeTypes();
  }

  @Post('college-types')
  @RequirePermissions(PERMISSIONS.COLLEGE_TYPES_MANAGE)
  @ResponseMessage('College type created successfully')
  createCollegeType(
    @Body() dto: CreateLookupItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.createCollegeType(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Patch('college-types/:publicId')
  @RequirePermissions(PERMISSIONS.COLLEGE_TYPES_MANAGE)
  @ResponseMessage('College type updated successfully')
  updateCollegeType(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateLookupItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.updateCollegeType(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('management-types')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('Management types fetched successfully')
  listManagementTypes() {
    return this.collegesService.listManagementTypes();
  }

  @Post('management-types')
  @RequirePermissions(PERMISSIONS.MANAGEMENT_TYPES_MANAGE)
  @ResponseMessage('Management type created successfully')
  createManagementType(
    @Body() dto: CreateLookupItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.createManagementType(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Patch('management-types/:publicId')
  @RequirePermissions(PERMISSIONS.MANAGEMENT_TYPES_MANAGE)
  @ResponseMessage('Management type updated successfully')
  updateManagementType(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateLookupItemDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.updateManagementType(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('minority-types')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('Minority types fetched successfully')
  listMinorityTypes() {
    return this.collegesService.listMinorityTypes();
  }

  @Post('minority-types')
  @RequirePermissions(PERMISSIONS.COLLEGE_TYPES_MANAGE)
  @ResponseMessage('Minority type created successfully')
  createMinorityType(@Body() dto: CreateLookupItemDto) {
    return this.collegesService.createMinorityType(dto);
  }
}
