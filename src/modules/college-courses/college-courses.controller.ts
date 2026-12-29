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
import { CollegeCoursesService } from './college-courses.service';
import {
  CreateCollegeCourseOfferingDto,
  QueryCollegeCourseOfferingsDto,
  UpdateCollegeCourseOfferingDto,
} from './dto/college-courses.dto';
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
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';

@ApiTags('College-Course Offerings')
@ApiBearerAuth()
@Controller()
export class CollegeCoursesController {
  constructor(private readonly collegeCoursesService: CollegeCoursesService) {}

  @Get('college-course-offerings')
  @RequirePermissions(PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ)
  @ResponseMessage('College-course offerings fetched successfully')
  async findAll(
    @Query() query: QueryCollegeCourseOfferingsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.collegeCoursesService.findAll(query, actor, ctx?.admissionTypeId);
  }

  @Post('college-course-offerings')
  @RequirePermissions(PERMISSIONS.COLLEGE_COURSE_OFFERINGS_CREATE)
  @ResponseMessage('College-course offering created successfully')
  async create(
    @Body() dto: CreateCollegeCourseOfferingDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.collegeCoursesService.create(
      dto,
      actor,
      extractRequestMeta(req),
      ctx?.admissionTypeId,
    );
  }

  @Get('college-course-offerings/:publicId')
  @RequirePermissions(PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ)
  @ResponseMessage('College-course offering fetched successfully')
  findOne(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.collegeCoursesService.findOne(publicId, actor);
  }

  @Patch('college-course-offerings/:publicId')
  @RequirePermissions(PERMISSIONS.COLLEGE_COURSE_OFFERINGS_UPDATE)
  @ResponseMessage('College-course offering updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCollegeCourseOfferingDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.collegeCoursesService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('colleges/:publicId/offerings')
  @RequirePermissions(PERMISSIONS.COLLEGE_COURSE_OFFERINGS_READ)
  @ResponseMessage('College offerings fetched successfully')
  findByCollege(
    @Param('publicId') collegePublicId: string,
    @Query() query: QueryCollegeCourseOfferingsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    query.collegePublicId = collegePublicId;
    return this.collegeCoursesService.findAll(query, actor);
  }
}
