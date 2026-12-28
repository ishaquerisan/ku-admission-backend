import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AcademicStream } from './models/academic-stream.model';
import {
  CreateAcademicStreamDto,
  UpdateAcademicStreamDto,
  UpdateStreamStatusDto,
} from './dto/academic-streams.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequestMeta } from '../../common/utils/security.util';

@Injectable()
export class AcademicStreamsService {
  constructor(
    @InjectModel(AcademicStream)
    private readonly streamModel: typeof AcademicStream,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll() {
    const rows = await this.streamModel.findAll({
      order: [
        ['displayOrder', 'ASC'],
        ['streamName', 'ASC'],
      ],
    });
    return rows.map((s) => this.serialize(s));
  }

  async findOne(publicId: string) {
    const stream = await this.streamModel.findOne({ where: { publicId } });
    if (!stream) throw new NotFoundException('Academic stream not found.');
    return this.serialize(stream);
  }

  async create(
    dto: CreateAcademicStreamDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const code = dto.streamCode.trim().toUpperCase();
    const exists = await this.streamModel.findOne({ where: { streamCode: code } });
    if (exists) throw new ConflictException(`Stream '${code}' already exists.`);

    const stream = await this.streamModel.create({
      streamCode: code,
      streamName: dto.streamName.trim(),
      broadGroup: dto.broadGroup?.trim() || null,
      description: dto.description?.trim() || null,
      displayOrder: dto.displayOrder ?? 0,
      isActive: true,
    } as AcademicStream);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_STREAM_CREATE',
      module: 'academic_streams',
      resourceType: 'academic_stream',
      resourcePublicId: stream.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { streamCode: stream.streamCode, streamName: stream.streamName },
      meta,
    });

    return this.serialize(stream);
  }

  async update(
    publicId: string,
    dto: UpdateAcademicStreamDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const stream = await this.streamModel.findOne({ where: { publicId } });
    if (!stream) throw new NotFoundException('Academic stream not found.');

    if (dto.streamName !== undefined) stream.streamName = dto.streamName.trim();
    if (dto.broadGroup !== undefined) stream.broadGroup = dto.broadGroup.trim() || null;
    if (dto.description !== undefined) stream.description = dto.description.trim() || null;
    if (dto.displayOrder !== undefined) stream.displayOrder = dto.displayOrder;
    await stream.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_STREAM_UPDATE',
      module: 'academic_streams',
      resourceType: 'academic_stream',
      resourcePublicId: stream.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { streamCode: stream.streamCode, streamName: stream.streamName },
      meta,
    });

    return this.serialize(stream);
  }

  async updateStatus(
    publicId: string,
    dto: UpdateStreamStatusDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const stream = await this.streamModel.findOne({ where: { publicId } });
    if (!stream) throw new NotFoundException('Academic stream not found.');
    stream.isActive = dto.isActive;
    await stream.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'ACADEMIC_STREAM_STATUS_CHANGE',
      module: 'academic_streams',
      resourceType: 'academic_stream',
      resourcePublicId: stream.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { isActive: dto.isActive },
      meta,
    });

    return this.serialize(stream);
  }

  private serialize(s: AcademicStream) {
    return {
      publicId: s.publicId,
      streamCode: s.streamCode,
      streamName: s.streamName,
      broadGroup: s.broadGroup,
      description: s.description,
      displayOrder: s.displayOrder,
      isActive: s.isActive,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }
}
