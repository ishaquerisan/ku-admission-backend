import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { CollegeCourse } from './models/college-course.model';
import {
  CollegeCourseOffering,
  OfferingApprovalStatus,
  OfferingStatus,
} from './models/college-course-offering.model';
import { College, CollegeStatus } from '../colleges/models/college.model';
import { Course, CourseStatus } from '../courses/models/course.model';
import { AcademicYear } from '../academic-years/models/academic-year.model';
import {
  Affiliation,
  AffiliationVerificationStatus,
} from '../affiliations/models/affiliation.model';
import { CollegesService } from '../colleges/colleges.service';
import {
  CreateCollegeCourseOfferingDto,
  QueryCollegeCourseOfferingsDto,
  UpdateCollegeCourseOfferingDto,
} from './dto/college-courses.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class CollegeCoursesService {
  constructor(
    @InjectModel(CollegeCourse)
    private readonly collegeCourseModel: typeof CollegeCourse,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(Course) private readonly courseModel: typeof Course,
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    @InjectModel(Affiliation)
    private readonly affiliationModel: typeof Affiliation,
    private readonly collegesService: CollegesService,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(
    query: QueryCollegeCourseOfferingsDto,
    actor: AuthenticatedUser,
    admissionTypeId?: number,
  ) {
    const where: WhereOptions = {};
    const ccWhere: WhereOptions = {};
    if (admissionTypeId) {
      where.admissionTypeId = admissionTypeId;
    }

    if (isCollegeScopedActor(actor)) {
      const allowedIds = await this.collegesService.getAssignedCollegeIdsForUser(
        actor.id,
      );
      if (allowedIds.length === 0) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      ccWhere.collegeId = { [Op.in]: allowedIds };
    }

    if (query.collegePublicId) {
      const college = await this.collegeModel.findOne({
        where: { publicId: query.collegePublicId },
      });
      if (!college) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      await this.collegesService.assertCollegeAccess(actor, college.id);
      ccWhere.collegeId = college.id;
    }

    if (query.coursePublicId) {
      const course = await this.courseModel.findOne({
        where: { publicId: query.coursePublicId },
      });
      if (!course) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      ccWhere.courseId = course.id;
    }

    if (query.academicYearPublicId) {
      const year = await this.academicYearModel.findOne({
        where: { publicId: query.academicYearPublicId },
      });
      if (!year) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      where.academicYearId = year.id;
    }

    if (query.offeringStatus) where.offeringStatus = query.offeringStatus;
    if (query.approvalStatus) where.approvalStatus = query.approvalStatus;
    if (query.capParticipation === 'true' || query.capParticipation === 'false') {
      where.capParticipation = query.capParticipation === 'true';
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.offeringModel.findAndCountAll({
      where,
      include: [
        {
          model: CollegeCourse,
          where: Object.keys(ccWhere).length > 0 ? ccWhere : undefined,
          required: true,
          include: [College, Course],
        },
        AcademicYear,
        Affiliation,
      ],
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((o) => this.serialize(o)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string, actor: AuthenticatedUser) {
    const offering = await this.offeringModel.findOne({
      where: { publicId },
      include: [
        { model: CollegeCourse, include: [College, Course] },
        AcademicYear,
        Affiliation,
      ],
    });
    if (!offering) throw new NotFoundException('College-course offering not found.');
    await this.collegesService.assertCollegeAccess(
      actor,
      offering.collegeCourse.collegeId,
    );
    return this.serialize(offering);
  }

  async create(
    dto: CreateCollegeCourseOfferingDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
    admissionTypeId?: number,
  ) {
    const [college, course, academicYear] = await Promise.all([
      this.collegeModel.findOne({ where: { publicId: dto.collegePublicId } }),
      this.courseModel.findOne({ where: { publicId: dto.coursePublicId } }),
      this.academicYearModel.findOne({
        where: { publicId: dto.academicYearPublicId },
      }),
    ]);

    if (!college) throw new BadRequestException('College not found.');
    if (!course) throw new BadRequestException('Course / programme not found.');
    if (!academicYear) throw new BadRequestException('Academic year not found.');

    const targetStatus = dto.offeringStatus ?? OfferingStatus.ACTIVE;
    if (targetStatus === OfferingStatus.ACTIVE) {
      if (college.status !== CollegeStatus.ACTIVE) {
        throw new BadRequestException(
          'Cannot create an active offering for an inactive college.',
        );
      }
      if (course.status !== CourseStatus.ACTIVE) {
        throw new BadRequestException(
          'Cannot create an active offering for an inactive course.',
        );
      }
    }

    const affiliationRequired = false;
    let affiliation: Affiliation | null = null;
    if (dto.affiliationPublicId) {
      affiliation = await this.affiliationModel.findOne({
        where: { publicId: dto.affiliationPublicId, collegeId: college.id },
      });
    }

    const created = await this.sequelize.transaction(async (transaction) => {
      let cc = await this.collegeCourseModel.findOne({
        where: { collegeId: college.id, courseId: course.id },
        transaction,
      });

      if (!cc) {
        cc = await this.collegeCourseModel.create(
          {
            collegeId: college.id,
            courseId: course.id,
            collegeProgrammeCode: dto.collegeProgrammeCode?.trim() || null,
            isActive: true,
            createdBy: actor.id,
            updatedBy: actor.id,
          } as CollegeCourse,
          { transaction },
        );
      }

      const duplicate = await this.offeringModel.findOne({
        where: { collegeCourseId: cc.id, academicYearId: academicYear.id },
        transaction,
      });
      if (duplicate) {
        throw new ConflictException(
          `An offering already exists for ${college.collegeCode} / ${course.programmeCode} in academic year ${academicYear.code}.`,
        );
      }

      return this.offeringModel.create(
        {
          collegeCourseId: cc.id,
          academicYearId: academicYear.id,
          admissionTypeId: admissionTypeId ?? null,
          offeringStatus: targetStatus,
          capParticipation: dto.capParticipation ?? course.defaultCapParticipation,
          isSelfFinancing: dto.isSelfFinancing ?? false,
          sanctionedSeats: dto.sanctionedSeats ?? null,
          affiliationRequired,
          affiliationId: affiliation?.id ?? null,
          approvalStatus:
            targetStatus === OfferingStatus.ACTIVE
              ? OfferingApprovalStatus.APPROVED
              : OfferingApprovalStatus.PENDING,
          remarks: dto.remarks?.trim() || null,
          createdBy: actor.id,
          updatedBy: actor.id,
        } as CollegeCourseOffering,
        { transaction },
      );
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_COURSE_OFFERING_CREATE',
      module: 'college_course_offerings',
      resourceType: 'college_course_offering',
      resourcePublicId: created.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        collegeCode: college.collegeCode,
        programmeCode: course.programmeCode,
        academicYear: academicYear.code,
        offeringStatus: created.offeringStatus,
      },
      meta,
    });

    return this.findOne(created.publicId, actor);
  }

  async update(
    publicId: string,
    dto: UpdateCollegeCourseOfferingDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const offering = await this.offeringModel.findOne({
      where: { publicId },
      include: [
        { model: CollegeCourse, include: [College, Course] },
        Affiliation,
      ],
    });
    if (!offering) throw new NotFoundException('College-course offering not found.');

    let affiliation: Affiliation | null = offering.affiliation ?? null;
    if (dto.affiliationPublicId !== undefined) {
      if (!dto.affiliationPublicId) {
        affiliation = null;
        offering.affiliationId = null;
      } else {
        affiliation = await this.affiliationModel.findOne({
          where: {
            publicId: dto.affiliationPublicId,
            collegeId: offering.collegeCourse.collegeId,
          },
        });
        if (!affiliation) {
          throw new BadRequestException(
            'Selected affiliation does not exist for this college.',
          );
        }
        offering.affiliationId = affiliation.id;
      }
    }

    const nextStatus = dto.offeringStatus ?? offering.offeringStatus;
    const nextApproval = dto.approvalStatus ?? offering.approvalStatus;

    offering.affiliationRequired = false;
    offering.offeringStatus = nextStatus;
    offering.approvalStatus = nextApproval;
    if (dto.capParticipation !== undefined) {
      offering.capParticipation = dto.capParticipation;
    }
    if (dto.isSelfFinancing !== undefined) {
      offering.isSelfFinancing = dto.isSelfFinancing;
    }
    if (dto.sanctionedSeats !== undefined) {
      offering.sanctionedSeats = dto.sanctionedSeats;
    }
    if (dto.remarks !== undefined) {
      offering.remarks = dto.remarks.trim() || null;
    }
    offering.updatedBy = actor.id;
    await offering.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_COURSE_OFFERING_UPDATE',
      module: 'college_course_offerings',
      resourceType: 'college_course_offering',
      resourcePublicId: offering.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        offeringStatus: offering.offeringStatus,
        approvalStatus: offering.approvalStatus,
      },
      meta,
    });

    return this.findOne(offering.publicId, actor);
  }

  assertValidAffiliationForActivation(affiliation: Affiliation | null): void {
    if (!affiliation) {
      throw new BadRequestException(
        'A verified, non-expired affiliation is required before activating or approving this offering.',
      );
    }
    if (affiliation.verificationStatus !== AffiliationVerificationStatus.VERIFIED) {
      throw new BadRequestException(
        `Affiliation '${affiliation.referenceNumber}' must be VERIFIED (current status: ${affiliation.verificationStatus}).`,
      );
    }
    const today = new Date().toISOString().slice(0, 10);
    if (affiliation.validTo < today) {
      throw new BadRequestException(
        `Affiliation '${affiliation.referenceNumber}' expired on ${affiliation.validTo}.`,
      );
    }
  }

  private serialize(o: CollegeCourseOffering) {
    return {
      publicId: o.publicId,
      offeringStatus: o.offeringStatus,
      capParticipation: o.capParticipation,
      isSelfFinancing: Boolean(o.isSelfFinancing),
      sanctionedSeats: o.sanctionedSeats ?? null,
      affiliationRequired: o.affiliationRequired,
      approvalStatus: o.approvalStatus,
      remarks: o.remarks,
      college: o.collegeCourse?.college
        ? {
            publicId: o.collegeCourse.college.publicId,
            collegeCode: o.collegeCourse.college.collegeCode,
            name: o.collegeCourse.college.name,
            district: o.collegeCourse.college.district,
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
      academicYear: o.academicYear
        ? {
            publicId: o.academicYear.publicId,
            code: o.academicYear.code,
            name: o.academicYear.name,
            status: o.academicYear.status,
          }
        : null,
      affiliation: o.affiliation
        ? {
            publicId: o.affiliation.publicId,
            referenceNumber: o.affiliation.referenceNumber,
            validFrom: o.affiliation.validFrom,
            validTo: o.affiliation.validTo,
            verificationStatus: o.affiliation.verificationStatus,
          }
        : null,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  }
}
