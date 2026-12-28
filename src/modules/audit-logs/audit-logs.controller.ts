import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditLogsService } from './audit-logs.service';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import {
  RequirePermissions,
  ResponseMessage,
} from '../../common/decorators/metadata.decorators';
import { PERMISSIONS } from '../../common/constants/permissions.constant';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AUDIT_LOGS_READ)
  @ResponseMessage('Audit logs fetched successfully')
  findAll(@Query() query: QueryAuditLogsDto) {
    return this.auditLogsService.findAll(query);
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.AUDIT_LOGS_READ)
  @ResponseMessage('Audit log fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.auditLogsService.findOne(publicId);
  }
}
