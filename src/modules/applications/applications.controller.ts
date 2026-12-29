import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import {
  ApplicationsService,
  UploadedFileInput,
} from './applications.service';
import {
  AdminUpdateApplicationDto,
  CreateApplicationDto,
  DummyPayApplicationDto,
  QueryAdminApplicationsDto,
  SaveAcademicRecordDto,
  SaveApplicationClaimsDto,
  SaveApplicationOptionsDto,
  SaveSubjectMarksDto,
  SubmitApplicationDto,
  UpsertApplicationWindowDto,
} from './dto/applications.dto';
import {
  UpdateStudentProfileDto,
  UpsertStudentAddressesDto,
} from '../student-profiles/dto/student-profiles.dto';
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

@ApiTags('Student Applications & Windows')
@ApiBearerAuth()
@Controller()
export class ApplicationsController {
  constructor(private readonly service: ApplicationsService) {}

  // --- Windows ---
  @Get('student/application-windows')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Open application windows fetched')
  listOpenWindows() {
    return this.service.listWindows(true);
  }

  @Get('admin/application-windows')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ)
  @ResponseMessage('Application windows fetched')
  adminListWindows() {
    return this.service.listWindows(false);
  }

  @Put('admin/application-windows')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_MANAGE_WORKFLOW)
  @ResponseMessage('Application window saved')
  adminUpsertWindow(
    @Body() dto: UpsertApplicationWindowDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.upsertWindow(dto, actor, extractRequestMeta(req));
  }

  // --- Student Self-Service ---
  @Get('student/reservation-categories')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Reservation categories fetched')
  listReservationCategories() {
    return this.service.listReservationCategories();
  }

  @Get('student/notifications')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Student notifications fetched')
  listNotifications(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listOwnNotifications(actor);
  }

  @Get('student/applications')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Student applications fetched')
  listOwn(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.listOwnApplications(actor);
  }

  @Get('student/my-options-index-marks')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Applied options and index marks fetched')
  getOwnOptionsWithIndexMarks(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.getOwnOptionsWithIndexMarks(actor);
  }

  @Post('student/applications')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_CREATE_OWN)
  @ResponseMessage('Application draft created')
  createOwn(
    @Body() dto: CreateApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.createApplication(dto, actor, extractRequestMeta(req));
  }

  @Get('student/applications/:applicationPublicId')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Application fetched')
  getOwn(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getOwnApplication(publicId, actor);
  }

  @Patch('student/applications/:applicationPublicId/sections/personal')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Personal details section saved')
  savePersonal(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: UpdateStudentProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.savePersonalSection(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Patch('student/applications/:applicationPublicId/sections/address')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Address section saved')
  saveAddress(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: UpsertStudentAddressesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.saveAddressSection(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put('student/applications/:applicationPublicId/academic-record')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Qualifying examination details saved')
  saveAcademicRecord(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: SaveAcademicRecordDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.saveAcademicRecord(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put('student/applications/:applicationPublicId/subject-marks')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Subject marks validated and saved')
  saveSubjectMarks(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: SaveSubjectMarksDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.saveSubjectMarks(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Put('student/applications/:applicationPublicId/claims')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Application claims saved')
  saveClaims(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: SaveApplicationClaimsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.saveClaims(publicId, dto, actor, extractRequestMeta(req));
  }

  @Get('student/applications/:applicationPublicId/eligible-college-courses')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Eligible college courses fetched')
  getEligibleCollegeCourses(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getEligibleCollegeCourses(publicId, actor);
  }

  @Put('student/applications/:applicationPublicId/options')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_UPDATE_DRAFT_OWN)
  @ResponseMessage('Application options saved')
  saveOptions(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: SaveApplicationOptionsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.saveOptions(publicId, dto, actor, extractRequestMeta(req));
  }

  @Get('student/applications/:applicationPublicId/completeness')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Application completeness evaluated')
  getCompleteness(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getCompleteness(publicId, actor);
  }

  @Get('student/applications/:applicationPublicId/preview')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Application preview generated')
  getPreview(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getPreview(publicId, actor);
  }

  @Post('student/applications/:applicationPublicId/submit')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.APPLICATIONS_SUBMIT_OWN)
  @ResponseMessage('Application submitted successfully')
  submit(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: SubmitApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.submitApplication(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('student/applications/:applicationPublicId/payment-summary')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Application payment summary fetched')
  getPaymentSummary(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.getPaymentSummary(publicId, actor);
  }

  @Post('student/applications/:applicationPublicId/payments/dummy')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.APPLICATIONS_SUBMIT_OWN)
  @ResponseMessage('Payment completed successfully')
  completeDummyPayment(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: DummyPayApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.completeDummyPayment(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  // --- Student Documents ---
  @Get('student/applications/:applicationPublicId/documents')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  @ResponseMessage('Application documents fetched')
  listOwnDocuments(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.listDocuments(publicId, actor, false);
  }

  @Post('student/applications/:applicationPublicId/documents')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @RequirePermissions(PERMISSIONS.APPLICATIONS_DOCUMENTS_MANAGE_OWN)
  @ResponseMessage('Document uploaded securely')
  uploadOwnDocument(
    @Param('applicationPublicId') publicId: string,
    @Body('documentCode') documentCode: string,
    @UploadedFile() file: UploadedFileInput | undefined,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.uploadDocument(
      publicId,
      documentCode,
      file,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('student/applications/:applicationPublicId/documents/:documentPublicId/download')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ_OWN)
  async downloadOwnDocument(
    @Param('applicationPublicId') publicId: string,
    @Param('documentPublicId') documentPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const file = await this.service.downloadDocument(
      publicId,
      documentPublicId,
      actor,
      false,
    );
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${file.fileName}"`,
    );
    res.send(file.buffer);
  }

  @Delete('student/applications/:applicationPublicId/documents/:documentPublicId')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_DOCUMENTS_MANAGE_OWN)
  @ResponseMessage('Document removed')
  removeOwnDocument(
    @Param('applicationPublicId') publicId: string,
    @Param('documentPublicId') documentPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.removeDocument(
      publicId,
      documentPublicId,
      actor,
      extractRequestMeta(req),
    );
  }

  // --- Admin Monitoring ---
  @Get('admin/applications')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ)
  @ResponseMessage('Applications fetched')
  async adminList(
    @Query() query: QueryAdminApplicationsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    return this.service.adminListApplications(query, ctx?.admissionTypeId);
  }

  @Get('admin/applications/export')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_EXPORT)
  async adminExport(
    @Query() query: QueryAdminApplicationsDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
    @Res() res: Response,
  ) {
    const ctx = await resolveAdmissionContextFromRequest(req, actor);
    const csv = await this.service.adminExportCsv(
      query,
      actor,
      extractRequestMeta(req),
      ctx?.admissionTypeId,
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="applications-export.csv"',
    );
    res.send(csv);
  }

  @Get('admin/applications/available-college-courses')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_MANAGE_WORKFLOW)
  @ResponseMessage('Available college-course options fetched')
  adminListAvailableCollegeCourses() {
    return this.service.adminListAvailableCollegeCourses();
  }

  @Get('admin/applications/:applicationPublicId')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_READ)
  @ResponseMessage('Application details fetched')
  adminGetOne(@Param('applicationPublicId') publicId: string) {
    return this.service.adminGetApplication(publicId);
  }

  @Patch('admin/applications/:applicationPublicId')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_MANAGE_WORKFLOW)
  @ResponseMessage('Application updated by administrator')
  adminUpdateOne(
    @Param('applicationPublicId') publicId: string,
    @Body() dto: AdminUpdateApplicationDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() req: RequestWithContext,
  ) {
    return this.service.adminUpdateApplication(
      publicId,
      dto,
      actor,
      extractRequestMeta(req),
    );
  }

  @Get('admin/applications/:applicationPublicId/documents')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_VIEW_DOCUMENTS)
  @ResponseMessage('Application documents fetched')
  adminListDocs(
    @Param('applicationPublicId') publicId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.listDocuments(publicId, actor, true);
  }

  @Get('admin/applications/:applicationPublicId/documents/:documentPublicId/download')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_VIEW_DOCUMENTS)
  async adminDownloadDoc(
    @Param('applicationPublicId') publicId: string,
    @Param('documentPublicId') documentPublicId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const file = await this.service.downloadDocument(
      publicId,
      documentPublicId,
      actor,
      true,
    );
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${file.fileName}"`,
    );
    res.send(file.buffer);
  }

  @Get('admin/applications/:applicationPublicId/status-history')
  @RequirePermissions(PERMISSIONS.APPLICATIONS_VIEW_AUDIT)
  @ResponseMessage('Application status history fetched')
  adminStatusHistory(@Param('applicationPublicId') publicId: string) {
    return this.service.adminGetStatusHistory(publicId);
  }
}
