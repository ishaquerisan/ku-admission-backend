import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { PERMISSIONS } from '../../common/constants/permissions.constant';
import { AdmissionsPlatformService } from './admissions-platform.service';
import {
  CreateAdmissionCycleDto,
  CreateAdmissionTypeDto,
  CreateProgrammeStructureDto,
  CreateQualificationTypeDto,
  CreateStreamRankingPolicyDto,
  SetUserAdmissionTypesDto,
  UpdateAdmissionCycleStatusDto,
  UpdateAdmissionTypeDto,
} from './dto/admissions-platform.dto';

@ApiTags('Common Multi-Admission Platform (Level 5.5)')
@ApiBearerAuth()
@Controller()
export class AdmissionsPlatformController {
  constructor(private readonly service: AdmissionsPlatformService) {}

  // --- Active Admission Context ---
  @Get('admission-context')
  @ApiOperation({ summary: 'Get permitted admission streams and cycles for the current user' })
  @ResponseMessage('Admission context resolved successfully')
  getContext(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getAvailableContextForUser(actor);
  }

  @Get('admission-context/:cyclePublicId/level6-ranking-inputs')
  @RequirePermissions(PERMISSIONS.RANKING_POLICIES_READ)
  @ApiOperation({ summary: 'Level 6 Read-Only Integration Contract: ranking inputs for an admission cycle' })
  @ResponseMessage('Level 6 ranking inputs fetched successfully')
  getLevel6Inputs(
    @Param('cyclePublicId') cyclePublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getLevel6RankingInputs(cyclePublicId, actor);
  }

  // --- Admission Types ---
  @Get('admission-types')
  @RequirePermissions(PERMISSIONS.ADMISSION_TYPES_READ)
  @ApiOperation({ summary: 'List all admission streams/types (UG, PG, B.Ed, PG Dept, etc.)' })
  @ResponseMessage('Admission types fetched successfully')
  listAdmissionTypes() {
    return this.service.listAdmissionTypes();
  }

  @Post('admission-types')
  @RequirePermissions(PERMISSIONS.ADMISSION_TYPES_MANAGE)
  @ApiOperation({ summary: 'Create a new admission stream/type' })
  @ResponseMessage('Admission type created successfully')
  createAdmissionType(
    @Body() dto: CreateAdmissionTypeDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createAdmissionType(dto, actor);
  }

  @Patch('admission-types/:publicId')
  @RequirePermissions(PERMISSIONS.ADMISSION_TYPES_MANAGE)
  @ApiOperation({ summary: 'Update an admission stream/type' })
  @ResponseMessage('Admission type updated successfully')
  updateAdmissionType(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAdmissionTypeDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateAdmissionType(publicId, dto, actor);
  }

  // --- Programme Structures ---
  @Get('programme-structures')
  @RequirePermissions(PERMISSIONS.PROGRAMME_STRUCTURES_READ)
  @ApiOperation({ summary: 'List programme structures (FYUGP, CBCSS, Semester, Diploma, etc.)' })
  @ResponseMessage('Programme structures fetched successfully')
  listProgrammeStructures() {
    return this.service.listProgrammeStructures();
  }

  @Post('programme-structures')
  @RequirePermissions(PERMISSIONS.PROGRAMME_STRUCTURES_MANAGE)
  @ApiOperation({ summary: 'Create a new programme structure' })
  @ResponseMessage('Programme structure created successfully')
  createProgrammeStructure(
    @Body() dto: CreateProgrammeStructureDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createProgrammeStructure(dto, actor);
  }

  // --- Admission Cycles ---
  @Get('admission-cycles')
  @RequirePermissions(PERMISSIONS.ADMISSION_CYCLES_READ)
  @ApiOperation({ summary: 'List admission cycles' })
  @ResponseMessage('Admission cycles fetched successfully')
  listAdmissionCycles(@Query('admissionTypePublicId') admissionTypePublicId?: string) {
    return this.service.listAdmissionCycles(admissionTypePublicId);
  }

  @Post('admission-cycles')
  @RequirePermissions(PERMISSIONS.ADMISSION_CYCLES_MANAGE)
  @ApiOperation({ summary: 'Create a new admission cycle' })
  @ResponseMessage('Admission cycle created successfully')
  createAdmissionCycle(
    @Body() dto: CreateAdmissionCycleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createAdmissionCycle(dto, actor);
  }

  @Patch('admission-cycles/:publicId/status')
  @RequirePermissions(PERMISSIONS.ADMISSION_CYCLES_MANAGE)
  @ApiOperation({ summary: 'Transition admission cycle status' })
  @ResponseMessage('Admission cycle status updated successfully')
  updateCycleStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAdmissionCycleStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.updateAdmissionCycleStatus(publicId, dto, actor);
  }

  // --- User Stream Assignments ---
  @Put('users/:userPublicId/admission-types')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @ApiOperation({ summary: 'Assign permitted admission streams/types to a user' })
  @ResponseMessage('User admission stream assignments updated successfully')
  setUserAdmissionTypes(
    @Param('userPublicId') userPublicId: string,
    @Body() dto: SetUserAdmissionTypesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.setUserAdmissionTypes(userPublicId, dto, actor);
  }

  // --- Qualification Types ---
  @Get('qualification-types')
  @RequirePermissions(PERMISSIONS.QUALIFICATION_TYPES_READ)
  @ApiOperation({ summary: 'List reusable qualification types (Plus Two, UG Degree, Diploma, etc.)' })
  @ResponseMessage('Qualification types fetched successfully')
  listQualificationTypes() {
    return this.service.listQualificationTypes();
  }

  @Post('qualification-types')
  @RequirePermissions(PERMISSIONS.QUALIFICATION_TYPES_MANAGE)
  @ApiOperation({ summary: 'Create a new qualification type' })
  @ResponseMessage('Qualification type created successfully')
  createQualificationType(
    @Body() dto: CreateQualificationTypeDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createQualificationType(dto, actor);
  }

  // --- Stream Ranking Policies (Layer C) ---
  @Get('ranking-policies')
  @RequirePermissions(PERMISSIONS.RANKING_POLICIES_READ)
  @ApiOperation({ summary: 'List stream-scoped global ranking policies' })
  @ResponseMessage('Stream ranking policies fetched successfully')
  listRankingPolicies(@Query('admissionTypePublicId') admissionTypePublicId?: string) {
    return this.service.listRankingPolicies(admissionTypePublicId);
  }

  @Post('ranking-policies')
  @RequirePermissions(PERMISSIONS.RANKING_POLICIES_MANAGE)
  @ApiOperation({ summary: 'Create a draft stream-scoped global ranking policy' })
  @ResponseMessage('Stream ranking policy created successfully')
  createRankingPolicy(
    @Body() dto: CreateStreamRankingPolicyDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createRankingPolicy(dto, actor);
  }

  @Post('ranking-policies/:publicId/publish')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.RANKING_POLICIES_PUBLISH)
  @ApiOperation({ summary: 'Publish a stream ranking policy (immutable once published)' })
  @ResponseMessage('Stream ranking policy published successfully')
  publishRankingPolicy(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.publishRankingPolicy(publicId, actor);
  }
}
