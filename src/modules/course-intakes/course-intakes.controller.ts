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
import { CourseIntakesService } from './course-intakes.service';
import {
  AmendCourseIntakeDto,
  CreateCourseIntakeDto,
  IntakeDecisionDto,
  QueryCourseIntakesDto,
  UpdateCourseIntakeDto,
} from './dto/course-intakes.dto';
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

@ApiTags('Sanctioned Intakes')
@ApiBearerAuth()
@Controller('course-intakes')
export class CourseIntakesController {
  constructor(private readonly courseIntakesService: CourseIntakesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_READ)
  @ResponseMessage('Course intakes fetched successfully')
  findAll(
    @Query() query: QueryCourseIntakesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.courseIntakesService.findAll(query, actor);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_CREATE)
  @ResponseMessage('Course intake created successfully')
  create(
    @Body() dto: CreateCourseIntakeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.create(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_READ)
  @ResponseMessage('Course intake fetched successfully')
  findOne(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.courseIntakesService.findOne(publicId, actor);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_UPDATE)
  @ResponseMessage('Course intake updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCourseIntakeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_SUBMIT)
  @ResponseMessage('Course intake submitted for verification')
  submit(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.submit(
      publicId,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/verify')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_VERIFY)
  @ResponseMessage('Course intake verified successfully')
  verify(
    @Param('publicId') publicId: string,
    @Body() dto: IntakeDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.verify(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_APPROVE)
  @ResponseMessage('Course intake approved successfully')
  approve(
    @Param('publicId') publicId: string,
    @Body() dto: IntakeDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.approve(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_REJECT)
  @ResponseMessage('Course intake rejected')
  reject(
    @Param('publicId') publicId: string,
    @Body() dto: IntakeDecisionDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.reject(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/amend')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_INTAKES_AMEND)
  @ResponseMessage('Course intake amended into a new version')
  amend(
    @Param('publicId') publicId: string,
    @Body() dto: AmendCourseIntakeDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.courseIntakesService.amend(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
