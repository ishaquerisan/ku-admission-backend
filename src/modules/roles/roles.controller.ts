import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import {
  AssignRolePermissionsDto,
  CreateRoleDto,
  UpdateRoleDto,
} from './dto/roles.dto';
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

@ApiTags('Roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  @ResponseMessage('Roles fetched successfully')
  findAll() {
    return this.rolesService.findAll();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ROLES_CREATE)
  @ResponseMessage('Role created successfully')
  create(
    @Body() dto: CreateRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.rolesService.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  @ResponseMessage('Role details fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.rolesService.findOne(publicId);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.ROLES_UPDATE)
  @ResponseMessage('Role updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.rolesService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put(':publicId/permissions')
  @RequirePermissions(PERMISSIONS.ROLES_ASSIGN_PERMISSIONS)
  @ResponseMessage('Role permissions updated successfully')
  assignPermissions(
    @Param('publicId') publicId: string,
    @Body() dto: AssignRolePermissionsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.rolesService.assignPermissions(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }
}
