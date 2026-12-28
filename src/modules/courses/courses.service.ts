import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Course, CourseStatus, ProgrammeLevel } from './models/course.model';
import { ProgrammeCategory } from './models/programme-category.model';
import {
  CourseEligibilityProfile,
  EligibilityProfileStatus,
} from './models/course-eligibility-profile.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import {
  CreateCourseDto,
  CreateProgrammeCategoryDto,
  QueryCoursesDto,
  UpdateCourseDto,
  UpdateCourseStatusDto,
  UpdateProgrammeCategoryDto,
  UpsertEligibilityProfileDto,
} from './dto/courses.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course) private readonly courseModel: typeof Course,
    @InjectModel(ProgrammeCategory)
    private readonly categoryModel: typeof ProgrammeCategory,
    @InjectModel(CourseEligibilityProfile)
    private readonly eligibilityModel: typeof CourseEligibilityProfile,
    @InjectModel(CollegeCourse)
    private readonly collegeCourseModel: typeof CollegeCourse,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listCategories() {
    const rows = await this.categoryModel.findAll({ order: [['name', 'ASC']] });
    return rows.map((c) => ({
      publicId: c.publicId,
      code: c.code,
      name: c.name,
      description: c.description,
      isActive: c.isActive,
    }));
  }

  async createCategory(
    dto: CreateProgrammeCategoryDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.categoryModel.findOne({ where: { code } });
    if (exists) {
      throw new ConflictException(`Programme category '${code}' already exists.`);
    }
    const row = await this.categoryModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      isActive: true,
    } as ProgrammeCategory);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'PROGRAMME_CATEGORY_CREATE',
      module: 'programme_categories',
      resourceType: 'programme_category',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: row.code, name: row.name },
      meta,
    });

    return {
      publicId: row.publicId,
      code: row.code,
      name: row.name,
      description: row.description,
      isActive: row.isActive,
    };
  }

  async updateCategory(publicId: string, dto: UpdateProgrammeCategoryDto) {
    const row = await this.categoryModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('Programme category not found.');
    if (dto.name !== undefined) row.name = dto.name.trim();
    if (dto.description !== undefined) row.description = dto.description.trim() || null;
    if (dto.isActive !== undefined) row.isActive = dto.isActive;
    await row.save();
    return {
      publicId: row.publicId,
      code: row.code,
      name: row.name,
      description: row.description,
      isActive: row.isActive,
    };
  }

  async findAll(query: QueryCoursesDto) {
    const where: WhereOptions = {};
    if (query.status) where.status = query.status;
    if (query.programmeLevel) where.programmeLevel = query.programmeLevel;
    if (query.programmeCategoryPublicId) {
      const cat = await this.categoryModel.findOne({
        where: { publicId: query.programmeCategoryPublicId },
      });
      if (!cat) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      where.programmeCategoryId = cat.id;
    }
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { programmeName: { [Op.like]: p } },
        { programmeCode: { [Op.like]: p } },
        { shortName: { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.courseModel.findAndCountAll({
      where,
      include: [ProgrammeCategory],
      order: [['programmeName', 'ASC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((c) => this.serializeCourse(c)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string) {
    const course = await this.courseModel.findOne({
      where: { publicId },
      include: [ProgrammeCategory],
    });
    if (!course) throw new NotFoundException('Course / programme not found.');
    return this.serializeCourse(course);
  }

  async create(dto: CreateCourseDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const code = dto.programmeCode.trim().toUpperCase();
    const exists = await this.courseModel.findOne({ where: { programmeCode: code } });
    if (exists) {
      throw new ConflictException(`Programme with code '${code}' already exists.`);
    }

    const category = await this.categoryModel.findOne({
      where: { publicId: dto.programmeCategoryPublicId, isActive: true },
    });
    if (!category) {
      throw new BadRequestException('Selected programme category is invalid or inactive.');
    }

    const course = await this.courseModel.create({
      programmeCode: code,
      programmeName: dto.programmeName.trim(),
      shortName: dto.shortName?.trim() || null,
      programmeLevel: dto.programmeLevel ?? ProgrammeLevel.UG,
      programmeCategoryId: category.id,
      facultyGroup: dto.facultyGroup?.trim() || null,
      durationYears: dto.durationYears ?? 4,
      durationSemesters: dto.durationSemesters ?? 8,
      awardTitle: dto.awardTitle?.trim() || null,
      description: dto.description?.trim() || null,
      defaultCapParticipation: dto.defaultCapParticipation ?? true,
      admissionRouteType: dto.admissionRouteType?.trim() || 'CAP',
      eligibilityProfileRequired: dto.eligibilityProfileRequired ?? true,
      subjectSpecificIndexRequired: dto.subjectSpecificIndexRequired ?? false,
      isLanguageProgramme: dto.isLanguageProgramme ?? false,
      isProfessionalProgramme: dto.isProfessionalProgramme ?? false,
      officialReference: dto.officialReference?.trim() || null,
      status: dto.status ?? CourseStatus.ACTIVE,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as Course);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_CREATE',
      module: 'courses',
      resourceType: 'course',
      resourcePublicId: course.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { programmeCode: course.programmeCode, programmeName: course.programmeName },
      meta,
    });

    return this.findOne(course.publicId);
  }

  async update(publicId: string, dto: UpdateCourseDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const course = await this.courseModel.findOne({ where: { publicId } });
    if (!course) throw new NotFoundException('Course / programme not found.');

    if (dto.programmeCategoryPublicId) {
      const cat = await this.categoryModel.findOne({
        where: { publicId: dto.programmeCategoryPublicId, isActive: true },
      });
      if (!cat) throw new BadRequestException('Selected programme category is invalid.');
      course.programmeCategoryId = cat.id;
    }

    if (dto.programmeName !== undefined) course.programmeName = dto.programmeName.trim();
    if (dto.shortName !== undefined) course.shortName = dto.shortName.trim() || null;
    if (dto.programmeLevel !== undefined) course.programmeLevel = dto.programmeLevel;
    if (dto.facultyGroup !== undefined) course.facultyGroup = dto.facultyGroup.trim() || null;
    if (dto.durationYears !== undefined) course.durationYears = dto.durationYears;
    if (dto.durationSemesters !== undefined) course.durationSemesters = dto.durationSemesters;
    if (dto.awardTitle !== undefined) course.awardTitle = dto.awardTitle.trim() || null;
    if (dto.description !== undefined) course.description = dto.description.trim() || null;
    if (dto.defaultCapParticipation !== undefined) course.defaultCapParticipation = dto.defaultCapParticipation;
    if (dto.admissionRouteType !== undefined) course.admissionRouteType = dto.admissionRouteType.trim();
    if (dto.eligibilityProfileRequired !== undefined) course.eligibilityProfileRequired = dto.eligibilityProfileRequired;
    if (dto.subjectSpecificIndexRequired !== undefined) course.subjectSpecificIndexRequired = dto.subjectSpecificIndexRequired;
    if (dto.isLanguageProgramme !== undefined) course.isLanguageProgramme = dto.isLanguageProgramme;
    if (dto.isProfessionalProgramme !== undefined) course.isProfessionalProgramme = dto.isProfessionalProgramme;
    if (dto.officialReference !== undefined) course.officialReference = dto.officialReference.trim() || null;
    course.updatedBy = actor.id;
    await course.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_UPDATE',
      module: 'courses',
      resourceType: 'course',
      resourcePublicId: course.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { programmeCode: course.programmeCode, programmeName: course.programmeName },
      meta,
    });

    return this.findOne(course.publicId);
  }

  async updateStatus(publicId: string, dto: UpdateCourseStatusDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const course = await this.courseModel.findOne({ where: { publicId } });
    if (!course) throw new NotFoundException('Course / programme not found.');
    const previous = course.status;
    course.status = dto.status;
    course.updatedBy = actor.id;
    await course.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_STATUS_CHANGE',
      module: 'courses',
      resourceType: 'course',
      resourcePublicId: course.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { before: previous, after: dto.status },
      meta,
    });

    return this.findOne(course.publicId);
  }

  async getCourseColleges(publicId: string) {
    const course = await this.courseModel.findOne({ where: { publicId } });
    if (!course) throw new NotFoundException('Course / programme not found.');

    const mappings = await this.collegeCourseModel.findAll({
      where: { courseId: course.id },
      include: [College],
      order: [['createdAt', 'DESC']],
    });

    return mappings.map((m) => ({
      publicId: m.publicId,
      collegeProgrammeCode: m.collegeProgrammeCode,
      isActive: m.isActive,
      college: {
        publicId: m.college.publicId,
        collegeCode: m.college.collegeCode,
        name: m.college.name,
        district: m.college.district,
        status: m.college.status,
      },
    }));
  }

  async getEligibilityProfile(publicId: string) {
    const course = await this.courseModel.findOne({ where: { publicId } });
    if (!course) throw new NotFoundException('Course / programme not found.');

    const profile = await this.eligibilityModel.findOne({
      where: { courseId: course.id },
      order: [['versionNumber', 'DESC']],
    });

    if (!profile) {
      return null;
    }

    return {
      publicId: profile.publicId,
      qualifyingExamGroup: profile.qualifyingExamGroup,
      acceptedBoardGroup: profile.acceptedBoardGroup,
      acceptedStreamGroup: profile.acceptedStreamGroup,
      mandatorySubjectsEnabled: profile.mandatorySubjectsEnabled,
      minimumAggregateEnabled: profile.minimumAggregateEnabled,
      minimumAggregateValue: profile.minimumAggregateValue
        ? Number(profile.minimumAggregateValue)
        : null,
      officialReference: profile.officialReference,
      remarks: profile.remarks,
      status: profile.status,
      versionNumber: profile.versionNumber,
      updatedAt: profile.updatedAt,
    };
  }

  async upsertEligibilityProfile(
    publicId: string,
    dto: UpsertEligibilityProfileDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const course = await this.courseModel.findOne({ where: { publicId } });
    if (!course) throw new NotFoundException('Course / programme not found.');

    const existing = await this.eligibilityModel.findOne({
      where: { courseId: course.id },
      order: [['versionNumber', 'DESC']],
    });

    if (existing) {
      existing.qualifyingExamGroup = dto.qualifyingExamGroup.trim();
      existing.acceptedBoardGroup = dto.acceptedBoardGroup?.trim() || null;
      existing.acceptedStreamGroup = dto.acceptedStreamGroup?.trim() || null;
      existing.mandatorySubjectsEnabled = dto.mandatorySubjectsEnabled ?? false;
      existing.minimumAggregateEnabled = dto.minimumAggregateEnabled ?? false;
      existing.minimumAggregateValue =
        dto.minimumAggregateEnabled && dto.minimumAggregateValue !== undefined
          ? dto.minimumAggregateValue.toFixed(2)
          : null;
      existing.officialReference = dto.officialReference?.trim() || null;
      existing.remarks = dto.remarks?.trim() || null;
      existing.status = dto.status ?? existing.status;
      existing.updatedBy = actor.id;
      await existing.save();
    } else {
      await this.eligibilityModel.create({
        courseId: course.id,
        qualifyingExamGroup: dto.qualifyingExamGroup.trim(),
        acceptedBoardGroup: dto.acceptedBoardGroup?.trim() || null,
        acceptedStreamGroup: dto.acceptedStreamGroup?.trim() || null,
        mandatorySubjectsEnabled: dto.mandatorySubjectsEnabled ?? false,
        minimumAggregateEnabled: dto.minimumAggregateEnabled ?? false,
        minimumAggregateValue:
          dto.minimumAggregateEnabled && dto.minimumAggregateValue !== undefined
            ? dto.minimumAggregateValue.toFixed(2)
            : null,
        officialReference: dto.officialReference?.trim() || null,
        remarks: dto.remarks?.trim() || null,
        status: dto.status ?? EligibilityProfileStatus.DRAFT,
        versionNumber: 1,
        createdBy: actor.id,
        updatedBy: actor.id,
      } as CourseEligibilityProfile);
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ELIGIBILITY_PROFILE_UPSERT',
      module: 'eligibility_profiles',
      resourceType: 'course',
      resourcePublicId: course.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { programmeCode: course.programmeCode, qualifyingExamGroup: dto.qualifyingExamGroup },
      meta,
    });

    return this.getEligibilityProfile(course.publicId);
  }

  private serializeCourse(c: Course) {
    return {
      publicId: c.publicId,
      programmeCode: c.programmeCode,
      programmeName: c.programmeName,
      shortName: c.shortName,
      programmeLevel: c.programmeLevel,
      programmeCategory: c.programmeCategory
        ? {
            publicId: c.programmeCategory.publicId,
            code: c.programmeCategory.code,
            name: c.programmeCategory.name,
          }
        : null,
      facultyGroup: c.facultyGroup,
      durationYears: c.durationYears,
      durationSemesters: c.durationSemesters,
      awardTitle: c.awardTitle,
      description: c.description,
      defaultCapParticipation: c.defaultCapParticipation,
      admissionRouteType: c.admissionRouteType,
      eligibilityProfileRequired: c.eligibilityProfileRequired,
      subjectSpecificIndexRequired: c.subjectSpecificIndexRequired,
      isLanguageProgramme: c.isLanguageProgramme,
      isProfessionalProgramme: c.isProfessionalProgramme,
      officialReference: c.officialReference,
      status: c.status,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }
}
