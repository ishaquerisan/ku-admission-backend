import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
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
import { resolveAdmissionContextFromRequest } from '../../common/utils/admission-context.util';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @RequirePermissions(PERMISSIONS.DASHBOARD_READ)
  @ResponseMessage('Dashboard summary fetched successfully')
  async getSummary(
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.dashboardService.getSummary(ctx);
  }

  @Get('recent-activity')
  @RequirePermissions(PERMISSIONS.DASHBOARD_READ)
  @ResponseMessage('Recent administrative activity fetched successfully')
  getRecentActivity(@Query('limit') limit?: string) {
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    return this.dashboardService.getRecentActivity(
      Number.isNaN(parsedLimit) ? 10 : parsedLimit,
    );
  }
}
