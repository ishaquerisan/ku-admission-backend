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
import { CoursesService } from './courses.service';
import {
  CreateCourseDto,
  CreateProgrammeCategoryDto,
  QueryCoursesDto,
  UpdateCourseDto,
  UpdateCourseStatusDto,
  UpdateProgrammeCategoryDto,
  UpsertEligibilityProfileDto,
} from './dto/courses.dto';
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
import {
  mapAdmissionStreamToProgrammeLevel,
  resolveAdmissionContextFromRequest,
} from '../../common/utils/admission-context.util';

@ApiTags('Courses & Programmes')
@ApiBearerAuth()
@Controller()
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get('programme-categories')
  @RequirePermissions(PERMISSIONS.COURSES_READ)
  @ResponseMessage('Programme categories fetched successfully')
  listCategories() {
    return this.coursesService.listCategories();
  }

  @Post('programme-categories')
  @RequirePermissions(PERMISSIONS.PROGRAMME_CATEGORIES_MANAGE)
  @ResponseMessage('Programme category created successfully')
  createCategory(
    @Body() dto: CreateProgrammeCategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.coursesService.createCategory(dto, actor, extractRequestMeta(req));
  }

  @Patch('programme-categories/:publicId')
  @RequirePermissions(PERMISSIONS.PROGRAMME_CATEGORIES_MANAGE)
  @ResponseMessage('Programme category updated successfully')
  updateCategory(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateProgrammeCategoryDto,
  ) {
    return this.coursesService.updateCategory(publicId, dto);
  }

  @Get('courses')
  @RequirePermissions(PERMISSIONS.COURSES_READ)
  @ResponseMessage('Courses fetched successfully')
  async findAll(
    @Query() query: QueryCoursesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    if (!query.programmeLevel) {
      const ctx = await resolveAdmissionContextFromRequest(req, actor);
      const mappedLevel = mapAdmissionStreamToProgrammeLevel(ctx?.admissionTypeCode);
      if (mappedLevel) {
        query.programmeLevel = mappedLevel;
      }
    }
    return this.coursesService.findAll(query);
  }

  @Post('courses')
  @RequirePermissions(PERMISSIONS.COURSES_CREATE)
  @ResponseMessage('Course created successfully')
  async create(
    @Body() dto: CreateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    if (!dto.programmeLevel) {
      const ctx = await resolveAdmissionContextFromRequest(req, actor);
      const mappedLevel = mapAdmissionStreamToProgrammeLevel(ctx?.admissionTypeCode);
      if (mappedLevel) {
        dto.programmeLevel = mappedLevel;
      }
    }
    return this.coursesService.create(dto, actor, extractRequestMeta(req));
  }

  @Get('courses/:publicId')
  @RequirePermissions(PERMISSIONS.COURSES_READ)
  @ResponseMessage('Course details fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.coursesService.findOne(publicId);
  }

  @Patch('courses/:publicId')
  @RequirePermissions(PERMISSIONS.COURSES_UPDATE)
  @ResponseMessage('Course updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.coursesService.update(publicId, dto, actor, extractRequestMeta(req));
  }

  @Patch('courses/:publicId/status')
  @RequirePermissions(PERMISSIONS.COURSES_CHANGE_STATUS)
  @ResponseMessage('Course status updated successfully')
  updateStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCourseStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.coursesService.updateStatus(publicId, dto, actor, extractRequestMeta(req));
  }

  @Get('courses/:publicId/colleges')
  @RequirePermissions(PERMISSIONS.COURSES_READ)
  @ResponseMessage('Colleges offering course fetched successfully')
  getColleges(@Param('publicId') publicId: string) {
    return this.coursesService.getCourseColleges(publicId);
  }

  @Get('courses/:publicId/eligibility-profile')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_PROFILES_READ)
  @ResponseMessage('Course eligibility profile fetched successfully')
  getEligibilityProfile(@Param('publicId') publicId: string) {
    return this.coursesService.getEligibilityProfile(publicId);
  }

  @Put('courses/:publicId/eligibility-profile')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_PROFILES_UPDATE)
  @ResponseMessage('Course eligibility profile saved successfully')
  upsertEligibilityProfile(
    @Param('publicId') publicId: string,
    @Body() dto: UpsertEligibilityProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.coursesService.upsertEligibilityProfile(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
