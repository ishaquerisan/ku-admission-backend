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
import { UsersService } from './users.service';
import {
  AssignUserPermissionsDto,
  AssignUserRolesDto,
  CreateUserDto,
  QueryUsersDto,
  UpdateUserDto,
  UpdateUserStatusDto,
} from './dto/users.dto';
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

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ResponseMessage('Users fetched successfully')
  findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.USERS_CREATE)
  @ResponseMessage('User created successfully')
  create(
    @Body() dto: CreateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.create(dto, actor, extractRequestMeta(req));
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ResponseMessage('User details fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.usersService.findOne(publicId);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @ResponseMessage('User updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Patch(':publicId/status')
  @RequirePermissions(PERMISSIONS.USERS_ACTIVATE)
  @ResponseMessage('User status updated successfully')
  updateStatus(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.updateStatus(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put(':publicId/roles')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @ResponseMessage('User roles updated successfully')
  assignRoles(
    @Param('publicId') publicId: string,
    @Body() dto: AssignUserRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.assignRoles(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put(':publicId/permissions')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @ResponseMessage('User permissions updated successfully')
  assignPermissions(
    @Param('publicId') publicId: string,
    @Body() dto: AssignUserPermissionsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.assignPermissions(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/reset-password')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @ResponseMessage('Password reset initiated for user')
  resetPassword(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.usersService.triggerPasswordReset(
      publicId,
      actor,
      extractRequestMeta(req),
    );
  }
}
