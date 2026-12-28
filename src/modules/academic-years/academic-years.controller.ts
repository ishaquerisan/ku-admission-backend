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
import { AcademicYearsService } from './academic-years.service';
import {
  CreateAcademicYearDto,
  QueryAcademicYearsDto,
  UpdateAcademicYearDto,
} from './dto/academic-years.dto';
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

@ApiTags('Academic Years')
@ApiBearerAuth()
@Controller('academic-years')
export class AcademicYearsController {
  constructor(private readonly academicYearsService: AcademicYearsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_READ)
  @ResponseMessage('Academic years fetched successfully')
  findAll(@Query() query: QueryAcademicYearsDto) {
    return this.academicYearsService.findAll(query);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_CREATE)
  @ResponseMessage('Academic year created successfully')
  create(
    @Body() dto: CreateAcademicYearDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.academicYearsService.create(
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_READ)
  @ResponseMessage('Academic year fetched successfully')
  findOne(@Param('publicId') publicId: string) {
    return this.academicYearsService.findOne(publicId);
  }

  @Patch(':publicId')
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_UPDATE)
  @ResponseMessage('Academic year updated successfully')
  update(
    @Param('publicId') publicId: string,
    @Body() dto: UpdateAcademicYearDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.academicYearsService.update(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/activate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_ACTIVATE)
  @ResponseMessage('Academic year activated successfully')
  activate(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.academicYearsService.activate(
      publicId,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/close')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_UPDATE)
  @ResponseMessage('Academic year closed successfully')
  close(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.academicYearsService.close(
      publicId,
      actor,
      extractRequestMeta(req),
    );
  }

  @Post(':publicId/archive')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.ACADEMIC_YEARS_UPDATE)
  @ResponseMessage('Academic year archived successfully')
  archive(
    @Param('publicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.academicYearsService.archive(
      publicId,
      actor,
      extractRequestMeta(req),
    );
  }
}
