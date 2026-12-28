import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { CourseIntake, CourseIntakeStatus } from './models/course-intake.model';
import { CollegeCourseOffering } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import { CollegesService } from '../colleges/colleges.service';
import {
  AmendCourseIntakeDto,
  CreateCourseIntakeDto,
  IntakeDecisionDto,
  QueryCourseIntakesDto,
  UpdateCourseIntakeDto,
} from './dto/course-intakes.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class CourseIntakesService {
  constructor(
    @InjectModel(CourseIntake)
    private readonly intakeModel: typeof CourseIntake,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(Course) private readonly courseModel: typeof Course,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    private readonly collegesService: CollegesService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: QueryCourseIntakesDto, actor: AuthenticatedUser) {
    const where: WhereOptions = {};
    const offeringWhere: WhereOptions = {};
    const ccWhere: WhereOptions = {};

    if (query.status) where.status = query.status;

    if (isCollegeScopedActor(actor)) {
      const allowedIds = await this.collegesService.getAssignedCollegeIdsForUser(
        actor.id,
      );
      if (allowedIds.length === 0) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      ccWhere.collegeId = { [Op.in]: allowedIds };
    }

    if (query.academicYearPublicId) {
      const yr = await this.academicYearModel.findOne({
        where: { publicId: query.academicYearPublicId },
      });
      if (!yr) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      offeringWhere.academicYearId = yr.id;
    }

    if (query.collegePublicId) {
      const col = await this.collegeModel.findOne({
        where: { publicId: query.collegePublicId },
      });
      if (!col) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      await this.collegesService.assertCollegeAccess(actor, col.id);
      ccWhere.collegeId = col.id;
    }

    if (query.coursePublicId) {
      const crs = await this.courseModel.findOne({
        where: { publicId: query.coursePublicId },
      });
      if (!crs) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      ccWhere.courseId = crs.id;
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.intakeModel.findAndCountAll({
      where,
      include: [
        {
          model: CollegeCourseOffering,
          where: Object.keys(offeringWhere).length > 0 ? offeringWhere : undefined,
          required: true,
          include: [
            AcademicYear,
            {
              model: CollegeCourse,
              where: Object.keys(ccWhere).length > 0 ? ccWhere : undefined,
              required: true,
              include: [College, Course],
            },
          ],
        },
      ],
      order: [
        ['createdAt', 'DESC'],
        ['versionNumber', 'DESC'],
      ],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((r) => this.serialize(r)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string, actor: AuthenticatedUser) {
    const record = await this.intakeModel.findOne({
      where: { publicId },
      include: [
        {
          model: CollegeCourseOffering,
          include: [
            AcademicYear,
            { model: CollegeCourse, include: [College, Course] },
          ],
        },
      ],
    });
    if (!record) throw new NotFoundException('Course intake record not found.');
    await this.collegesService.assertCollegeAccess(
      actor,
      record.offering.collegeCourse.collegeId,
    );
    return this.serialize(record);
  }

  async create(
    dto: CreateCourseIntakeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const offering = await this.offeringModel.findOne({
      where: { publicId: dto.offeringPublicId },
      include: [{ model: CollegeCourse, include: [College, Course] }],
    });
    if (!offering) {
      throw new BadRequestException('College-course offering not found.');
    }
    await this.collegesService.assertCollegeAccess(
      actor,
      offering.collegeCourse.collegeId,
    );

    const existingActive = await this.intakeModel.findOne({
      where: {
        collegeCourseOfferingId: offering.id,
        status: { [Op.ne]: CourseIntakeStatus.SUPERSEDED },
      },
    });
    if (existingActive) {
      throw new ConflictException(
        'An active intake version already exists for this offering. Use amend for approved records or update the draft.',
      );
    }

    const additional = dto.approvedAdditionalIntake ?? 0;
    const effective = dto.sanctionedIntake + additional;

    const record = await this.intakeModel.create({
      collegeCourseOfferingId: offering.id,
      sanctionedIntake: dto.sanctionedIntake,
      approvedAdditionalIntake: additional,
      effectiveTotalIntake: effective,
      approvalReference: dto.approvalReference?.trim() || null,
      approvalDate: dto.approvalDate ? dto.approvalDate.slice(0, 10) : null,
      additionalIntakeReference: dto.additionalIntakeReference?.trim() || null,
      status: CourseIntakeStatus.DRAFT,
      versionNumber: 1,
      remarks: dto.remarks?.trim() || null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as CourseIntake);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_CREATE',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        sanctionedIntake: record.sanctionedIntake,
        approvedAdditionalIntake: record.approvedAdditionalIntake,
        effectiveTotalIntake: record.effectiveTotalIntake,
      },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async update(
    publicId: string,
    dto: UpdateCourseIntakeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.intakeModel.findOne({
      where: { publicId },
      include: [{ model: CollegeCourseOffering, include: [CollegeCourse] }],
    });
    if (!record) throw new NotFoundException('Course intake record not found.');
    await this.collegesService.assertCollegeAccess(
      actor,
      record.offering.collegeCourse.collegeId,
    );

    if (
      record.status !== CourseIntakeStatus.DRAFT &&
      record.status !== CourseIntakeStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Only DRAFT or REJECTED intake records can be edited directly. Use the amend workflow for approved records.',
      );
    }

    if (dto.sanctionedIntake !== undefined) {
      record.sanctionedIntake = dto.sanctionedIntake;
    }
    if (dto.approvedAdditionalIntake !== undefined) {
      record.approvedAdditionalIntake = dto.approvedAdditionalIntake;
    }
    record.effectiveTotalIntake =
      record.sanctionedIntake + record.approvedAdditionalIntake;
    if (dto.approvalReference !== undefined) {
      record.approvalReference = dto.approvalReference.trim() || null;
    }
    if (dto.approvalDate !== undefined) {
      record.approvalDate = dto.approvalDate ? dto.approvalDate.slice(0, 10) : null;
    }
    if (dto.additionalIntakeReference !== undefined) {
      record.additionalIntakeReference =
        dto.additionalIntakeReference.trim() || null;
    }
    if (dto.remarks !== undefined) record.remarks = dto.remarks.trim() || null;
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_UPDATE',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        sanctionedIntake: record.sanctionedIntake,
        approvedAdditionalIntake: record.approvedAdditionalIntake,
        effectiveTotalIntake: record.effectiveTotalIntake,
      },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async submit(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const record = await this.intakeModel.findOne({
      where: { publicId },
      include: [{ model: CollegeCourseOffering, include: [CollegeCourse] }],
    });
    if (!record) throw new NotFoundException('Course intake record not found.');
    await this.collegesService.assertCollegeAccess(
      actor,
      record.offering.collegeCourse.collegeId,
    );

    if (
      record.status !== CourseIntakeStatus.DRAFT &&
      record.status !== CourseIntakeStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Only DRAFT or REJECTED intake records can be submitted.',
      );
    }

    record.status = CourseIntakeStatus.SUBMITTED;
    record.submittedBy = actor.id;
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_SUBMIT',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async verify(
    publicId: string,
    dto: IntakeDecisionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.intakeModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Course intake record not found.');

    if (record.status !== CourseIntakeStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED intake records can be verified.');
    }

    record.status = CourseIntakeStatus.VERIFIED;
    record.verifiedBy = actor.id;
    record.verifiedAt = new Date();
    if (dto.remarks) record.remarks = dto.remarks.trim();
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_VERIFY',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async approve(
    publicId: string,
    dto: IntakeDecisionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.intakeModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Course intake record not found.');

    if (
      record.status !== CourseIntakeStatus.VERIFIED &&
      record.status !== CourseIntakeStatus.SUBMITTED
    ) {
      throw new BadRequestException(
        'Only SUBMITTED or VERIFIED intake records can be approved.',
      );
    }

    record.status = CourseIntakeStatus.APPROVED;
    record.approvedBy = actor.id;
    record.approvedAt = new Date();
    if (dto.approvalReference) record.approvalReference = dto.approvalReference.trim();
    if (dto.approvalDate) record.approvalDate = dto.approvalDate.slice(0, 10);
    if (dto.remarks) record.remarks = dto.remarks.trim();
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_APPROVE',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        versionNumber: record.versionNumber,
        effectiveTotalIntake: record.effectiveTotalIntake,
        approvalReference: record.approvalReference,
      },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async reject(
    publicId: string,
    dto: IntakeDecisionDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.intakeModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Course intake record not found.');

    if (
      record.status !== CourseIntakeStatus.SUBMITTED &&
      record.status !== CourseIntakeStatus.VERIFIED
    ) {
      throw new BadRequestException(
        'Only SUBMITTED or VERIFIED intake records can be rejected.',
      );
    }

    record.status = CourseIntakeStatus.REJECTED;
    if (dto.remarks) record.remarks = dto.remarks.trim();
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_REJECT',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { remarks: record.remarks },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async amend(
    publicId: string,
    dto: AmendCourseIntakeDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const current = await this.intakeModel.findOne({ where: { publicId } });
    if (!current) throw new NotFoundException('Course intake record not found.');

    if (
      current.status !== CourseIntakeStatus.APPROVED &&
      current.status !== CourseIntakeStatus.PUBLISHED
    ) {
      throw new BadRequestException(
        'Only APPROVED or PUBLISHED intake records can be amended into a new version.',
      );
    }

    const additional = dto.approvedAdditionalIntake ?? 0;
    const effective = dto.sanctionedIntake + additional;

    const amended = await this.sequelize.transaction(async (transaction) => {
      current.status = CourseIntakeStatus.SUPERSEDED;
      current.updatedBy = actor.id;
      await current.save({ transaction });

      return this.intakeModel.create(
        {
          collegeCourseOfferingId: current.collegeCourseOfferingId,
          sanctionedIntake: dto.sanctionedIntake,
          approvedAdditionalIntake: additional,
          effectiveTotalIntake: effective,
          approvalReference: dto.approvalReference.trim(),
          approvalDate: dto.approvalDate
            ? dto.approvalDate.slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          status: CourseIntakeStatus.APPROVED,
          versionNumber: current.versionNumber + 1,
          supersedesId: current.id,
          approvedBy: actor.id,
          approvedAt: new Date(),
          remarks: dto.remarks.trim(),
          createdBy: actor.id,
          updatedBy: actor.id,
        } as CourseIntake,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COURSE_INTAKE_AMEND',
      module: 'course_intakes',
      resourceType: 'course_intake',
      resourcePublicId: amended.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        supersededPublicId: current.publicId,
        previousVersion: current.versionNumber,
        newVersion: amended.versionNumber,
        previousTotal: current.effectiveTotalIntake,
        newTotal: amended.effectiveTotalIntake,
        approvalReference: amended.approvalReference,
      },
      meta,
    });

    return this.findOne(amended.publicId, actor);
  }

  private serialize(r: CourseIntake) {
    return {
      publicId: r.publicId,
      sanctionedIntake: r.sanctionedIntake,
      approvedAdditionalIntake: r.approvedAdditionalIntake,
      effectiveTotalIntake: r.effectiveTotalIntake,
      approvalReference: r.approvalReference,
      approvalDate: r.approvalDate,
      additionalIntakeReference: r.additionalIntakeReference,
      status: r.status,
      versionNumber: r.versionNumber,
      verifiedAt: r.verifiedAt,
      approvedAt: r.approvedAt,
      remarks: r.remarks,
      offering: r.offering
        ? {
            publicId: r.offering.publicId,
            academicYear: r.offering.academicYear
              ? {
                  publicId: r.offering.academicYear.publicId,
                  code: r.offering.academicYear.code,
                  name: r.offering.academicYear.name,
                }
              : null,
            college: r.offering.collegeCourse?.college
              ? {
                  publicId: r.offering.collegeCourse.college.publicId,
                  collegeCode: r.offering.collegeCourse.college.collegeCode,
                  name: r.offering.collegeCourse.college.name,
                }
              : null,
            course: r.offering.collegeCourse?.course
              ? {
                  publicId: r.offering.collegeCourse.course.publicId,
                  programmeCode: r.offering.collegeCourse.course.programmeCode,
                  programmeName: r.offering.collegeCourse.course.programmeName,
                }
              : null,
          }
        : null,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}
