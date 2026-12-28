import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import {
  AcademicYear,
  AcademicYearStatus,
} from './models/academic-year.model';
import {
  CreateAcademicYearDto,
  QueryAcademicYearsDto,
  UpdateAcademicYearDto,
} from './dto/academic-years.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class AcademicYearsService {
  constructor(
    @InjectModel(AcademicYear)
    private readonly academicYearModel: typeof AcademicYear,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: QueryAcademicYearsDto) {
    const where: WhereOptions = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      const pattern = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { name: { [Op.like]: pattern } },
        { code: { [Op.like]: pattern } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.academicYearModel.findAndCountAll({
      where,
      order: [
        ['isCurrent', 'DESC'],
        ['startDate', 'DESC'],
      ],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((row) => this.serialize(row)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string) {
    const year = await this.academicYearModel.findOne({ where: { publicId } });
    if (!year) {
      throw new NotFoundException('Academic year not found.');
    }
    return this.serialize(year);
  }

  async create(
    dto: CreateAcademicYearDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    this.validateDateRange(dto.startDate, dto.endDate);

    const code = dto.code.trim();
    const existing = await this.academicYearModel.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException(
        `Academic year with code '${code}' already exists.`,
      );
    }

    const year = await this.academicYearModel.create({
      name: dto.name.trim(),
      code,
      startDate: dto.startDate.slice(0, 10),
      endDate: dto.endDate.slice(0, 10),
      status: AcademicYearStatus.DRAFT,
      isCurrent: false,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as AcademicYear);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_YEAR_CREATE',
      module: 'academic_years',
      resourceType: 'academic_year',
      resourcePublicId: year.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        after: {
          name: year.name,
          code: year.code,
          startDate: year.startDate,
          endDate: year.endDate,
          status: year.status,
        },
      },
      meta,
    });

    return this.serialize(year);
  }

  async update(
    publicId: string,
    dto: UpdateAcademicYearDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const year = await this.academicYearModel.findOne({ where: { publicId } });
    if (!year) {
      throw new NotFoundException('Academic year not found.');
    }

    if (year.status === AcademicYearStatus.ARCHIVED) {
      throw new BadRequestException('Archived academic years cannot be modified.');
    }

    const nextStart = dto.startDate ? dto.startDate.slice(0, 10) : year.startDate;
    const nextEnd = dto.endDate ? dto.endDate.slice(0, 10) : year.endDate;
    this.validateDateRange(nextStart, nextEnd);

    const before = {
      name: year.name,
      startDate: year.startDate,
      endDate: year.endDate,
    };

    if (dto.name !== undefined) {
      year.name = dto.name.trim();
    }
    year.startDate = nextStart;
    year.endDate = nextEnd;
    year.updatedBy = actor.id;
    await year.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_YEAR_UPDATE',
      module: 'academic_years',
      resourceType: 'academic_year',
      resourcePublicId: year.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before,
        after: {
          name: year.name,
          startDate: year.startDate,
          endDate: year.endDate,
        },
      },
      meta,
    });

    return this.serialize(year);
  }

  async activate(
    publicId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const year = await this.academicYearModel.findOne({ where: { publicId } });
    if (!year) {
      throw new NotFoundException('Academic year not found.');
    }

    if (year.status === AcademicYearStatus.ARCHIVED) {
      throw new BadRequestException(
        'An archived academic year cannot be activated.',
      );
    }

    if (year.status === AcademicYearStatus.ACTIVE && year.isCurrent) {
      return this.serialize(year);
    }

    let previousCurrentCode: string | null = null;

    await this.sequelize.transaction(async (transaction) => {
      const previousActive = await this.academicYearModel.findOne({
        where: { isCurrent: true },
        transaction,
      });
      if (previousActive && previousActive.id !== year.id) {
        previousCurrentCode = previousActive.code;
        previousActive.isCurrent = false;
        if (previousActive.status === AcademicYearStatus.ACTIVE) {
          previousActive.status = AcademicYearStatus.CLOSED;
        }
        previousActive.updatedBy = actor.id;
        await previousActive.save({ transaction });
      }

      year.status = AcademicYearStatus.ACTIVE;
      year.isCurrent = true;
      year.updatedBy = actor.id;
      await year.save({ transaction });
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_YEAR_ACTIVATE',
      module: 'academic_years',
      resourceType: 'academic_year',
      resourcePublicId: year.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        activatedCode: year.code,
        previousCurrentCode,
      },
      meta,
    });

    return this.serialize(year);
  }

  async close(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const year = await this.academicYearModel.findOne({ where: { publicId } });
    if (!year) {
      throw new NotFoundException('Academic year not found.');
    }

    if (year.status !== AcademicYearStatus.ACTIVE) {
      throw new BadRequestException(
        'Only an ACTIVE academic year can be closed.',
      );
    }

    const previousStatus = year.status;
    year.status = AcademicYearStatus.CLOSED;
    year.isCurrent = false;
    year.updatedBy = actor.id;
    await year.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_YEAR_CLOSE',
      module: 'academic_years',
      resourceType: 'academic_year',
      resourcePublicId: year.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        code: year.code,
        before: { status: previousStatus },
        after: { status: year.status },
      },
      meta,
    });

    return this.serialize(year);
  }

  async archive(publicId: string, actor: AuthenticatedUser, meta: RequestMeta) {
    const year = await this.academicYearModel.findOne({ where: { publicId } });
    if (!year) {
      throw new NotFoundException('Academic year not found.');
    }

    if (year.status === AcademicYearStatus.ACTIVE || year.isCurrent) {
      throw new BadRequestException(
        'Close the active academic year before archiving it.',
      );
    }

    if (year.status === AcademicYearStatus.ARCHIVED) {
      return this.serialize(year);
    }

    const previousStatus = year.status;
    year.status = AcademicYearStatus.ARCHIVED;
    year.isCurrent = false;
    year.updatedBy = actor.id;
    await year.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_YEAR_ARCHIVE',
      module: 'academic_years',
      resourceType: 'academic_year',
      resourcePublicId: year.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        code: year.code,
        before: { status: previousStatus },
        after: { status: year.status },
      },
      meta,
    });

    return this.serialize(year);
  }

  private validateDateRange(startDate: string, endDate: string): void {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new BadRequestException('Invalid start or end date.');
    }
    if (start >= end) {
      throw new BadRequestException('Start date must be strictly before end date.');
    }
  }

  private serialize(year: AcademicYear) {
    return {
      publicId: year.publicId,
      name: year.name,
      code: year.code,
      startDate: year.startDate,
      endDate: year.endDate,
      status: year.status,
      isCurrent: year.isCurrent,
      createdAt: year.createdAt,
      updatedAt: year.updatedAt,
    };
  }
}
