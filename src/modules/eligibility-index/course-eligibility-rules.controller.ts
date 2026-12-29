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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
  RequestWithContext,
} from '../../common/decorators/current-user.decorator';
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';
import { PERMISSIONS } from '../../common/constants/permissions.constant';
import { CourseEligibilityRulesService } from './course-eligibility-rules.service';
import {
  CreateCourseEligibilityRuleDto,
  FindEligibleCoursesDto,
  QueryCourseEligibilityRulesDto,
  UpdateCourseEligibilityRuleDto,
} from './dto/course-eligibility-rules.dto';

@ApiTags('Configurable Course Eligibility Rules')
@ApiBearerAuth()
@Controller()
export class CourseEligibilityRulesController {
  constructor(private readonly service: CourseEligibilityRulesService) {}

  @Get('eligibility-rules/condition-types')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'List supported eligibility condition types and custom templates' })
  @ResponseMessage('Eligibility condition types fetched successfully')
  getConditionTypes() {
    return this.service.getConditionTypes();
  }

  @Get('eligibility-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'List configurable course eligibility rules' })
  @ResponseMessage('Course eligibility rules fetched successfully')
  async listRules(
    @Query() query: QueryCourseEligibilityRulesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.listRules(query, ctx?.admissionTypeId);
  }

  @Get('eligibility-rules/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'Get a course eligibility rule with all condition groups' })
  @ResponseMessage('Course eligibility rule fetched successfully')
  getRule(@Param('publicId') publicId: string) {
    return this.service.getRule(publicId);
  }

  @Post('eligibility-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_CREATE)
  @ApiOperation({ summary: 'Create a draft configurable course eligibility rule' })
  @ResponseMessage('Course eligibility rule created successfully')
  async createRule(
    @Body() dto: CreateCourseEligibilityRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.createRule(dto, actor, ctx?.admissionTypeId);
  }

  @Patch('eligibility-rules/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Update a course eligibility rule and its conditions' })
  @ResponseMessage('Course eligibility rule updated successfully')
  updateRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCourseEligibilityRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateRule(publicId, dto, actor);
  }

  @Post('eligibility-rules/:publicId/activate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_PUBLISH)
  @ApiOperation({ summary: 'Validate and activate a course eligibility rule' })
  @ResponseMessage('Course eligibility rule activated successfully')
  activateRule(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.activateRule(publicId, actor);
  }

  @Post('eligibility-rules/:publicId/deactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_PUBLISH)
  @ApiOperation({ summary: 'Deactivate a course eligibility rule' })
  @ResponseMessage('Course eligibility rule deactivated successfully')
  deactivateRule(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.deactivateRule(publicId, actor);
  }

  @Post('eligibility/find-courses')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_PREVIEW)
  @ApiOperation({ summary: 'Find eligible courses for a student before applying' })
  @ResponseMessage('Eligible courses evaluated successfully')
  findEligibleCourses(
    @Body() dto: FindEligibleCoursesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.findEligibleCourses(dto, actor);
  }
}
