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
import { CourseIndexRulesService } from './course-index-rules.service';
import {
  CreateCourseIndexRuleDto,
  GenerateThreeStepIndexDto,
  PreviewIndexRuleDto,
  QueryCourseIndexRulesDto,
  StudentIndexPreviewDto,
  UpdateCourseIndexRuleDto,
} from './dto/course-index-rules.dto';

@ApiTags('Separate Course Index Calculation Rules')
@ApiBearerAuth()
@Controller()
export class CourseIndexRulesController {
  constructor(private readonly service: CourseIndexRulesService) {}

  @Get('index-rules/component-types')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'List supported index calculation component types and custom templates' })
  @ResponseMessage('Index component types fetched successfully')
  getComponentTypes() {
    return this.service.getComponentTypes();
  }

  @Get('index-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'List course index calculation rules' })
  @ResponseMessage('Course index rules fetched successfully')
  async listRules(
    @Query() query: QueryCourseIndexRulesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.listRules(query, ctx?.admissionTypeId);
  }

  @Get('index-rules/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_READ)
  @ApiOperation({ summary: 'Get a course index calculation rule with components' })
  @ResponseMessage('Course index rule fetched successfully')
  getRule(@Param('publicId') publicId: string) {
    return this.service.getRule(publicId);
  }

  @Post('index-rules')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_CREATE)
  @ApiOperation({ summary: 'Create a draft course index calculation rule' })
  @ResponseMessage('Course index rule created successfully')
  async createRule(
    @Body() dto: CreateCourseIndexRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.createRule(dto, actor, ctx?.admissionTypeId);
  }

  @Patch('index-rules/:publicId')
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_UPDATE)
  @ApiOperation({ summary: 'Update a course index calculation rule and its components' })
  @ResponseMessage('Course index rule updated successfully')
  updateRule(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateCourseIndexRuleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateRule(publicId, dto, actor);
  }

  @Post('index-rules/:publicId/validate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_TEST)
  @ApiOperation({ summary: 'Validate a course index calculation rule before activation' })
  @ResponseMessage('Course index rule validated successfully')
  validateRule(@Param('publicId') publicId: string) {
    return this.service.validateRule(publicId);
  }

  @Post('index-rules/:publicId/preview')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_TEST)
  @ApiOperation({ summary: 'Test a course index calculation rule with sample marks' })
  @ResponseMessage('Course index preview calculated successfully')
  previewRule(
    @Param('publicId') publicId: string,
    @Body() dto: PreviewIndexRuleDto,
  ) {
    return this.service.previewRule(publicId, dto);
  }

  @Post('index-rules/:publicId/activate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_PUBLISH)
  @ApiOperation({ summary: 'Validate and activate a course index calculation rule' })
  @ResponseMessage('Course index rule activated successfully')
  activateRule(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.activateRule(publicId, actor);
  }

  @Post('index-rules/:publicId/deactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ELIGIBILITY_RULES_PUBLISH)
  @ApiOperation({ summary: 'Deactivate a course index calculation rule' })
  @ResponseMessage('Course index rule deactivated successfully')
  deactivateRule(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.deactivateRule(publicId, actor);
  }

  @Post('index-calculation/preview')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_PREVIEW)
  @ApiOperation({ summary: 'Student provisional index mark preview using saved academic details' })
  @ResponseMessage('Student index preview calculated successfully')
  previewForStudent(
    @Body() dto: StudentIndexPreviewDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.previewForStudent(dto, actor);
  }

  @Post('index-calculation/generate-batch')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.COURSE_EVALUATIONS_RUN_BATCH)
  @ApiOperation({
    summary:
      'Generate 3-step Final Index Marks (Step 1 Course Rule + Step 2 Global Weightage/Location - Step 3 Attempt Deduction)',
  })
  @ResponseMessage('3-step Final Index generation batch completed')
  async generateThreeStepBatch(
    @Body() dto: GenerateThreeStepIndexDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.generateThreeStepBatch(dto, actor, ctx?.admissionTypeId);
  }
}
