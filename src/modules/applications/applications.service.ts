import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, QueryTypes, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import * as crypto from 'crypto';
import {
  Application,
  ApplicationPaymentStatus,
  ApplicationStatus,
} from './models/application.model';
import {
  ApplicationWindowConfig,
  ApplicationWindowStatus,
} from './models/application-window-config.model';
import { ApplicationAcademicRecord } from './models/application-academic-record.model';
import { ApplicationSubjectMark } from './models/application-subject-mark.model';
import {
  ApplicationClaim,
  ApplicationClaimStatus,
} from './models/application-claim.model';
import {
  ApplicationDocument,
  ApplicationDocumentStatus,
} from './models/application-document.model';
import { ApplicationDeclaration } from './models/application-declaration.model';
import { ApplicationStatusHistory } from './models/application-status-history.model';
import { StudentNotification } from './models/student-notification.model';
import { ReservationCategory } from './models/reservation-category.model';
import { ApplicationOptionPreference } from './models/application-option-preference.model';
import {
  ApplicationPayment,
  PaymentGatewayMode,
  PaymentMethodType,
  PaymentTransactionStatus,
} from './models/application-payment.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College, CollegeStatus } from '../colleges/models/college.model';
import { Course, CourseStatus } from '../courses/models/course.model';
import { ApplicationCourseEvaluation } from '../eligibility-index/models/application-course-evaluation.model';
import { CourseEligibilityRulesService } from '../eligibility-index/course-eligibility-rules.service';
import { CourseIndexRulesService } from '../eligibility-index/course-index-rules.service';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { StudentAddress } from '../student-profiles/models/student-address.model';
import { User } from '../users/models/user.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import {
  BoardStatus,
  EducationBoard,
} from '../education-boards/models/education-board.model';
import {
  ExaminationScheme,
  ExaminationSchemeStatus,
  SchemeApprovalStatus,
} from '../education-boards/models/examination-scheme.model';
import {
  BoardStream,
  MappingStatus,
} from '../board-stream-mappings/models/board-stream.model';
import {
  BoardStreamSubject,
  MarksStructureType,
} from '../board-stream-mappings/models/board-stream-subject.model';
import { AcademicStream } from '../academic-streams/models/academic-stream.model';
import { AcademicSubject } from '../subjects/models/academic-subject.model';
import { PrivateStorageService } from '../uploads/private-storage.service';
import { ApplicationsCompletenessService } from './applications-completeness.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';
import { assertPortalControlEnabled } from '../../common/utils/portal-controls.util';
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
import { StudentProfilesService } from '../student-profiles/student-profiles.service';

export interface UploadedFileInput {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

const ALLOWED_CLAIM_CODES = new Set([
  'OPEN',
  'SEBC',
  'SC',
  'ST',
  'EWS',
  'ETB',
  'MU',
  'LC',
  'OBX',
  'OBH',
  'OBC_NCL',
  'OEC',
  'NCC',
  'NSS',
  'SCOUTS_GUIDES',
  'SPC',
  'EX_SERVICEMEN',
  'SPORTS',
  'ARTS',
  'LOCALITY',
  'PWD',
]);

const ALLOWED_DOCUMENT_CODES = new Set(['PHOTO', 'SIGNATURE']);

const DEFAULT_DECLARATION_TEXT =
  'I hereby declare that all particulars furnished in this FYUGP admission application are true, complete, and correct to the best of my knowledge. I understand that all claimed reservation/weightage categories and academic marks are subject to institutional verification and that admission is governed by Kannur University regulations for the applicable academic year.';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectModel(Application) private readonly appModel: typeof Application,
    @InjectModel(ApplicationWindowConfig)
    private readonly windowModel: typeof ApplicationWindowConfig,
    @InjectModel(ApplicationAcademicRecord)
    private readonly academicRecordModel: typeof ApplicationAcademicRecord,
    @InjectModel(ApplicationSubjectMark)
    private readonly subjectMarkModel: typeof ApplicationSubjectMark,
    @InjectModel(ApplicationClaim)
    private readonly claimModel: typeof ApplicationClaim,
    @InjectModel(ApplicationDocument)
    private readonly documentModel: typeof ApplicationDocument,
    @InjectModel(ApplicationDeclaration)
    private readonly declarationModel: typeof ApplicationDeclaration,
    @InjectModel(ApplicationStatusHistory)
    private readonly historyModel: typeof ApplicationStatusHistory,
    @InjectModel(StudentNotification)
    private readonly notificationModel: typeof StudentNotification,
    @InjectModel(StudentProfile)
    private readonly studentProfileModel: typeof StudentProfile,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(EducationBoard)
    private readonly boardModel: typeof EducationBoard,
    @InjectModel(ExaminationScheme)
    private readonly schemeModel: typeof ExaminationScheme,
    @InjectModel(BoardStream)
    private readonly boardStreamModel: typeof BoardStream,
    @InjectModel(BoardStreamSubject)
    private readonly bssModel: typeof BoardStreamSubject,
    @InjectModel(AcademicStream)
    private readonly academicStreamModel: typeof AcademicStream,
    @InjectModel(ReservationCategory)
    private readonly reservationCategoryModel: typeof ReservationCategory,
    @InjectModel(ApplicationOptionPreference)
    private readonly optionPreferenceModel: typeof ApplicationOptionPreference,
    @InjectModel(ApplicationPayment)
    private readonly paymentModel: typeof ApplicationPayment,
    @InjectModel(CollegeCourse)
    private readonly collegeCourseModel: typeof CollegeCourse,
    @InjectModel(ApplicationCourseEvaluation)
    private readonly evaluationModel: typeof ApplicationCourseEvaluation,
    private readonly courseEligibilityRulesService: CourseEligibilityRulesService,
    private readonly courseIndexRulesService: CourseIndexRulesService,
    private readonly studentProfilesService: StudentProfilesService,
    private readonly completenessService: ApplicationsCompletenessService,
    private readonly storageService: PrivateStorageService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  // --- Application Window Config ---
  async listWindows(onlyOpen = false) {
    const where: WhereOptions = {};
    if (onlyOpen) {
      const now = new Date();
      where.status = ApplicationWindowStatus.OPEN;
      where.allowNewApplications = true;
      where.opensAt = { [Op.lte]: now };
      where.closesAt = { [Op.gte]: now };
    }
    const rows = await this.windowModel.findAll({
      where,
      include: [AcademicYear],
      order: [['opensAt', 'DESC']],
    });
    return rows.map((w) => this.serializeWindow(w));
  }

  async upsertWindow(
    dto: UpsertApplicationWindowDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const year = await this.academicYearModel.findOne({
      where: { publicId: dto.academicYearPublicId },
    });
    if (!year) throw new BadRequestException('Academic year not found.');

    const opensAt = new Date(dto.opensAt);
    const closesAt = new Date(dto.closesAt);
    if (opensAt >= closesAt) {
      throw new BadRequestException('Window opensAt must be before closesAt.');
    }

    const routeCode = dto.applicationRouteCode.trim().toUpperCase();
    let window = await this.windowModel.findOne({
      where: { academicYearId: year.id, applicationRouteCode: routeCode },
    });

    if (window) {
      window.routeName = dto.routeName.trim();
      window.opensAt = opensAt;
      window.closesAt = closesAt;
      window.lateSubmissionClosesAt = dto.lateSubmissionClosesAt
        ? new Date(dto.lateSubmissionClosesAt)
        : null;
      window.status = dto.status;
      if (dto.allowNewApplications !== undefined) {
        window.allowNewApplications = dto.allowNewApplications;
      }
      if (dto.allowDraftEditsAfterClose !== undefined) {
        window.allowDraftEditsAfterClose = dto.allowDraftEditsAfterClose;
      }
      if (dto.allowSubmissionsAfterClose !== undefined) {
        window.allowSubmissionsAfterClose = dto.allowSubmissionsAfterClose;
      }
      if (dto.paymentRequired !== undefined) {
        window.paymentRequired = dto.paymentRequired;
      }
      if (dto.declarationVersion) window.declarationVersion = dto.declarationVersion;
      if (dto.declarationText) window.declarationText = dto.declarationText;
      window.configurationVersion += 1;
      if (dto.status === ApplicationWindowStatus.OPEN && !window.publishedAt) {
        window.publishedAt = new Date();
      }
      window.updatedBy = actor.id;
      await window.save();
    } else {
      window = await this.windowModel.create({
        academicYearId: year.id,
        applicationRouteCode: routeCode,
        routeName: dto.routeName.trim(),
        opensAt,
        closesAt,
        lateSubmissionClosesAt: dto.lateSubmissionClosesAt
          ? new Date(dto.lateSubmissionClosesAt)
          : null,
        status: dto.status,
        allowNewApplications: dto.allowNewApplications ?? true,
        allowDraftEditsAfterClose: dto.allowDraftEditsAfterClose ?? false,
        allowSubmissionsAfterClose: dto.allowSubmissionsAfterClose ?? false,
        paymentRequired: dto.paymentRequired ?? true,
        declarationVersion: dto.declarationVersion ?? 'v1.0',
        declarationText: dto.declarationText?.trim() || DEFAULT_DECLARATION_TEXT,
        publishedAt: dto.status === ApplicationWindowStatus.OPEN ? new Date() : null,
        createdBy: actor.id,
        updatedBy: actor.id,
      } as ApplicationWindowConfig);
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_WINDOW_UPSERT',
      module: 'applications',
      resourceType: 'application_window_config',
      resourcePublicId: window.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { academicYear: year.code, routeCode, status: window.status },
      meta,
    });

    const loaded = await this.windowModel.findByPk(window.id, {
      include: [AcademicYear],
    });
    return this.serializeWindow(loaded!);
  }

  // --- Student Application Lifecycle ---
  async listOwnApplications(actor: AuthenticatedUser) {
    const profile = await this.studentProfileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) return [];

    const apps = await this.appModel.findAll({
      where: { studentProfileId: profile.id },
      include: [AcademicYear],
      order: [['createdAt', 'DESC']],
    });

    return apps.map((a) => this.serializeApplicationSummary(a));
  }

  async getOwnOptionsWithIndexMarks(actor: AuthenticatedUser) {
    const profile = await this.studentProfileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) return [];

    const apps = await this.appModel.findAll({
      where: { studentProfileId: profile.id },
      include: [
        AcademicYear,
        {
          model: ApplicationOptionPreference,
          include: [
            {
              model: CollegeCourse,
              include: [College, Course],
            },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    if (apps.length === 0) return [];

    const appIds = apps.map((a) => a.id);
    const evaluations = await this.evaluationModel.findAll({
      where: {
        applicationId: { [Op.in]: appIds },
        isCurrent: true,
      },
    });
    const evalByAppAndCourse = new Map<string, ApplicationCourseEvaluation>();
    for (const ev of evaluations) {
      evalByAppAndCourse.set(`${ev.applicationId}:${ev.courseId}`, ev);
    }

    const previewCache = new Map<
      string,
      {
        baseIndexMark: number | null;
        totalWeightage: number;
        attemptDeduction: number;
        finalIndexMark: number | null;
      } | null
    >();

    const results = [];
    for (const app of apps) {
      const sortedPrefs = [...(app.optionPreferences || [])].sort(
        (a, b) => a.priorityOrder - b.priorityOrder,
      );

      const options = [];
      for (const pref of sortedPrefs) {
        const cc = pref.collegeCourse;
        const course = cc?.course ?? null;
        const college = cc?.college ?? null;
        if (!cc || !course || !college) continue;

        const officialEval = evalByAppAndCourse.get(`${app.id}:${course.id}`);
        if (officialEval) {
          options.push({
            publicId: pref.publicId,
            priorityOrder: pref.priorityOrder,
            collegeCoursePublicId: cc.publicId,
            college: {
              publicId: college.publicId,
              collegeCode: college.collegeCode,
              name: college.name,
              district: college.district,
            },
            course: {
              publicId: course.publicId,
              programmeCode: course.programmeCode,
              programmeName: course.programmeName,
              programmeLevel: course.programmeLevel,
            },
            indexSource: 'OFFICIAL' as const,
            eligibilityStatus: officialEval.eligibilityStatus,
            calculationStatus: officialEval.calculationStatus,
            baseIndexMark:
              officialEval.baseIndexMark !== null
                ? Number(officialEval.baseIndexMark)
                : null,
            totalWeightage: Number(officialEval.totalWeightage ?? 0),
            attemptDeduction: Number(officialEval.attemptDeduction ?? 0),
            finalIndexMark:
              officialEval.finalRankingMark !== null
                ? Number(officialEval.finalRankingMark)
                : null,
          });
          continue;
        }

        const cacheKey = `${app.publicId}:${course.publicId}`;
        if (!previewCache.has(cacheKey)) {
          try {
            const preview = await this.courseIndexRulesService.previewForStudent(
              {
                applicationPublicId: app.publicId,
                coursePublicId: course.publicId,
              },
              actor,
            );
            previewCache.set(cacheKey, {
              baseIndexMark:
                preview.baseCalculation?.value !== undefined
                  ? Number(preview.baseCalculation.value)
                  : null,
              totalWeightage: Number(preview.weightage?.total ?? 0),
              attemptDeduction: Number(preview.attemptDeduction?.deduction ?? 0),
              finalIndexMark:
                preview.finalIndexMark !== null && preview.finalIndexMark !== undefined
                  ? Number(preview.finalIndexMark)
                  : null,
            });
          } catch {
            previewCache.set(cacheKey, null);
          }
        }

        const cachedPreview = previewCache.get(cacheKey);
        options.push({
          publicId: pref.publicId,
          priorityOrder: pref.priorityOrder,
          collegeCoursePublicId: cc.publicId,
          college: {
            publicId: college.publicId,
            collegeCode: college.collegeCode,
            name: college.name,
            district: college.district,
          },
          course: {
            publicId: course.publicId,
            programmeCode: course.programmeCode,
            programmeName: course.programmeName,
            programmeLevel: course.programmeLevel,
          },
          indexSource: cachedPreview ? ('PROVISIONAL' as const) : ('PENDING' as const),
          eligibilityStatus: 'ELIGIBLE',
          calculationStatus: cachedPreview ? 'PREVIEW' : 'PENDING',
          baseIndexMark: cachedPreview?.baseIndexMark ?? null,
          totalWeightage: cachedPreview?.totalWeightage ?? 0,
          attemptDeduction: cachedPreview?.attemptDeduction ?? 0,
          finalIndexMark: cachedPreview?.finalIndexMark ?? null,
        });
      }

      results.push({
        applicationPublicId: app.publicId,
        applicationNumber: app.applicationNumber,
        applicationRouteCode: app.applicationRouteCode,
        status: app.status,
        paymentStatus: app.paymentStatus,
        academicYear: app.academicYear
          ? {
              publicId: app.academicYear.publicId,
              code: app.academicYear.code,
              name: app.academicYear.name,
            }
          : null,
        options,
      });
    }

    return results;
  }

  async listReservationCategories() {
    const mainCategories = await this.reservationCategoryModel.findAll({
      where: { parentId: null, isActive: true },
      include: [
        {
          model: ReservationCategory,
          as: 'subcategories',
          where: { isActive: true },
          required: false,
        },
      ],
      order: [
        ['displayOrder', 'ASC'],
        ['name', 'ASC'],
        [{ model: ReservationCategory, as: 'subcategories' }, 'displayOrder', 'ASC'],
      ],
    });

    return mainCategories.map((cat) => ({
      publicId: cat.publicId,
      code: cat.code,
      name: cat.name,
      rankListName: cat.rankListName,
      subcategories: (cat.subcategories || []).map((sub) => ({
        publicId: sub.publicId,
        code: sub.code,
        name: sub.name,
        rankListName: sub.rankListName,
      })),
    }));
  }

  async listOwnNotifications(actor: AuthenticatedUser) {
    const rows = await this.notificationModel.findAll({
      where: { userId: actor.id },
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    return rows.map((n) => ({
      publicId: n.publicId,
      eventCode: n.eventCode,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
    }));
  }

  async createApplication(
    dto: CreateApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const profile = await this.studentProfileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      throw new BadRequestException('Student profile not initialized.');
    }

    const year = await this.academicYearModel.findOne({
      where: { publicId: dto.academicYearPublicId },
    });
    if (!year) throw new BadRequestException('Academic year not found.');

    const routeCode = dto.applicationRouteCode.trim().toUpperCase();
    const variantCode = (dto.applicationVariantCode || 'PRIMARY').trim().toUpperCase();

    const window = await this.windowModel.findOne({
      where: { academicYearId: year.id, applicationRouteCode: routeCode },
    });
    this.assertWindowAllowsCreation(window);

    const existing = await this.appModel.findOne({
      where: {
        studentProfileId: profile.id,
        academicYearId: year.id,
        applicationRouteCode: routeCode,
        applicationVariantCode: variantCode,
      },
    });
    if (existing) {
      throw new ConflictException({
        code: 'APPLICATION_ALREADY_EXISTS',
        message: 'An application for this academic year and route already exists.',
      });
    }

    const appNumber = this.generateApplicationNumber(year.code);

    const created = await this.sequelize.transaction(async (transaction) => {
      const app = await this.appModel.create(
        {
          applicationNumber: appNumber,
          studentProfileId: profile.id,
          academicYearId: year.id,
          applicationRouteCode: routeCode,
          applicationVariantCode: variantCode,
          status: ApplicationStatus.DRAFT,
          paymentStatus: window?.paymentRequired
            ? ApplicationPaymentStatus.PENDING
            : ApplicationPaymentStatus.NOT_REQUIRED,
          currentStep: 'personal',
          completionPercentage: 0,
          version: 1,
          createdBy: actor.id,
          updatedBy: actor.id,
        } as Application,
        { transaction },
      );

      await this.historyModel.create(
        {
          applicationId: app.id,
          fromStatus: null,
          toStatus: ApplicationStatus.DRAFT,
          reasonCode: 'APPLICATION_CREATED',
          safeNote: `Application draft created for ${year.code} (${routeCode})`,
          changedByUserId: actor.id,
          correlationId: meta.requestId,
        } as ApplicationStatusHistory,
        { transaction },
      );

      await this.notificationModel.create(
        {
          userId: actor.id,
          applicationId: app.id,
          eventCode: 'APPLICATION_DRAFT_CREATED',
          title: `Application ${appNumber} Started`,
          message: `Your FYUGP admission application draft (${appNumber}) for ${year.name} has been created.`,
        } as StudentNotification,
        { transaction },
      );

      return app;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_CREATE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: created.applicationNumber,
        academicYear: year.code,
        routeCode,
      },
      meta,
    });

    return this.getOwnApplication(created.publicId, actor);
  }

  async getOwnApplication(publicId: string, actor: AuthenticatedUser) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    const completeness = this.completenessService.evaluate(app);
    return this.serializeFullApplication(app, completeness);
  }

  async savePersonalSection(
    publicId: string,
    dto: UpdateStudentProfileDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    await assertPortalControlEnabled(
      'student_profile_edit_allowed',
      'Student application editing is currently closed by the University.',
      actor,
    );
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app);

    await this.studentProfilesService.updateOwnProfile(actor, dto, meta);
    await this.bumpStepAndCompleteness(app, 'address', actor.id);

    return this.getOwnApplication(publicId, actor);
  }

  async saveAddressSection(
    publicId: string,
    dto: UpsertStudentAddressesDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    await assertPortalControlEnabled(
      'student_profile_edit_allowed',
      'Student application editing is currently closed by the University.',
      actor,
    );
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app);

    await this.studentProfilesService.upsertOwnAddresses(actor, dto, meta);
    await this.bumpStepAndCompleteness(app, 'qualifying_exam', actor.id);

    return this.getOwnApplication(publicId, actor);
  }

  async saveAcademicRecord(
    publicId: string,
    dto: SaveAcademicRecordDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    await assertPortalControlEnabled(
      'student_profile_edit_allowed',
      'Student application editing is currently closed by the University.',
      actor,
    );
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app, dto.expectedVersion);

    const board = await this.boardModel.findOne({
      where: {
        publicId: dto.boardPublicId,
        status: BoardStatus.ACTIVE,
        isRecognisedForAdmission: true,
      },
    });
    if (!board) {
      throw new BadRequestException({
        code: 'INVALID_BOARD_SCHEME_STREAM',
        message: 'Selected education board is not active or recognised for admission.',
      });
    }

    let scheme: ExaminationScheme | null = null;
    let boardStream: BoardStream | null = null;
    let selectedAcademicStream: AcademicStream | null = null;

    if (dto.schemePublicId?.trim()) {
      scheme = await this.schemeModel.findOne({
        where: {
          publicId: dto.schemePublicId.trim(),
          educationBoardId: board.id,
          status: ExaminationSchemeStatus.ACTIVE,
          approvalStatus: SchemeApprovalStatus.APPROVED,
        },
      });
      if (!scheme) {
        throw new BadRequestException({
          code: 'INVALID_BOARD_SCHEME_STREAM',
          message: 'Selected examination scheme is not active and approved for this board.',
        });
      }
      if (dto.boardStreamPublicId) {
        boardStream = await this.boardStreamModel.findOne({
          where: {
            publicId: dto.boardStreamPublicId,
            examinationSchemeId: scheme.id,
            status: MappingStatus.ACTIVE,
          },
          include: [AcademicStream],
        });
        if (!boardStream) {
          selectedAcademicStream = await this.academicStreamModel.findOne({
            where: { publicId: dto.boardStreamPublicId, isActive: true },
          });
          if (!selectedAcademicStream) {
            throw new BadRequestException({
              code: 'INVALID_BOARD_SCHEME_STREAM',
              message: 'Selected stream is not valid for this examination scheme.',
            });
          }
        }
      }
    } else if (dto.boardStreamPublicId) {
      boardStream = await this.boardStreamModel.findOne({
        where: {
          publicId: dto.boardStreamPublicId,
          status: MappingStatus.ACTIVE,
        },
        include: [
          AcademicStream,
          {
            model: ExaminationScheme,
            where: {
              educationBoardId: board.id,
              status: ExaminationSchemeStatus.ACTIVE,
              approvalStatus: SchemeApprovalStatus.APPROVED,
            },
            required: true,
          },
        ],
      });
      if (boardStream) {
        scheme = boardStream.scheme;
      } else {
        selectedAcademicStream = await this.academicStreamModel.findOne({
          where: { publicId: dto.boardStreamPublicId, isActive: true },
        });
        if (!selectedAcademicStream) {
          throw new BadRequestException({
            code: 'INVALID_BOARD_SCHEME_STREAM',
            message: 'Selected academic stream was not found.',
          });
        }
        // Automatically link to an active BoardStream for (board, academicStream) if one exists
        const matchedBoardStream = await this.boardStreamModel.findOne({
          where: {
            academicStreamId: selectedAcademicStream.id,
            status: MappingStatus.ACTIVE,
          },
          include: [
            AcademicStream,
            {
              model: ExaminationScheme,
              where: {
                educationBoardId: board.id,
                status: ExaminationSchemeStatus.ACTIVE,
                approvalStatus: SchemeApprovalStatus.APPROVED,
              },
              required: true,
            },
          ],
          order: [['id', 'DESC']],
        });
        if (matchedBoardStream) {
          boardStream = matchedBoardStream;
          scheme = matchedBoardStream.scheme;
        }
      }
    }

    if (!scheme) {
      scheme =
        (await this.schemeModel.findOne({
          where: {
            educationBoardId: board.id,
            status: ExaminationSchemeStatus.ACTIVE,
            approvalStatus: SchemeApprovalStatus.APPROVED,
          },
          order: [['versionNumber', 'DESC']],
        })) ||
        (await this.schemeModel.findOne({
          where: { educationBoardId: board.id },
          order: [['versionNumber', 'DESC']],
        }));

      if (!scheme) {
        scheme = await this.schemeModel.create({
          educationBoardId: board.id,
          schemeCode: `${board.boardCode}_DEFAULT`,
          schemeName: `${board.boardName} Default Scheme`,
          examinationType: dto.qualifyingExamName.trim() || 'Higher Secondary (Plus Two)',
          examYearFrom: Math.min(dto.passingYear || 2020, 2020),
          effectiveFrom: '2020-01-01',
          versionNumber: 1,
          status: ExaminationSchemeStatus.ACTIVE,
          approvalStatus: SchemeApprovalStatus.APPROVED,
          approvedAt: new Date(),
        } as ExaminationScheme);
      }
    }

    const resolvedAcademicStreamId =
      boardStream?.academicStreamId ?? selectedAcademicStream?.id ?? null;

    const snapshot = {
      boardCode: board.boardCode,
      boardName: board.boardName,
      schemeCode: scheme.schemeCode,
      schemeName: scheme.schemeName,
      schemeVersion: scheme.versionNumber,
      streamName:
        boardStream?.boardStreamName ||
        boardStream?.stream?.streamName ||
        selectedAcademicStream?.streamName ||
        null,
    };

    await this.sequelize.transaction(async (transaction) => {
      const existing = await this.academicRecordModel.findOne({
        where: { applicationId: app.id },
        transaction,
      });

      const schemeChanged =
        existing &&
        (existing.examinationSchemeId !== scheme.id ||
          existing.boardStreamId !== (boardStream?.id ?? null));

      if (existing) {
        if (schemeChanged) {
          await this.subjectMarkModel.destroy({
            where: { applicationAcademicRecordId: existing.id },
            transaction,
          });
        }
        existing.educationBoardId = board.id;
        existing.examinationSchemeId = scheme.id;
        existing.boardStreamId = boardStream?.id ?? null;
        existing.academicStreamId = resolvedAcademicStreamId;
        existing.qualifyingExamName = dto.qualifyingExamName.trim();
        existing.registerNumber = dto.registerNumber.trim();
        existing.passingYear = dto.passingYear;
        existing.resultStatus = dto.resultStatus;
        existing.institutionName = dto.institutionName?.trim() || null;
        existing.institutionDistrict = dto.institutionDistrict?.trim() || null;
        existing.attemptCount = dto.attemptCount ?? 1;
        existing.isBettermentExam = dto.isBettermentExam ?? false;
        existing.gradeOrResult = dto.gradeOrResult?.trim() || null;
        existing.configurationSnapshot = snapshot;
        await existing.save({ transaction });
      } else {
        await this.academicRecordModel.create(
          {
            applicationId: app.id,
            educationBoardId: board.id,
            examinationSchemeId: scheme.id,
            boardStreamId: boardStream?.id ?? null,
            academicStreamId: resolvedAcademicStreamId,
            qualifyingExamName: dto.qualifyingExamName.trim(),
            registerNumber: dto.registerNumber.trim(),
            passingYear: dto.passingYear,
            resultStatus: dto.resultStatus,
            institutionName: dto.institutionName?.trim() || null,
            institutionDistrict: dto.institutionDistrict?.trim() || null,
            attemptCount: dto.attemptCount ?? 1,
            isBettermentExam: dto.isBettermentExam ?? false,
            gradeOrResult: dto.gradeOrResult?.trim() || null,
            configurationSnapshot: snapshot,
          } as unknown as ApplicationAcademicRecord,
          { transaction },
        );
      }
    });

    await this.bumpStepAndCompleteness(app, 'subject_marks', actor.id);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_ACADEMIC_RECORD_SAVE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { boardCode: board.boardCode, schemeCode: scheme.schemeCode },
      meta,
    });

    return this.getOwnApplication(publicId, actor);
  }

  async saveSubjectMarks(
    publicId: string,
    dto: SaveSubjectMarksDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app, dto.expectedVersion);

    if (!app.academicRecord || !app.academicRecord.boardStreamId) {
      throw new BadRequestException(
        'Save qualifying examination board, scheme, and stream before entering subject marks.',
      );
    }

    const allowedMappings = await this.bssModel.findAll({
      where: {
        boardStreamId: app.academicRecord.boardStreamId,
        status: MappingStatus.ACTIVE,
      },
      include: [AcademicSubject],
    });
    const mappingMap = new Map(allowedMappings.map((m) => [m.publicId, m]));

    const seenIds = new Set<string>();
    const validatedRows: Array<{
      mapping: BoardStreamSubject;
      theoryObtained: number | null;
      practicalObtained: number | null;
      internalObtained: number | null;
      obtainedMarks: number | null;
      gradeValue: string | null;
    }> = [];

    for (const entry of dto.marks) {
      if (seenIds.has(entry.boardStreamSubjectPublicId)) {
        throw new BadRequestException('Duplicate subject entry is not permitted.');
      }
      seenIds.add(entry.boardStreamSubjectPublicId);

      const mapping = mappingMap.get(entry.boardStreamSubjectPublicId);
      if (!mapping) {
        throw new BadRequestException({
          code: 'SUBJECT_NOT_ALLOWED_FOR_SCHEME',
          message:
            'One or more submitted subjects do not belong to the selected board/scheme/stream.',
        });
      }

      const validated = this.validateSubjectMarkAgainstMapping(entry, mapping);
      validatedRows.push({ mapping, ...validated });
    }

    let totalObtainedSum = 0;
    let totalMaxSum = 0;
    for (const row of validatedRows) {
      totalMaxSum += row.mapping.totalMaxMarks;
      if (row.obtainedMarks !== null) {
        totalObtainedSum += row.obtainedMarks;
      }
    }

    await this.sequelize.transaction(async (transaction) => {
      await this.subjectMarkModel.destroy({
        where: { applicationAcademicRecordId: app.academicRecord!.id },
        transaction,
      });

      if (validatedRows.length > 0) {
        await this.subjectMarkModel.bulkCreate(
          validatedRows.map(({ mapping, theoryObtained, practicalObtained, internalObtained, obtainedMarks, gradeValue }) => {
            const effectiveIsLang =
              mapping.isLanguageOverride !== null
                ? mapping.isLanguageOverride
                : mapping.subject.isLanguage;
            const effectiveLangType = effectiveIsLang
              ? (mapping.languageTypeOverride ?? mapping.subject.languageType)
              : null;

            return {
              applicationAcademicRecordId: app.academicRecord!.id,
              academicSubjectId: mapping.academicSubjectId,
              boardStreamSubjectId: mapping.id,
              subjectCodeSnapshot: mapping.boardSubjectCode,
              subjectNameSnapshot: mapping.boardSubjectName,
              isLanguageSnapshot: effectiveIsLang,
              languageTypeSnapshot: effectiveLangType,
              marksStructureSnapshot: mapping.marksStructureType,
              theoryMaxSnapshot: mapping.theoryMaxMarks,
              practicalMaxSnapshot: mapping.practicalMaxMarks,
              internalMaxSnapshot: mapping.internalMaxMarks,
              maximumMarksSnapshot: mapping.totalMaxMarks,
              theoryObtained: theoryObtained !== null ? theoryObtained.toFixed(2) : null,
              practicalObtained: practicalObtained !== null ? practicalObtained.toFixed(2) : null,
              internalObtained: internalObtained !== null ? internalObtained.toFixed(2) : null,
              obtainedMarks: obtainedMarks !== null ? obtainedMarks.toFixed(2) : null,
              gradeValue,
              isOptional: mapping.isOptional,
            } as ApplicationSubjectMark;
          }),
          { transaction },
        );
      }

      app.academicRecord!.totalObtainedMarks = totalObtainedSum.toFixed(2);
      app.academicRecord!.totalMaximumMarks = totalMaxSum.toFixed(2);
      await app.academicRecord!.save({ transaction });
    });

    await this.bumpStepAndCompleteness(app, 'claims', actor.id);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_SUBJECT_MARKS_SAVE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { subjectCount: validatedRows.length, totalMaxSum },
      meta,
    });

    return this.getOwnApplication(publicId, actor);
  }

  validateSubjectMarkAgainstMapping(
    entry: {
      theoryObtained?: number | null;
      practicalObtained?: number | null;
      internalObtained?: number | null;
      obtainedMarks?: number | null;
      gradeValue?: string | null;
    },
    mapping: Pick<
      BoardStreamSubject,
      | 'boardSubjectName'
      | 'marksStructureType'
      | 'theoryMaxMarks'
      | 'practicalMaxMarks'
      | 'internalMaxMarks'
      | 'totalMaxMarks'
    >,
  ) {
    const theory = entry.theoryObtained ?? null;
    const practical = entry.practicalObtained ?? null;
    const internal = entry.internalObtained ?? null;
    let total = entry.obtainedMarks ?? null;

    if (
      mapping.marksStructureType === MarksStructureType.THEORY_PRACTICAL ||
      mapping.marksStructureType === MarksStructureType.THEORY_PRACTICAL_INTERNAL
    ) {
      if (theory !== null && mapping.theoryMaxMarks !== null && (theory < 0 || theory > mapping.theoryMaxMarks)) {
        throw new BadRequestException({
          code: 'OBTAINED_MARKS_OUT_OF_RANGE',
          message: `Theory marks for ${mapping.boardSubjectName} must be between 0 and ${mapping.theoryMaxMarks}.`,
        });
      }
      if (practical !== null && mapping.practicalMaxMarks !== null && (practical < 0 || practical > mapping.practicalMaxMarks)) {
        throw new BadRequestException({
          code: 'OBTAINED_MARKS_OUT_OF_RANGE',
          message: `Practical marks for ${mapping.boardSubjectName} must be between 0 and ${mapping.practicalMaxMarks}.`,
        });
      }
      if (internal !== null && mapping.internalMaxMarks !== null && (internal < 0 || internal > mapping.internalMaxMarks)) {
        throw new BadRequestException({
          code: 'OBTAINED_MARKS_OUT_OF_RANGE',
          message: `Internal marks for ${mapping.boardSubjectName} must be between 0 and ${mapping.internalMaxMarks}.`,
        });
      }
      if (theory !== null || practical !== null || internal !== null) {
        total = (theory ?? 0) + (practical ?? 0) + (internal ?? 0);
      }
    }

    if (total !== null && (total < 0 || total > mapping.totalMaxMarks)) {
      throw new BadRequestException({
        code: 'OBTAINED_MARKS_OUT_OF_RANGE',
        message: `Obtained marks for ${mapping.boardSubjectName} (${total}) must be between 0 and ${mapping.totalMaxMarks}.`,
      });
    }

    return {
      theoryObtained: theory,
      practicalObtained: practical,
      internalObtained: internal,
      obtainedMarks: total,
      gradeValue: entry.gradeValue?.trim() || null,
    };
  }

  async saveClaims(
    publicId: string,
    dto: SaveApplicationClaimsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app, dto.expectedVersion);

    const activeCategories = await this.reservationCategoryModel.findAll({
      where: { isActive: true },
    });
    const mainCategoryByCode = new Map<string, ReservationCategory>();
    const subCategoryByCode = new Map<string, ReservationCategory>();
    for (const cat of activeCategories) {
      if (cat.parentId === null) {
        mainCategoryByCode.set(cat.code.toUpperCase(), cat);
      } else {
        subCategoryByCode.set(cat.code.toUpperCase(), cat);
      }
    }

    const selectedMainCats: ReservationCategory[] = [];
    const selectedSubCats: ReservationCategory[] = [];

    for (const c of dto.claims) {
      const code = c.claimCode.trim().toUpperCase();
      if (!ALLOWED_CLAIM_CODES.has(code)) {
        throw new BadRequestException(`Claim code '${code}' is not enabled.`);
      }
      const mainCat = mainCategoryByCode.get(code);
      if (mainCat) selectedMainCats.push(mainCat);
      const subCat = subCategoryByCode.get(code);
      if (subCat) selectedSubCats.push(subCat);
    }

    if (selectedMainCats.length > 1) {
      throw new BadRequestException(
        'Only one main reservation category can be selected.',
      );
    }
    if (selectedSubCats.length > 1) {
      throw new BadRequestException(
        'Only one SEBC subcategory can be selected.',
      );
    }
    const chosenMain = selectedMainCats[0] || null;
    const chosenSub = selectedSubCats[0] || null;
    if (chosenMain?.code === 'SEBC' && !chosenSub) {
      throw new BadRequestException(
        'Please select an SEBC subcategory (ETB, MU, LC, OBX, or OBH).',
      );
    }
    if (chosenSub && (!chosenMain || chosenSub.parentId !== chosenMain.id)) {
      throw new BadRequestException(
        'Subcategory can only be selected when SEBC is chosen as the reservation category.',
      );
    }

    await this.sequelize.transaction(async (transaction) => {
      await this.claimModel.destroy({
        where: { applicationId: app.id },
        transaction,
      });

      if (dto.claims.length > 0) {
        await this.claimModel.bulkCreate(
          dto.claims.map((c) => ({
            applicationId: app.id,
            claimType: c.claimType,
            claimCode: c.claimCode.trim().toUpperCase(),
            certificateNumber: c.certificateNumber?.trim() || null,
            issuingAuthority: c.issuingAuthority?.trim() || null,
            issueDate: c.issueDate ? c.issueDate.slice(0, 10) : null,
            validUntil: c.validUntil ? c.validUntil.slice(0, 10) : null,
            status: ApplicationClaimStatus.DECLARED,
            declaredAt: new Date(),
          })) as ApplicationClaim[],
          { transaction },
        );
      }
    });

    await this.bumpStepAndCompleteness(app, 'documents', actor.id);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_CLAIMS_SAVE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { claimCount: dto.claims.length },
      meta,
    });

    return this.getOwnApplication(publicId, actor);
  }

  // --- Option Selection (Eligible College-Courses & Priority Ordering) ---
  async getEligibleCollegeCourses(publicId: string, actor: AuthenticatedUser) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);

    const eligibilityRes =
      await this.courseEligibilityRulesService.findEligibleCourses(
        { applicationPublicId: publicId },
        actor,
      );

    const eligibleCourseIds = eligibilityRes.eligibleCourses.map((c) => c.courseId);
    if (eligibleCourseIds.length === 0) {
      return {
        eligibleCourseCount: 0,
        activeRulesEvaluated: eligibilityRes.activeRulesEvaluated,
        checkedAt: eligibilityRes.checkedAt,
        offerings: [],
      };
    }

    const collegeCourses = await this.collegeCourseModel.findAll({
      where: {
        courseId: { [Op.in]: eligibleCourseIds },
        isActive: true,
      },
      include: [
        {
          model: College,
          where: { status: CollegeStatus.ACTIVE },
          required: true,
        },
        {
          model: Course,
          where: { status: CourseStatus.ACTIVE },
          required: true,
        },
      ],
      order: [
        [{ model: College, as: 'college' }, 'name', 'ASC'],
        [{ model: Course, as: 'course' }, 'programmeName', 'ASC'],
      ],
    });

    return {
      eligibleCourseCount: eligibleCourseIds.length,
      activeRulesEvaluated: eligibilityRes.activeRulesEvaluated,
      checkedAt: eligibilityRes.checkedAt,
      offerings: collegeCourses.map((cc) => ({
        collegeCoursePublicId: cc.publicId,
        collegeProgrammeCode: cc.collegeProgrammeCode,
        college: {
          publicId: cc.college.publicId,
          collegeCode: cc.college.collegeCode,
          name: cc.college.name,
          district: cc.college.district,
          taluk: cc.college.taluk,
        },
        course: {
          publicId: cc.course.publicId,
          programmeCode: cc.course.programmeCode,
          programmeName: cc.course.programmeName,
          programmeLevel: cc.course.programmeLevel,
        },
      })),
    };
  }

  async saveOptions(
    publicId: string,
    dto: SaveApplicationOptionsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    await assertPortalControlEnabled(
      'student_option_change_allowed',
      'College-course option changes are currently closed by the University.',
      actor,
    );
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    if (
      app.status === ApplicationStatus.COMPLETED ||
      app.paymentStatus === ApplicationPaymentStatus.PAID
    ) {
      const paidCorrectionFee = await this.paymentModel.findOne({
        where: {
          applicationId: app.id,
          feeCategory: 'CORRECTION_FEE',
          status: PaymentTransactionStatus.SUCCESS,
        },
      });
      if (!paidCorrectionFee) {
        throw new BadRequestException({
          code: 'APPLICATION_LOCKED',
          message:
            'Options cannot be modified after payment is completed unless the Correction Fee is paid.',
        });
      }
    }
    if (dto.expectedVersion !== undefined && app.version !== dto.expectedVersion) {
      throw new ConflictException({
        code: 'OPTIMISTIC_LOCK_CONFLICT',
        message:
          'This application was updated in another session. Please refresh before saving.',
      });
    }

    const uniqueIds: string[] = [];
    const seen = new Set<string>();
    for (const item of dto.options) {
      const id = item.collegeCoursePublicId.trim();
      if (!id) continue;
      if (seen.has(id)) {
        throw new BadRequestException(
          'Duplicate college-course option is not permitted.',
        );
      }
      seen.add(id);
      uniqueIds.push(id);
    }

    let resolvedCollegeCourses: CollegeCourse[] = [];
    if (uniqueIds.length > 0) {
      const eligibilityRes =
        await this.courseEligibilityRulesService.findEligibleCourses(
          { applicationPublicId: publicId },
          actor,
        );
      const eligibleCourseIdSet = new Set(
        eligibilityRes.eligibleCourses.map((c) => c.courseId),
      );

      const rows = await this.collegeCourseModel.findAll({
        where: {
          publicId: { [Op.in]: uniqueIds },
          isActive: true,
        },
        include: [
          {
            model: College,
            where: { status: CollegeStatus.ACTIVE },
            required: true,
          },
          {
            model: Course,
            where: { status: CourseStatus.ACTIVE },
            required: true,
          },
        ],
      });

      const byPublicId = new Map(rows.map((r) => [r.publicId, r]));
      resolvedCollegeCourses = uniqueIds.map((ccPublicId) => {
        const cc = byPublicId.get(ccPublicId);
        if (!cc) {
          throw new BadRequestException(
            'One or more selected college-course options are inactive or not found.',
          );
        }
        if (!eligibleCourseIdSet.has(cc.courseId)) {
          throw new BadRequestException(
            `You are not eligible for ${cc.course.programmeName} (${cc.course.programmeCode}).`,
          );
        }
        return cc;
      });
    }

    await this.sequelize.transaction(async (transaction) => {
      await this.optionPreferenceModel.destroy({
        where: { applicationId: app.id },
        transaction,
      });

      if (resolvedCollegeCourses.length > 0) {
        await this.optionPreferenceModel.bulkCreate(
          resolvedCollegeCourses.map((cc, idx) => ({
            applicationId: app.id,
            collegeCourseId: cc.id,
            priorityOrder: idx + 1,
          })) as ApplicationOptionPreference[],
          { transaction },
        );
      }
    });

    if (
      app.status === ApplicationStatus.DRAFT ||
      app.status === ApplicationStatus.READY_FOR_SUBMISSION
    ) {
      await this.bumpStepAndCompleteness(app, 'review', actor.id);
    } else {
      app.version += 1;
      app.updatedBy = actor.id;
      await app.save();
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_OPTIONS_SAVE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { optionCount: resolvedCollegeCourses.length },
      meta,
    });

    return this.getOwnApplication(publicId, actor);
  }

  // --- SBI ePay Payment (Temporary Dummy Mode with Real Production Schema) ---
  private computeApplicationFee(app: Application): {
    feeCategory: 'SC_ST' | 'GENERAL';
    amountInr: number;
  } {
    const isScSt = (app.claims || []).some(
      (c) => c.claimCode === 'SC' || c.claimCode === 'ST',
    );
    return isScSt
      ? { feeCategory: 'SC_ST', amountInr: 150 }
      : { feeCategory: 'GENERAL', amountInr: 400 };
  }

  async getPaymentSummary(publicId: string, actor: AuthenticatedUser) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);

    const fee = this.computeApplicationFee(app);
    const payments = [...(app.payments || [])].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    return {
      applicationPublicId: app.publicId,
      applicationNumber: app.applicationNumber,
      applicationStatus: app.status,
      paymentStatus: app.paymentStatus,
      gatewayProvider: 'SBI_EPAY',
      gatewayMode: PaymentGatewayMode.DUMMY,
      feeCategory: fee.feeCategory,
      amountInr: fee.amountInr,
      currency: 'INR',
      payments: payments.map((p) => this.serializePayment(p)),
    };
  }

  async completeDummyPayment(
    publicId: string,
    dto: DummyPayApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);

    if (
      app.paymentStatus === ApplicationPaymentStatus.PAID ||
      app.status === ApplicationStatus.COMPLETED
    ) {
      throw new ConflictException({
        code: 'APPLICATION_ALREADY_PAID',
        message: 'Application fee has already been paid.',
      });
    }

    const fee = this.computeApplicationFee(app);
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand6 = crypto.randomInt(100000, 999999);
    const randRef = crypto.randomInt(10000000, 99999999);

    const merchantOrderNo = `KUSBI${ymd}${rand6}`;
    const bankReferenceNo = `SBIEPAY${ymd}${randRef}`;
    const receiptNumber = `KU-RCPT-${now.getFullYear()}-${rand6}`;

    const defaultDetailByMethod: Record<PaymentMethodType, string> = {
      [PaymentMethodType.UPI]: 'student@sbi',
      [PaymentMethodType.NET_BANKING]: 'State Bank of India (SBI)',
      [PaymentMethodType.DEBIT_CARD]: 'XXXX-XXXX-XXXX-4242',
      [PaymentMethodType.CREDIT_CARD]: 'XXXX-XXXX-XXXX-8888',
    };
    const channelDetail =
      dto.paymentChannelDetail?.trim() || defaultDetailByMethod[dto.paymentMethod];

    const sbiPayload = {
      gateway: 'SBI_EPAY',
      mode: PaymentGatewayMode.DUMMY,
      merchantId: 'KU_FYUGP_CAP_MERCHANT',
      merchantOrderNo,
      atrn: bankReferenceNo,
      payMode: dto.paymentMethod,
      channelDetail,
      bankCode: 'SBI',
      amount: fee.amountInr.toFixed(2),
      currency: 'INR',
      statusCode: '00',
      status: 'SUCCESS',
      statusDesc: 'Transaction Successful (SBI ePay Dummy Mode)',
      transactionDate: now.toISOString(),
    };

    const createdPayment = await this.sequelize.transaction(async (transaction) => {
      const payment = await this.paymentModel.create(
        {
          applicationId: app.id,
          studentUserId: actor.id,
          gatewayProvider: 'SBI_EPAY',
          gatewayMode: PaymentGatewayMode.DUMMY,
          merchantOrderNo,
          bankReferenceNo,
          paymentMethod: dto.paymentMethod,
          paymentChannelDetail: channelDetail,
          feeCategory: fee.feeCategory,
          amountInr: fee.amountInr.toFixed(2),
          currency: 'INR',
          status: PaymentTransactionStatus.SUCCESS,
          gatewayStatusCode: '00',
          gatewayStatusMessage: 'Transaction Successful (SBI ePay Dummy Mode)',
          receiptNumber,
          paidAt: now,
          gatewayPayload: sbiPayload,
        } as unknown as ApplicationPayment,
        { transaction },
      );

      const previousStatus = app.status;
      app.paymentStatus = ApplicationPaymentStatus.PAID;
      app.status = ApplicationStatus.COMPLETED;
      app.submittedAt = app.submittedAt ?? now;
      app.lockedAt = app.lockedAt ?? now;
      app.currentStep = 'payment';
      app.version += 1;
      app.updatedBy = actor.id;
      await app.save({ transaction });

      await this.historyModel.create(
        {
          applicationId: app.id,
          fromStatus: previousStatus,
          toStatus: ApplicationStatus.COMPLETED,
          reasonCode: 'PAYMENT_COMPLETED',
          safeNote: `Application fee of INR ${fee.amountInr.toFixed(2)} paid via SBI ePay (${dto.paymentMethod}, Dummy Mode). Receipt: ${receiptNumber}`,
          changedByUserId: actor.id,
          correlationId: meta.requestId,
        } as ApplicationStatusHistory,
        { transaction },
      );

      await this.notificationModel.create(
        {
          userId: actor.id,
          applicationId: app.id,
          eventCode: 'PAYMENT_SUCCESS',
          title: `Fee Payment Successful — ${receiptNumber}`,
          message: `Your FYUGP application fee of INR ${fee.amountInr.toFixed(2)} for ${app.applicationNumber} has been received via SBI ePay (${dto.paymentMethod}). Bank Ref: ${bankReferenceNo}.`,
        } as StudentNotification,
        { transaction },
      );

      return payment;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_PAYMENT_COMPLETED',
      module: 'applications',
      resourceType: 'application_payment',
      resourcePublicId: createdPayment.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: app.applicationNumber,
        merchantOrderNo,
        bankReferenceNo,
        receiptNumber,
        paymentMethod: dto.paymentMethod,
        amountInr: fee.amountInr,
        gatewayMode: PaymentGatewayMode.DUMMY,
      },
      meta,
    });

    return {
      payment: this.serializePayment(createdPayment),
      application: await this.getOwnApplication(publicId, actor),
    };
  }

  // --- Documents ---
  async listDocuments(publicId: string, actor: AuthenticatedUser, isAdmin = false) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    if (!isAdmin) {
      this.assertOwnership(app, actor);
    }

    return (app.documents || [])
      .filter((d) => d.documentStatus !== ApplicationDocumentStatus.REMOVED)
      .map((d) => this.serializeDocument(d));
  }

  async uploadDocument(
    publicId: string,
    documentCodeRaw: string,
    file: UploadedFileInput | undefined,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app);

    const documentCode = (documentCodeRaw || '').trim().toUpperCase();
    if (!ALLOWED_DOCUMENT_CODES.has(documentCode)) {
      throw new BadRequestException(
        'Only Student Passport Photo (PHOTO) and Student Signature (SIGNATURE) image uploads are permitted.',
      );
    }
    if (!file) {
      throw new BadRequestException('No image file was uploaded.');
    }

    const stored = await this.storageService.saveCompressedImage(
      file.buffer,
      file.originalname,
      file.mimetype,
      documentCode as 'PHOTO' | 'SIGNATURE',
    );

    const createdDoc = await this.sequelize.transaction(async (transaction) => {
      const prior = await this.documentModel.findOne({
        where: {
          applicationId: app.id,
          documentCode,
          documentStatus: ApplicationDocumentStatus.UPLOADED,
        },
        order: [['versionNumber', 'DESC']],
        transaction,
      });

      let nextVersion = 1;
      if (prior) {
        nextVersion = prior.versionNumber + 1;
        prior.documentStatus = ApplicationDocumentStatus.REPLACED;
        await prior.save({ transaction });
      }

      return this.documentModel.create(
        {
          applicationId: app.id,
          documentCode,
          originalFileName: stored.sanitizedOriginalName,
          storageKey: stored.storageKey,
          mimeType: stored.mimeType,
          fileExtension: stored.fileExtension,
          fileSizeBytes: stored.fileSizeBytes,
          checksum: stored.checksum,
          uploadedBy: actor.id,
          uploadedAt: new Date(),
          documentStatus: ApplicationDocumentStatus.UPLOADED,
          versionNumber: nextVersion,
          replacesDocumentId: prior?.id ?? null,
        } as ApplicationDocument,
        { transaction },
      );
    });

    await this.bumpStepAndCompleteness(app, 'review', actor.id);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_DOCUMENT_UPLOAD',
      module: 'applications',
      resourceType: 'application_document',
      resourcePublicId: createdDoc.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        documentCode,
        versionNumber: createdDoc.versionNumber,
        fileSizeBytes: createdDoc.fileSizeBytes,
      },
      meta,
    });

    return this.serializeDocument(createdDoc);
  }

  async downloadDocument(
    publicId: string,
    documentPublicId: string,
    actor: AuthenticatedUser,
    isAdmin = false,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    if (!isAdmin) {
      this.assertOwnership(app, actor);
    }

    const doc = await this.documentModel.findOne({
      where: { publicId: documentPublicId, applicationId: app.id },
    });
    if (!doc) throw new NotFoundException('Document not found.');

    const buffer = await this.storageService.readPrivateFile(doc.storageKey);
    return {
      buffer,
      mimeType: doc.mimeType,
      fileName: doc.originalFileName,
    };
  }

  async removeDocument(
    publicId: string,
    documentPublicId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app);

    const doc = await this.documentModel.findOne({
      where: {
        publicId: documentPublicId,
        applicationId: app.id,
        documentStatus: ApplicationDocumentStatus.UPLOADED,
      },
    });
    if (!doc) throw new NotFoundException('Active document not found.');

    doc.documentStatus = ApplicationDocumentStatus.REMOVED;
    await doc.save();

    await this.bumpStepAndCompleteness(app, 'documents', actor.id);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_DOCUMENT_REMOVE',
      module: 'applications',
      resourceType: 'application_document',
      resourcePublicId: doc.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { documentCode: doc.documentCode },
      meta,
    });

    return { removed: true };
  }

  // --- Completeness, Preview & Atomic Submission ---
  async getCompleteness(publicId: string, actor: AuthenticatedUser) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    return this.completenessService.evaluate(app);
  }

  async getPreview(publicId: string, actor: AuthenticatedUser) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    const window = await this.windowModel.findOne({
      where: {
        academicYearId: app.academicYearId,
        applicationRouteCode: app.applicationRouteCode,
      },
    });
    const completeness = this.completenessService.evaluate(app);
    return {
      ...this.serializeFullApplication(app, completeness),
      declaration: {
        version: window?.declarationVersion || 'v1.0',
        text: window?.declarationText || DEFAULT_DECLARATION_TEXT,
      },
      paymentRequired: window?.paymentRequired ?? true,
    };
  }

  async submitApplication(
    publicId: string,
    dto: SubmitApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    if (!dto.declarationAccepted) {
      throw new BadRequestException(
        'You must accept the official declaration before submitting.',
      );
    }

    const app = await this.loadFullApplicationByPublicId(publicId);
    this.assertOwnership(app, actor);
    this.assertEditable(app, dto.expectedVersion);

    const window = await this.windowModel.findOne({
      where: {
        academicYearId: app.academicYearId,
        applicationRouteCode: app.applicationRouteCode,
      },
    });
    this.assertWindowAllowsSubmission(window);

    const completeness = this.completenessService.evaluate(app);
    if (!completeness.readyForSubmission) {
      throw new BadRequestException({
        code: 'APPLICATION_NOT_READY',
        message: 'Application has incomplete required sections or missing documents.',
        details: completeness.sections
          .filter((s) => s.blocksSubmission)
          .flatMap((s) => s.missingItems),
      });
    }

    // Ensure every selected college-course option still belongs to an ACTIVE college and ACTIVE course
    const inactiveOptions = (app.optionPreferences || []).filter(
      (opt) =>
        !opt.collegeCourse ||
        !opt.collegeCourse.isActive ||
        opt.collegeCourse.college?.status !== CollegeStatus.ACTIVE ||
        opt.collegeCourse.course?.status !== CourseStatus.ACTIVE,
    );
    if (inactiveOptions.length > 0) {
      const names = inactiveOptions
        .map((opt) => {
          const colName = opt.collegeCourse?.college?.name || 'Unknown college';
          const crsName = opt.collegeCourse?.course?.programmeName || 'Unknown course';
          return `${colName} — ${crsName}`;
        })
        .join('; ');
      throw new BadRequestException(
        `One or more selected options belong to an inactive college or course and must be removed before submitting: ${names}`,
      );
    }

    const paymentRequired = window?.paymentRequired ?? true;
    const nextStatus = paymentRequired
      ? ApplicationStatus.AWAITING_PAYMENT
      : ApplicationStatus.SUBMITTED;
    const declarationVersion = window?.declarationVersion || 'v1.0';
    const declarationText = window?.declarationText || DEFAULT_DECLARATION_TEXT;

    await this.sequelize.transaction(async (transaction) => {
      const now = new Date();
      const previousStatus = app.status;

      app.status = nextStatus;
      app.paymentStatus = paymentRequired
        ? ApplicationPaymentStatus.PENDING
        : ApplicationPaymentStatus.NOT_REQUIRED;
      app.completionPercentage = 100;
      app.submittedAt = now;
      app.lockedAt = now;
      app.declarationAcceptedAt = now;
      app.declarationVersion = declarationVersion;
      app.submittedSnapshotVersion = app.version + 1;
      app.version += 1;
      app.updatedBy = actor.id;
      await app.save({ transaction });

      await this.declarationModel.create(
        {
          applicationId: app.id,
          declarationCode: 'STUDENT_SUBMISSION_DECLARATION',
          declarationVersion,
          declarationTextSnapshot: declarationText,
          acceptedByUserId: actor.id,
          acceptedAt: now,
          ipAddress: meta.ipAddress,
        } as ApplicationDeclaration,
        { transaction },
      );

      await this.historyModel.create(
        {
          applicationId: app.id,
          fromStatus: previousStatus,
          toStatus: nextStatus,
          reasonCode: 'STUDENT_SUBMITTED',
          safeNote: paymentRequired
            ? 'Application submitted; awaiting Level 9 fee payment verification.'
            : 'Application submitted successfully.',
          changedByUserId: actor.id,
          changedAt: now,
          correlationId: meta.requestId,
        } as ApplicationStatusHistory,
        { transaction },
      );

      await this.notificationModel.create(
        {
          userId: actor.id,
          applicationId: app.id,
          eventCode: 'APPLICATION_SUBMITTED',
          title: `Application ${app.applicationNumber} Submitted`,
          message: paymentRequired
            ? `Your application (${app.applicationNumber}) has been submitted and is currently awaiting fee payment (Level 9).`
            : `Your application (${app.applicationNumber}) has been submitted successfully.`,
        } as StudentNotification,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATION_SUBMIT',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: app.applicationNumber,
        nextStatus,
        declarationVersion,
      },
      meta,
    });

    return this.getOwnApplication(publicId, actor);
  }

  // --- Admin Monitoring & Export ---
  async adminListApplications(
    query: QueryAdminApplicationsDto,
    admissionTypeId?: number,
  ) {
    const where: WhereOptions = {};
    if (admissionTypeId) where.admissionTypeId = admissionTypeId;
    if (query.status) where.status = query.status;
    if (query.applicationRouteCode) {
      where.applicationRouteCode = query.applicationRouteCode;
    }
    if (query.academicYearPublicId) {
      const yr = await this.academicYearModel.findOne({
        where: { publicId: query.academicYearPublicId },
      });
      if (!yr) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      where.academicYearId = yr.id;
    }
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { applicationNumber: { [Op.like]: p } },
        { '$studentProfile.full_name$': { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.appModel.findAndCountAll({
      where,
      include: [
        AcademicYear,
        {
          model: StudentProfile,
          include: [{ model: User, attributes: ['email', 'mobile'] }],
          required: true,
        },
        {
          model: ApplicationAcademicRecord,
          include: [EducationBoard, AcademicStream],
          required: false,
        },
      ],
      order: [['updatedAt', 'DESC']],
      limit: query.limit,
      offset,
      subQuery: false,
    });

    return {
      items: rows.map((a) => ({
        publicId: a.publicId,
        applicationNumber: a.applicationNumber,
        studentName: a.studentProfile?.fullName ?? '—',
        maskedEmail: a.studentProfile?.user?.email
          ? this.maskEmail(a.studentProfile.user.email)
          : null,
        academicYear: a.academicYear?.name ?? null,
        applicationRouteCode: a.applicationRouteCode,
        boardName: a.academicRecord?.board?.boardName ?? null,
        streamName: a.academicRecord?.stream?.streamName ?? null,
        status: a.status,
        paymentStatus: a.paymentStatus,
        completionPercentage: a.completionPercentage,
        submittedAt: a.submittedAt,
        updatedAt: a.updatedAt,
      })),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async adminGetApplication(publicId: string) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    const completeness = this.completenessService.evaluate(app);

    const evaluations = await this.evaluationModel.findAll({
      where: { applicationId: app.id, isCurrent: true },
      include: [
        {
          model: Course,
          attributes: ['publicId', 'programmeCode', 'programmeName', 'programmeLevel'],
        },
      ],
      order: [
        ['finalRankingMark', 'DESC'],
        ['calculationCompletedAt', 'DESC'],
      ],
    });

    const [allotments, spotAdmissions, quotaAdmissions, defectMemos, transferCertificates] =
      await Promise.all([
        this.sequelize.query<Record<string, unknown>>(
          `
          SELECT
            sa.public_id AS publicId,
            ar.round_number AS roundNumber,
            ar.round_name AS roundName,
            ar.round_type AS roundType,
            arun.run_number AS runNumber,
            arun.run_mode AS runMode,
            col.name AS collegeName,
            col.college_code AS collegeCode,
            crs.programme_code AS programmeCode,
            crs.programme_name AS programmeName,
            sa.pool_code AS poolCode,
            sa.category_code AS categoryCode,
            sa.seat_type AS seatType,
            sa.allotted_priority AS allottedPriority,
            sa.rank_used AS rankUsed,
            sa.status AS status,
            sa.is_current AS isCurrent,
            sa.allotted_at AS allottedAt,
            ac.public_id AS confirmationPublicId,
            ac.acceptance_reference AS acceptanceReference,
            ac.response_status AS responseStatus,
            ac.responded_at AS respondedAt,
            ac.payment_status AS paymentStatus,
            ac.reporting_status AS reportingStatus,
            ac.reported_at AS reportedAt,
            ac.document_verification_status AS documentVerificationStatus,
            ac.joining_status AS joiningStatus,
            ac.overall_status AS overallStatus
          FROM student_allotments sa
          INNER JOIN allotment_rounds ar ON ar.id = sa.allotment_round_id
          INNER JOIN allotment_runs arun ON arun.id = sa.allotment_run_id
          INNER JOIN college_course_offerings cco ON cco.id = sa.course_offering_id
          INNER JOIN college_courses cc ON cc.id = cco.college_course_id
          INNER JOIN colleges col ON col.id = cc.college_id
          INNER JOIN courses crs ON crs.id = cc.course_id
          LEFT JOIN admission_confirmations ac ON ac.student_allotment_id = sa.id
          WHERE sa.application_id = :applicationId
          ORDER BY sa.is_current DESC, ar.round_number DESC, sa.allotted_at DESC
          `,
          { replacements: { applicationId: app.id }, type: QueryTypes.SELECT },
        ),
        this.sequelize.query<Record<string, unknown>>(
          `
          SELECT
            saa.public_id AS publicId,
            saa.allocation_reference AS allocationReference,
            sas.session_code AS sessionCode,
            sas.approval_order_reference AS approvalOrderReference,
            col.name AS collegeName,
            col.college_code AS collegeCode,
            crs.programme_code AS programmeCode,
            crs.programme_name AS programmeName,
            saa.pool_code AS poolCode,
            saa.category_code AS categoryCode,
            saa.seat_type AS seatType,
            saa.status AS status,
            saa.allocated_at AS allocatedAt,
            saa.remarks AS remarks,
            ac.joining_status AS joiningStatus,
            ac.overall_status AS overallStatus
          FROM spot_admission_allocations saa
          INNER JOIN spot_admission_sessions sas ON sas.id = saa.session_id
          INNER JOIN colleges col ON col.id = saa.college_id
          INNER JOIN college_course_offerings cco ON cco.id = saa.course_offering_id
          INNER JOIN college_courses cc ON cc.id = cco.college_course_id
          INNER JOIN courses crs ON crs.id = cc.course_id
          LEFT JOIN admission_confirmations ac ON ac.id = saa.admission_confirmation_id
          WHERE saa.application_id = :applicationId
          ORDER BY saa.allocated_at DESC
          `,
          { replacements: { applicationId: app.id }, type: QueryTypes.SELECT },
        ),
        this.sequelize.query<Record<string, unknown>>(
          `
          SELECT
            cqp.public_id AS publicId,
            cqp.proposal_reference AS proposalReference,
            col.name AS collegeName,
            col.college_code AS collegeCode,
            crs.programme_code AS programmeCode,
            crs.programme_name AS programmeName,
            cqp.pool_code AS poolCode,
            cqp.category_code AS categoryCode,
            cqp.seat_type AS seatType,
            cqp.policy_order_reference AS policyOrderReference,
            cqp.evidence_reference AS evidenceReference,
            cqp.student_consent_recorded AS studentConsentRecorded,
            cqp.status AS status,
            cqp.submitted_at AS submittedAt,
            cqp.decided_at AS decidedAt,
            cqp.decision_remarks AS decisionRemarks
          FROM college_quota_proposals cqp
          INNER JOIN colleges col ON col.id = cqp.college_id
          INNER JOIN college_course_offerings cco ON cco.id = cqp.course_offering_id
          INNER JOIN college_courses cc ON cc.id = cco.college_course_id
          INNER JOIN courses crs ON crs.id = cc.course_id
          WHERE cqp.application_id = :applicationId
          ORDER BY cqp.created_at DESC
          `,
          { replacements: { applicationId: app.id }, type: QueryTypes.SELECT },
        ),
        this.sequelize.query<Record<string, unknown>>(
          `
          SELECT
            dm.public_id AS publicId,
            dm.memo_reference AS memoReference,
            dm.document_code AS documentCode,
            dm.defect_reason AS defectReason,
            dm.required_corrective_action AS requiredCorrectiveAction,
            dm.status AS status,
            dm.is_blocking_joining AS isBlockingJoining,
            dm.issued_at AS issuedAt,
            dm.resolved_at AS resolvedAt,
            dm.resolution_remarks AS resolutionRemarks,
            col.name AS collegeName
          FROM defect_memos dm
          INNER JOIN admission_confirmations ac ON ac.id = dm.admission_confirmation_id
          INNER JOIN colleges col ON col.id = ac.college_id
          WHERE ac.application_id = :applicationId
          ORDER BY dm.issued_at DESC
          `,
          { replacements: { applicationId: app.id }, type: QueryTypes.SELECT },
        ),
        this.sequelize.query<Record<string, unknown>>(
          `
          SELECT
            tc.public_id AS publicId,
            tc.tc_number AS tcNumber,
            col.name AS collegeName,
            crs.programme_name AS programmeName,
            tc.issue_date AS issueDate,
            tc.reason AS reason,
            tc.status AS status,
            tc.is_active AS isActive,
            tc.version_number AS versionNumber
          FROM transfer_certificates tc
          INNER JOIN colleges col ON col.id = tc.college_id
          LEFT JOIN college_course_offerings cco ON cco.id = tc.course_offering_id
          LEFT JOIN college_courses cc ON cc.id = cco.college_course_id
          LEFT JOIN courses crs ON crs.id = cc.course_id
          WHERE tc.application_id = :applicationId
          ORDER BY tc.created_at DESC
          `,
          { replacements: { applicationId: app.id }, type: QueryTypes.SELECT },
        ),
      ]);

    return {
      ...this.serializeFullApplication(app, completeness),
      indexEvaluations: evaluations.map((ev) => ({
        publicId: ev.publicId,
        course: ev.course
          ? {
              publicId: ev.course.publicId,
              programmeCode: ev.course.programmeCode,
              programmeName: ev.course.programmeName,
              programmeLevel: ev.course.programmeLevel,
            }
          : null,
        eligibilityStatus: ev.eligibilityStatus,
        calculationStatus: ev.calculationStatus,
        baseIndexMark: ev.baseIndexMark !== null ? Number(ev.baseIndexMark) : null,
        totalWeightage: Number(ev.totalWeightage ?? 0),
        attemptDeduction: Number(ev.attemptDeduction ?? 0),
        finalRankingMark: ev.finalRankingMark !== null ? Number(ev.finalRankingMark) : null,
        ruleVersion: ev.ruleVersion,
        calculationCompletedAt: ev.calculationCompletedAt,
        resultSnapshot: ev.resultSnapshot ?? null,
      })),
      admissionJourney: {
        allotments: allotments.map((r) => ({
          ...r,
          isCurrent: Boolean(r.isCurrent),
        })),
        spotAdmissions,
        quotaAdmissions: quotaAdmissions.map((r) => ({
          ...r,
          studentConsentRecorded: Boolean(r.studentConsentRecorded),
        })),
        defectMemos: defectMemos.map((r) => ({
          ...r,
          isBlockingJoining: Boolean(r.isBlockingJoining),
        })),
        transferCertificates: transferCertificates.map((r) => ({
          ...r,
          isActive: Boolean(r.isActive),
        })),
      },
    };
  }

  async adminListAvailableCollegeCourses() {
    const collegeCourses = await this.collegeCourseModel.findAll({
      where: { isActive: true },
      include: [
        {
          model: College,
          where: { status: CollegeStatus.ACTIVE },
          required: true,
        },
        {
          model: Course,
          where: { status: CourseStatus.ACTIVE },
          required: true,
        },
      ],
      order: [
        [{ model: College, as: 'college' }, 'name', 'ASC'],
        [{ model: Course, as: 'course' }, 'programmeName', 'ASC'],
      ],
    });

    return collegeCourses.map((cc) => ({
      collegeCoursePublicId: cc.publicId,
      collegeProgrammeCode: cc.collegeProgrammeCode,
      college: {
        publicId: cc.college.publicId,
        collegeCode: cc.college.collegeCode,
        name: cc.college.name,
        district: cc.college.district,
        taluk: cc.college.taluk,
      },
      course: {
        publicId: cc.course.publicId,
        programmeCode: cc.course.programmeCode,
        programmeName: cc.course.programmeName,
        programmeLevel: cc.course.programmeLevel,
      },
    }));
  }

  async adminUpdateApplication(
    publicId: string,
    dto: AdminUpdateApplicationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const app = await this.loadFullApplicationByPublicId(publicId);
    const previousStatus = app.status;

    await this.sequelize.transaction(async (transaction) => {
      // 1. Personal / Profile updates
      if (dto.personal && app.studentProfile) {
        const p = app.studentProfile;
        if (dto.personal.fullName !== undefined) p.fullName = dto.personal.fullName.trim();
        if (dto.personal.dateOfBirth !== undefined) {
          p.dateOfBirth = dto.personal.dateOfBirth.trim() || null;
        }
        if (dto.personal.gender !== undefined) {
          p.gender = (dto.personal.gender.trim() || null) as typeof p.gender;
        }
        if (dto.personal.nationality !== undefined) {
          p.nationality = dto.personal.nationality.trim() || null;
        }
        if (dto.personal.placeOfBirth !== undefined) {
          p.placeOfBirth = dto.personal.placeOfBirth.trim() || null;
        }
        if (dto.personal.alternateMobile !== undefined) {
          p.alternateMobile = dto.personal.alternateMobile.trim() || null;
        }
        if (dto.personal.guardianName !== undefined) {
          p.guardianName = dto.personal.guardianName.trim() || null;
        }
        if (dto.personal.guardianMobile !== undefined) {
          p.guardianMobile = dto.personal.guardianMobile.trim() || null;
        }
        await p.save({ transaction });
      }

      // 1b. Address updates
      if (dto.addresses !== undefined && app.studentProfile) {
        const profileId = app.studentProfile.id;
        await StudentAddress.destroy({
          where: { studentProfileId: profileId },
          transaction,
        });
        if (dto.addresses.length > 0) {
          await StudentAddress.bulkCreate(
            dto.addresses.map((a) => ({
              studentProfileId: profileId,
              addressType: a.addressType,
              addressLine1: a.addressLine1.trim(),
              addressLine2: a.addressLine2?.trim() || null,
              locality: a.locality?.trim() || null,
              postOffice: a.postOffice?.trim() || null,
              pinCode: a.pinCode.trim(),
              district: a.district.trim(),
              state: a.state?.trim() || 'Kerala',
              countryCode: a.countryCode?.trim() || 'IN',
            })) as StudentAddress[],
            { transaction },
          );
        }
      }

      // 2. Academic record updates
      if (dto.academicRecord && app.academicRecord) {
        const ar = app.academicRecord;
        if (dto.academicRecord.qualifyingExamName !== undefined) {
          ar.qualifyingExamName = dto.academicRecord.qualifyingExamName.trim();
        }
        if (dto.academicRecord.registerNumber !== undefined) {
          ar.registerNumber = dto.academicRecord.registerNumber.trim();
        }
        if (dto.academicRecord.passingYear !== undefined) {
          ar.passingYear = dto.academicRecord.passingYear;
        }
        if (dto.academicRecord.resultStatus !== undefined) {
          ar.resultStatus = dto.academicRecord.resultStatus;
        }
        if (dto.academicRecord.institutionName !== undefined) {
          ar.institutionName = dto.academicRecord.institutionName.trim() || null;
        }
        if (dto.academicRecord.institutionDistrict !== undefined) {
          ar.institutionDistrict = dto.academicRecord.institutionDistrict.trim() || null;
        }
        if (dto.academicRecord.attemptCount !== undefined) {
          ar.attemptCount = dto.academicRecord.attemptCount;
        }
        if (dto.academicRecord.isBettermentExam !== undefined) {
          ar.isBettermentExam = dto.academicRecord.isBettermentExam;
        }
        await ar.save({ transaction });
      }

      // 3. Subject marks updates
      if (dto.subjectMarks && dto.subjectMarks.length > 0 && app.academicRecord) {
        const marksByCode = new Map<string, ApplicationSubjectMark>();
        for (const m of app.academicRecord.subjectMarks || []) {
          marksByCode.set(m.subjectCodeSnapshot.trim().toUpperCase(), m);
        }

        for (const item of dto.subjectMarks) {
          const markRow = marksByCode.get(item.subjectCode.trim().toUpperCase());
          if (!markRow) continue;
          if (item.obtainedMarks > markRow.maximumMarksSnapshot) {
            throw new BadRequestException(
              `Obtained marks (${item.obtainedMarks}) for ${markRow.subjectNameSnapshot} cannot exceed maximum marks (${markRow.maximumMarksSnapshot}).`,
            );
          }
          markRow.obtainedMarks = item.obtainedMarks.toFixed(2);
          await markRow.save({ transaction });
        }

        const totalObt = (app.academicRecord.subjectMarks || []).reduce(
          (acc, m) => acc + (m.obtainedMarks !== null ? Number(m.obtainedMarks) : 0),
          0,
        );
        app.academicRecord.totalObtainedMarks = totalObt.toFixed(2);
        await app.academicRecord.save({ transaction });
      }

      // 3b. Reservation, Weightage & Special Claims updates
      if (dto.claims !== undefined) {
        await this.claimModel.destroy({
          where: { applicationId: app.id },
          transaction,
        });
        if (dto.claims.length > 0) {
          const seenClaims = new Set<string>();
          const uniqueClaims = dto.claims.filter((c) => {
            const key = `${c.claimType}:${c.claimCode.trim().toUpperCase()}`;
            if (seenClaims.has(key)) return false;
            seenClaims.add(key);
            return true;
          });
          await this.claimModel.bulkCreate(
            uniqueClaims.map((c) => ({
              applicationId: app.id,
              claimType: c.claimType,
              claimCode: c.claimCode.trim().toUpperCase(),
              certificateNumber: c.certificateNumber?.trim() || null,
              issuingAuthority: c.issuingAuthority?.trim() || null,
              issueDate: c.issueDate ? c.issueDate.slice(0, 10) : null,
              validUntil: c.validUntil ? c.validUntil.slice(0, 10) : null,
              status: c.status ?? ApplicationClaimStatus.DECLARED,
              declaredAt: new Date(),
            })) as ApplicationClaim[],
            { transaction },
          );
        }
      }

      // 3c. Applied College-Course Options (Priority Order) updates
      if (dto.options !== undefined) {
        const uniqueIds: string[] = [];
        const seen = new Set<string>();
        for (const opt of dto.options) {
          const id = opt.collegeCoursePublicId.trim();
          if (!id || seen.has(id)) continue;
          seen.add(id);
          uniqueIds.push(id);
        }

        let resolved: CollegeCourse[] = [];
        if (uniqueIds.length > 0) {
          const rows = await this.collegeCourseModel.findAll({
            where: { publicId: { [Op.in]: uniqueIds } },
            transaction,
          });
          const byPublicId = new Map(rows.map((r) => [r.publicId, r]));
          resolved = uniqueIds
            .map((id) => byPublicId.get(id))
            .filter((r): r is CollegeCourse => Boolean(r));
        }

        await this.optionPreferenceModel.destroy({
          where: { applicationId: app.id },
          transaction,
        });
        if (resolved.length > 0) {
          await this.optionPreferenceModel.bulkCreate(
            resolved.map((cc, idx) => ({
              applicationId: app.id,
              collegeCourseId: cc.id,
              priorityOrder: idx + 1,
            })) as ApplicationOptionPreference[],
            { transaction },
          );
        }
      }

      // 4. Application status / payment status updates
      if (dto.status !== undefined) {
        app.status = dto.status;
        if (dto.status === ApplicationStatus.DRAFT) {
          app.lockedAt = null;
        }
      }
      if (dto.paymentStatus !== undefined) {
        app.paymentStatus = dto.paymentStatus;
      }

      app.version += 1;
      app.updatedBy = actor.id;
      await app.save({ transaction });

      await this.historyModel.create(
        {
          applicationId: app.id,
          fromStatus: previousStatus,
          toStatus: app.status,
          reasonCode: 'ADMIN_EDITED',
          safeNote:
            dto.editNote?.trim() ||
            'Application details updated by administrator.',
          changedByUserId: actor.id,
          changedAt: new Date(),
          correlationId: meta.requestId,
        } as ApplicationStatusHistory,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ADMIN_APPLICATION_UPDATE',
      module: 'applications',
      resourceType: 'application',
      resourcePublicId: app.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        applicationNumber: app.applicationNumber,
        status: app.status,
        paymentStatus: app.paymentStatus,
        updatedPersonal: Boolean(dto.personal),
        updatedAcademic: Boolean(dto.academicRecord),
        updatedMarksCount: dto.subjectMarks?.length ?? 0,
      },
      meta,
    });

    return this.adminGetApplication(publicId);
  }

  async adminGetStatusHistory(publicId: string) {
    const app = await this.appModel.findOne({ where: { publicId } });
    if (!app) throw new NotFoundException('Application not found.');
    const rows = await this.historyModel.findAll({
      where: { applicationId: app.id },
      order: [['changedAt', 'DESC']],
    });
    return rows.map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reasonCode: h.reasonCode,
      safeNote: h.safeNote,
      changedAt: h.changedAt,
      correlationId: h.correlationId,
    }));
  }

  async adminExportCsv(
    query: QueryAdminApplicationsDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
    admissionTypeId?: number,
  ): Promise<string> {
    const result = await this.adminListApplications(
      {
        ...query,
        page: 1,
        limit: 500,
      },
      admissionTypeId,
    );

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'APPLICATIONS_EXPORT_CSV',
      module: 'applications',
      resourceType: 'application',
      outcome: AuditOutcome.SUCCESS,
      summary: { exportedRows: result.items.length },
      meta,
    });

    const header = [
      'ApplicationNumber',
      'StudentName',
      'AcademicYear',
      'Route',
      'Board',
      'Stream',
      'Status',
      'PaymentStatus',
      'Completion%',
      'SubmittedAt',
    ].join(',');

    const lines = result.items.map((row) =>
      [
        row.applicationNumber,
        row.studentName,
        row.academicYear || '',
        row.applicationRouteCode,
        row.boardName || '',
        row.streamName || '',
        row.status,
        row.paymentStatus,
        String(row.completionPercentage),
        row.submittedAt ? new Date(row.submittedAt).toISOString() : '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(','),
    );

    return [header, ...lines].join('\n');
  }

  // --- Helpers & Guards ---
  private async loadFullApplicationByPublicId(publicId: string): Promise<Application> {
    const app = await this.appModel.findOne({
      where: { publicId },
      include: [
        AcademicYear,
        {
          model: StudentProfile,
          include: [
            { model: User, attributes: ['publicId', 'email', 'mobile', 'status'] },
            StudentAddress,
          ],
        },
        {
          model: ApplicationAcademicRecord,
          include: [
            EducationBoard,
            ExaminationScheme,
            BoardStream,
            AcademicStream,
            ApplicationSubjectMark,
          ],
        },
        ApplicationClaim,
        ApplicationDocument,
        ApplicationStatusHistory,
        ApplicationPayment,
        {
          model: ApplicationOptionPreference,
          include: [
            {
              model: CollegeCourse,
              include: [College, Course],
            },
          ],
        },
      ],
    });
    if (!app) throw new NotFoundException('Application not found.');
    return app;
  }

  assertOwnership(app: Application, actor: AuthenticatedUser): void {
    if (!app.studentProfile || app.studentProfile.userId !== actor.id) {
      throw new ForbiddenException({
        code: 'RESOURCE_NOT_OWNED',
        message: 'You are not authorized to access this application.',
      });
    }
  }

  assertEditable(app: Application, expectedVersion?: number): void {
    if (
      app.lockedAt ||
      (app.status !== ApplicationStatus.DRAFT &&
        app.status !== ApplicationStatus.READY_FOR_SUBMISSION)
    ) {
      throw new BadRequestException({
        code: 'APPLICATION_LOCKED',
        message: 'Submitted applications are locked and cannot be edited.',
      });
    }
    if (expectedVersion !== undefined && app.version !== expectedVersion) {
      throw new ConflictException({
        code: 'OPTIMISTIC_LOCK_CONFLICT',
        message:
          'This application was updated in another session. Please refresh before saving.',
      });
    }
  }

  assertWindowAllowsCreation(window: ApplicationWindowConfig | null): void {
    if (!window || window.status !== ApplicationWindowStatus.OPEN || !window.allowNewApplications) {
      throw new BadRequestException({
        code: 'APPLICATION_WINDOW_CLOSED',
        message:
          'The admission application window is currently closed for this academic year and route.',
      });
    }
    const now = Date.now();
    if (now < window.opensAt.getTime() || now > window.closesAt.getTime()) {
      throw new BadRequestException({
        code: 'APPLICATION_WINDOW_CLOSED',
        message: 'Applications can only be created within the configured open window.',
      });
    }
  }

  assertWindowAllowsSubmission(window: ApplicationWindowConfig | null): void {
    if (!window) {
      throw new BadRequestException({
        code: 'APPLICATION_WINDOW_CLOSED',
        message: 'Application window configuration not found.',
      });
    }
    const now = Date.now();
    const closeLimit = window.lateSubmissionClosesAt ?? window.closesAt;
    const withinWindow =
      window.status === ApplicationWindowStatus.OPEN &&
      now >= window.opensAt.getTime() &&
      now <= closeLimit.getTime();
    if (!withinWindow && !window.allowSubmissionsAfterClose) {
      throw new BadRequestException({
        code: 'APPLICATION_WINDOW_CLOSED',
        message: 'The submission deadline for this admission window has passed.',
      });
    }
  }

  private async bumpStepAndCompleteness(
    app: Application,
    nextStep: string,
    actorId: number,
  ): Promise<void> {
    const fresh = await this.loadFullApplicationByPublicId(app.publicId);
    const evalResult = this.completenessService.evaluate(fresh);
    fresh.currentStep = nextStep;
    fresh.completionPercentage = evalResult.completionPercentage;
    fresh.status = evalResult.readyForSubmission
      ? ApplicationStatus.READY_FOR_SUBMISSION
      : ApplicationStatus.DRAFT;
    fresh.version += 1;
    fresh.updatedBy = actorId;
    await fresh.save();
  }

  private generateApplicationNumber(yearCode: string): string {
    const cleanYear = yearCode.replace(/[^0-9]/g, '').slice(0, 4) || '2026';
    const rand = crypto.randomInt(100000, 999999);
    return `KU-${cleanYear}-${rand}`;
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!domain) return '***';
    return `${local.slice(0, 2)}***@${domain}`;
  }

  private serializeWindow(w: ApplicationWindowConfig) {
    const now = Date.now();
    const opensAtMs = w.opensAt.getTime();
    const closesAtMs = w.closesAt.getTime();
    const isExpired = now > closesAtMs;
    const isRegistrationLinkActive =
      w.status === ApplicationWindowStatus.OPEN &&
      w.allowNewApplications &&
      now >= opensAtMs &&
      now <= closesAtMs;

    return {
      publicId: w.publicId,
      applicationRouteCode: w.applicationRouteCode,
      routeName: w.routeName,
      opensAt: w.opensAt,
      closesAt: w.closesAt,
      lateSubmissionClosesAt: w.lateSubmissionClosesAt,
      status: w.status,
      allowNewApplications: w.allowNewApplications,
      allowDraftEditsAfterClose: w.allowDraftEditsAfterClose,
      allowSubmissionsAfterClose: w.allowSubmissionsAfterClose,
      paymentRequired: w.paymentRequired,
      declarationVersion: w.declarationVersion,
      registrationPath: `/register/${w.publicId}`,
      isExpired,
      isRegistrationLinkActive,
      academicYear: w.academicYear
        ? {
            publicId: w.academicYear.publicId,
            code: w.academicYear.code,
            name: w.academicYear.name,
          }
        : null,
    };
  }

  private serializeApplicationSummary(a: Application) {
    return {
      publicId: a.publicId,
      applicationNumber: a.applicationNumber,
      applicationRouteCode: a.applicationRouteCode,
      applicationVariantCode: a.applicationVariantCode,
      status: a.status,
      paymentStatus: a.paymentStatus,
      currentStep: a.currentStep,
      completionPercentage: a.completionPercentage,
      version: a.version,
      submittedAt: a.submittedAt,
      academicYear: a.academicYear
        ? {
            publicId: a.academicYear.publicId,
            code: a.academicYear.code,
            name: a.academicYear.name,
          }
        : null,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }

  private serializeDocument(d: ApplicationDocument) {
    return {
      publicId: d.publicId,
      documentCode: d.documentCode,
      originalFileName: d.originalFileName,
      mimeType: d.mimeType,
      fileExtension: d.fileExtension,
      fileSizeBytes: d.fileSizeBytes,
      documentStatus: d.documentStatus,
      versionNumber: d.versionNumber,
      uploadedAt: d.uploadedAt,
    };
  }

  private serializePayment(p: ApplicationPayment) {
    return {
      publicId: p.publicId,
      gatewayProvider: p.gatewayProvider,
      gatewayMode: p.gatewayMode,
      merchantOrderNo: p.merchantOrderNo,
      bankReferenceNo: p.bankReferenceNo,
      paymentMethod: p.paymentMethod,
      paymentChannelDetail: p.paymentChannelDetail,
      feeCategory: p.feeCategory,
      amountInr: Number(p.amountInr),
      currency: p.currency,
      status: p.status,
      gatewayStatusCode: p.gatewayStatusCode,
      gatewayStatusMessage: p.gatewayStatusMessage,
      receiptNumber: p.receiptNumber,
      paidAt: p.paidAt,
      createdAt: p.createdAt,
    };
  }

  private serializeFullApplication(
    app: Application,
    completeness: ReturnType<ApplicationsCompletenessService['evaluate']>,
  ) {
    return {
      ...this.serializeApplicationSummary(app),
      lockedAt: app.lockedAt,
      declarationAcceptedAt: app.declarationAcceptedAt,
      declarationVersion: app.declarationVersion,
      completeness,
      personal: app.studentProfile
        ? {
            publicId: app.studentProfile.publicId,
            fullName: app.studentProfile.fullName,
            email: app.studentProfile.user?.email ?? null,
            mobile: app.studentProfile.user?.mobile ?? null,
            dateOfBirth: app.studentProfile.dateOfBirth,
            gender: app.studentProfile.gender,
            nationality: app.studentProfile.nationality,
            placeOfBirth: app.studentProfile.placeOfBirth,
            alternateMobile: app.studentProfile.alternateMobile,
            guardianName: app.studentProfile.guardianName,
            guardianMobile: app.studentProfile.guardianMobile,
          }
        : null,
      addresses: (app.studentProfile?.addresses || []).map((a) => ({
        addressType: a.addressType,
        addressLine1: a.addressLine1,
        addressLine2: a.addressLine2,
        locality: a.locality,
        postOffice: a.postOffice,
        pinCode: a.pinCode,
        district: a.district,
        state: a.state,
        countryCode: a.countryCode,
      })),
      academicRecord: app.academicRecord
        ? {
            boardPublicId: app.academicRecord.board?.publicId ?? null,
            boardName: app.academicRecord.board?.boardName ?? null,
            schemePublicId: app.academicRecord.scheme?.publicId ?? null,
            schemeName: app.academicRecord.scheme?.schemeName ?? null,
            boardStreamPublicId:
              app.academicRecord.boardStream?.publicId ??
              app.academicRecord.stream?.publicId ??
              null,
            streamName: app.academicRecord.stream?.streamName ?? null,
            qualifyingExamName: app.academicRecord.qualifyingExamName,
            registerNumber: app.academicRecord.registerNumber,
            passingYear: app.academicRecord.passingYear,
            resultStatus: app.academicRecord.resultStatus,
            institutionName: app.academicRecord.institutionName,
            institutionDistrict: app.academicRecord.institutionDistrict,
            attemptCount: app.academicRecord.attemptCount,
            isBettermentExam: app.academicRecord.isBettermentExam,
            totalObtainedMarks: app.academicRecord.totalObtainedMarks
              ? Number(app.academicRecord.totalObtainedMarks)
              : null,
            totalMaximumMarks: app.academicRecord.totalMaximumMarks
              ? Number(app.academicRecord.totalMaximumMarks)
              : null,
            gradeOrResult: app.academicRecord.gradeOrResult,
            subjectMarks: (app.academicRecord.subjectMarks || []).map((m) => ({
              subjectCode: m.subjectCodeSnapshot,
              subjectName: m.subjectNameSnapshot,
              isLanguage: m.isLanguageSnapshot,
              languageType: m.languageTypeSnapshot,
              marksStructure: m.marksStructureSnapshot,
              maximumMarks: m.maximumMarksSnapshot,
              theoryMax: m.theoryMaxSnapshot,
              practicalMax: m.practicalMaxSnapshot,
              internalMax: m.internalMaxSnapshot,
              theoryObtained: m.theoryObtained ? Number(m.theoryObtained) : null,
              practicalObtained: m.practicalObtained ? Number(m.practicalObtained) : null,
              internalObtained: m.internalObtained ? Number(m.internalObtained) : null,
              obtainedMarks: m.obtainedMarks ? Number(m.obtainedMarks) : null,
              gradeValue: m.gradeValue,
              isOptional: m.isOptional,
            })),
          }
        : null,
      claims: (app.claims || []).map((c) => ({
        publicId: c.publicId,
        claimType: c.claimType,
        claimCode: c.claimCode,
        certificateNumber: c.certificateNumber,
        issuingAuthority: c.issuingAuthority,
        issueDate: c.issueDate,
        validUntil: c.validUntil,
        status: c.status,
        declaredAt: c.declaredAt,
      })),
      documents: (app.documents || [])
        .filter((d) => d.documentStatus !== ApplicationDocumentStatus.REMOVED)
        .map((d) => this.serializeDocument(d)),
      payments: [...(app.payments || [])]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map((p) => this.serializePayment(p)),
      options: [...(app.optionPreferences || [])]
        .sort((a, b) => a.priorityOrder - b.priorityOrder)
        .map((o) => ({
          publicId: o.publicId,
          priorityOrder: o.priorityOrder,
          collegeCoursePublicId: o.collegeCourse?.publicId ?? '',
          collegeProgrammeCode: o.collegeCourse?.collegeProgrammeCode ?? null,
          college: o.collegeCourse?.college
            ? {
                publicId: o.collegeCourse.college.publicId,
                collegeCode: o.collegeCourse.college.collegeCode,
                name: o.collegeCourse.college.name,
                district: o.collegeCourse.college.district,
                taluk: o.collegeCourse.college.taluk,
              }
            : null,
          course: o.collegeCourse?.course
            ? {
                publicId: o.collegeCourse.course.publicId,
                programmeCode: o.collegeCourse.course.programmeCode,
                programmeName: o.collegeCourse.course.programmeName,
                programmeLevel: o.collegeCourse.course.programmeLevel,
              }
            : null,
        })),
    };
  }
}
