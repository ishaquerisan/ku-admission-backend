import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CollegesService } from './colleges.service';
import {
  AssignCollegeStaffDto,
  CreateCollegeDto,
  QueryCollegesDto,
  UpdateCollegeDto,
  UpdateCollegeStatusDto,
} from './dto/colleges.dto';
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

@ApiTags('Colleges')
@ApiBearerAuth()
@Controller('colleges')
export class CollegesController {
  constructor(private readonly collegesService: CollegesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('Colleges fetched successfully')
  findAll(
    @Query() query: QueryCollegesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.collegesService.findAll(query, actor);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.COLLEGES_CREATE)
  @ResponseMessage('College created successfully')
  create(
    @Body() dto: CreateCollegeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('College details fetched successfully')
  findOne(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.collegesService.findOne(publicId, actor);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.COLLEGES_UPDATE)
  @ResponseMessage('College updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCollegeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Patch(':publicId/status')
  @RequirePermissions(PERMISSIONS.COLLEGES_CHANGE_STATUS)
  @ResponseMessage('College status updated successfully')
  updateStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCollegeStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.updateStatus(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get(':publicId/courses')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('College courses fetched successfully')
  getCourses(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.collegesService.getCollegeCourses(publicId, actor);
  }

  @Get(':publicId/staff')
  @RequirePermissions(PERMISSIONS.COLLEGES_READ)
  @ResponseMessage('College staff fetched successfully')
  getStaff(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.collegesService.getCollegeStaff(publicId, actor);
  }

  @Put(':publicId/staff')
  @RequirePermissions(PERMISSIONS.COLLEGE_USERS_ASSIGN)
  @ResponseMessage('College staff assignments updated successfully')
  assignStaff(
    @Param('publicId') publicId: string,
    @Body() dto: AssignCollegeStaffDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegesService.assignCollegeStaff(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
