import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { AuditLog, AuditOutcome } from './models/audit-log.model';
import { User } from '../users/models/user.model';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto';
import {
  buildPaginationMeta,
  redactSensitiveData,
  RequestMeta,
} from '../../common/utils/security.util';

export interface CreateAuditLogInput {
  actorUserId?: number | null;
  action: string;
  module: string;
  resourceType: string;
  resourcePublicId?: string | null;
  outcome: AuditOutcome;
  summary?: Record<string, unknown> | null;
  meta?: RequestMeta;
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(
    @InjectModel(AuditLog)
    private readonly auditLogModel: typeof AuditLog,
    @InjectModel(User)
    private readonly userModel: typeof User,
  ) {}

  async log(input: CreateAuditLogInput): Promise<void> {
    try {
      const sanitizedSummary = input.summary
        ? (redactSensitiveData(input.summary) as Record<string, unknown>)
        : null;

      await this.auditLogModel.create({
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        module: input.module,
        resourceType: input.resourceType,
        resourcePublicId: input.resourcePublicId ?? null,
        outcome: input.outcome,
        summary: sanitizedSummary,
        ipAddress: input.meta?.ipAddress ?? null,
        userAgent: input.meta?.userAgent ?? null,
        requestId: input.meta?.requestId ?? null,
      } as AuditLog);
    } catch (error) {
      // Never break primary business flow if audit logging fails, but log structured warning
      this.logger.error(
        `Failed to persist audit log (${input.module}:${input.action}): ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  }

  async findAll(query: QueryAuditLogsDto) {
    const where: WhereOptions = {};

    if (query.module) {
      where.module = query.module;
    }
    if (query.action) {
      where.action = { [Op.like]: `%${query.action}%` };
    }
    if (query.outcome) {
      where.outcome = query.outcome;
    }
    if (query.fromDate || query.toDate) {
      const dateCondition: Record<symbol, Date> = {};
      if (query.fromDate) {
        dateCondition[Op.gte] = new Date(query.fromDate);
      }
      if (query.toDate) {
        const endDate = new Date(query.toDate);
        if (query.toDate.length <= 10) {
          endDate.setUTCHours(23, 59, 59, 999);
        }
        dateCondition[Op.lte] = endDate;
      }
      where.createdAt = dateCondition;
    }
    if (query.actorPublicId) {
      const actor = await this.userModel.findOne({
        where: { publicId: query.actorPublicId },
        attributes: ['id'],
      });
      if (!actor) {
        return {
          items: [],
          meta: buildPaginationMeta(query.page, query.limit, 0),
        };
      }
      where.actorUserId = actor.id;
    }
    if (query.search) {
      const pattern = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { action: { [Op.like]: pattern } },
        { module: { [Op.like]: pattern } },
        { resourceType: { [Op.like]: pattern } },
        { resourcePublicId: { [Op.like]: pattern } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.auditLogModel.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'actor',
          attributes: ['publicId', 'fullName', 'email'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((row) => this.serialize(row)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string) {
    const log = await this.auditLogModel.findOne({
      where: { publicId },
      include: [
        {
          model: User,
          as: 'actor',
          attributes: ['publicId', 'fullName', 'email'],
          required: false,
        },
      ],
    });

    if (!log) {
      throw new NotFoundException('Audit log record not found.');
    }

    return this.serialize(log);
  }

  async findRecent(limit = 10) {
    const rows = await this.auditLogModel.findAll({
      include: [
        {
          model: User,
          as: 'actor',
          attributes: ['publicId', 'fullName', 'email'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit,
    });

    return rows.map((row) => this.serialize(row));
  }

  private serialize(log: AuditLog) {
    return {
      publicId: log.publicId,
      action: log.action,
      module: log.module,
      resourceType: log.resourceType,
      resourcePublicId: log.resourcePublicId,
      outcome: log.outcome,
      summary: log.summary,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      requestId: log.requestId,
      createdAt: log.createdAt,
      actor: log.actor
        ? {
            publicId: log.actor.publicId,
            fullName: log.actor.fullName,
            email: log.actor.email,
          }
        : null,
    };
  }
}
