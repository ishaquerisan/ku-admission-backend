import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import {
  Affiliation,
  AffiliationVerificationStatus,
} from './models/affiliation.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import {
  CollegeCourseOffering,
  OfferingApprovalStatus,
  OfferingStatus,
} from '../college-courses/models/college-course-offering.model';
import { CollegesService } from '../colleges/colleges.service';
import {
  CreateAffiliationDto,
  QueryAffiliationsDto,
  UpdateAffiliationDto,
  VerifyAffiliationDto,
} from './dto/affiliations.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class AffiliationsService {
  constructor(
    @InjectModel(Affiliation)
    private readonly affiliationModel: typeof Affiliation,
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(Course) private readonly courseModel: typeof Course,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    private readonly collegesService: CollegesService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: QueryAffiliationsDto, actor: AuthenticatedUser) {
    const where: WhereOptions = {};

    if (isCollegeScopedActor(actor)) {
      const allowedIds = await this.collegesService.getAssignedCollegeIdsForUser(
        actor.id,
      );
      if (allowedIds.length === 0) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      where.collegeId = { [Op.in]: allowedIds };
    }

    if (query.collegePublicId) {
      const college = await this.collegeModel.findOne({
        where: { publicId: query.collegePublicId },
      });
      if (!college) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      await this.collegesService.assertCollegeAccess(actor, college.id);
      where.collegeId = college.id;
    }

    if (query.verificationStatus) {
      where.verificationStatus = query.verificationStatus;
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.affiliationModel.findAndCountAll({
      where,
      include: [College, Course],
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((a) => this.serialize(a)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string, actor: AuthenticatedUser) {
    const affiliation = await this.affiliationModel.findOne({
      where: { publicId },
      include: [College, Course],
    });
    if (!affiliation) throw new NotFoundException('Affiliation record not found.');
    await this.collegesService.assertCollegeAccess(actor, affiliation.collegeId);
    return this.serialize(affiliation);
  }

  async create(
    dto: CreateAffiliationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    this.validateDateRange(dto.validFrom, dto.validTo);

    const college = await this.collegeModel.findOne({
      where: { publicId: dto.collegePublicId },
    });
    if (!college) throw new BadRequestException('College not found.');

    let courseId: number | null = null;
    if (dto.coursePublicId) {
      const course = await this.courseModel.findOne({
        where: { publicId: dto.coursePublicId },
      });
      if (!course) throw new BadRequestException('Course not found.');
      courseId = course.id;
    }

    const record = await this.affiliationModel.create({
      collegeId: college.id,
      courseId,
      authority: dto.authority.trim(),
      referenceNumber: dto.referenceNumber.trim(),
      approvalDate: dto.approvalDate.slice(0, 10),
      validFrom: dto.validFrom.slice(0, 10),
      validTo: dto.validTo.slice(0, 10),
      documentReference: dto.documentReference?.trim() || null,
      verificationStatus: AffiliationVerificationStatus.PENDING,
      remarks: dto.remarks?.trim() || null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as Affiliation);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'AFFILIATION_CREATE',
      module: 'affiliations',
      resourceType: 'affiliation',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { referenceNumber: record.referenceNumber, collegeCode: college.collegeCode },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async update(
    publicId: string,
    dto: UpdateAffiliationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.affiliationModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Affiliation record not found.');

    const nextFrom = dto.validFrom ? dto.validFrom.slice(0, 10) : record.validFrom;
    const nextTo = dto.validTo ? dto.validTo.slice(0, 10) : record.validTo;
    this.validateDateRange(nextFrom, nextTo);

    if (dto.authority !== undefined) record.authority = dto.authority.trim();
    if (dto.referenceNumber !== undefined) record.referenceNumber = dto.referenceNumber.trim();
    if (dto.approvalDate !== undefined) record.approvalDate = dto.approvalDate.slice(0, 10);
    record.validFrom = nextFrom;
    record.validTo = nextTo;
    if (dto.documentReference !== undefined) {
      record.documentReference = dto.documentReference.trim() || null;
    }
    if (dto.remarks !== undefined) record.remarks = dto.remarks.trim() || null;
    record.updatedBy = actor.id;
    await record.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'AFFILIATION_UPDATE',
      module: 'affiliations',
      resourceType: 'affiliation',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { referenceNumber: record.referenceNumber },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  async verify(
    publicId: string,
    dto: VerifyAffiliationDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const record = await this.affiliationModel.findOne({ where: { publicId } });
    if (!record) throw new NotFoundException('Affiliation record not found.');

    record.verificationStatus = dto.verificationStatus;
    record.verifiedBy = actor.id;
    record.verifiedAt = new Date();
    if (dto.remarks !== undefined) record.remarks = dto.remarks.trim() || null;
    record.updatedBy = actor.id;
    await record.save();

    // If an affiliation is cancelled/rejected/expired/reverted to pending,
    // automatically revert any linked approved/active offerings back to PENDING_APPROVAL.
    let revertedOfferingsCount = 0;
    if (dto.verificationStatus !== AffiliationVerificationStatus.VERIFIED) {
      const [affected] = await this.offeringModel.update(
        {
          offeringStatus: OfferingStatus.PENDING_APPROVAL,
          approvalStatus: OfferingApprovalStatus.PENDING,
          updatedBy: actor.id,
        },
        {
          where: {
            affiliationId: record.id,
            [Op.or]: [
              { offeringStatus: OfferingStatus.ACTIVE },
              { approvalStatus: OfferingApprovalStatus.APPROVED },
            ],
          },
        },
      );
      revertedOfferingsCount = affected;
    }

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'AFFILIATION_VERIFY',
      module: 'affiliations',
      resourceType: 'affiliation',
      resourcePublicId: record.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        verificationStatus: dto.verificationStatus,
        revertedOfferingsCount,
      },
      meta,
    });

    return this.findOne(record.publicId, actor);
  }

  private validateDateRange(validFrom: string, validTo: string): void {
    const start = new Date(validFrom);
    const end = new Date(validTo);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException('Invalid validity date format.');
    }
    if (end < start) {
      throw new BadRequestException('Valid-to date cannot be earlier than valid-from date.');
    }
  }

  private serialize(a: Affiliation) {
    return {
      publicId: a.publicId,
      authority: a.authority,
      referenceNumber: a.referenceNumber,
      approvalDate: a.approvalDate,
      validFrom: a.validFrom,
      validTo: a.validTo,
      documentReference: a.documentReference,
      verificationStatus: a.verificationStatus,
      verifiedAt: a.verifiedAt,
      remarks: a.remarks,
      college: a.college
        ? {
            publicId: a.college.publicId,
            collegeCode: a.college.collegeCode,
            name: a.college.name,
          }
        : null,
      course: a.course
        ? {
            publicId: a.course.publicId,
            programmeCode: a.course.programmeCode,
            programmeName: a.course.programmeName,
          }
        : null,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    };
  }
}
