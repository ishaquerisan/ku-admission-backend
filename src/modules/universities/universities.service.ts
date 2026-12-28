import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { UniversityProfile } from './models/university-profile.model';
import { UpdateUniversityProfileDto } from './dto/universities.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequestMeta } from '../../common/utils/security.util';

@Injectable()
export class UniversitiesService {
  constructor(
    @InjectModel(UniversityProfile)
    private readonly universityProfileModel: typeof UniversityProfile,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getProfile() {
    const profile = await this.universityProfileModel.findOne({
      order: [['id', 'ASC']],
    });
    if (!profile) {
      throw new NotFoundException('University profile has not been initialized.');
    }
    return this.serialize(profile);
  }

  async updateProfile(
    dto: UpdateUniversityProfileDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const profile = await this.universityProfileModel.findOne({
      order: [['id', 'ASC']],
    });
    if (!profile) {
      throw new NotFoundException('University profile has not been initialized.');
    }

    const before = {
      universityName: profile.universityName,
      officialEmail: profile.officialEmail,
      officialPhone: profile.officialPhone,
      website: profile.website,
    };

    Object.assign(profile, {
      ...(dto.universityName !== undefined ? { universityName: dto.universityName.trim() } : {}),
      ...(dto.shortName !== undefined ? { shortName: dto.shortName.trim() } : {}),
      ...(dto.addressLine1 !== undefined ? { addressLine1: dto.addressLine1.trim() } : {}),
      ...(dto.addressLine2 !== undefined ? { addressLine2: dto.addressLine2.trim() || null } : {}),
      ...(dto.district !== undefined ? { district: dto.district.trim() } : {}),
      ...(dto.state !== undefined ? { state: dto.state.trim() } : {}),
      ...(dto.country !== undefined ? { country: dto.country.trim() } : {}),
      ...(dto.pinCode !== undefined ? { pinCode: dto.pinCode.trim() || null } : {}),
      ...(dto.officialEmail !== undefined ? { officialEmail: dto.officialEmail.trim().toLowerCase() } : {}),
      ...(dto.officialPhone !== undefined ? { officialPhone: dto.officialPhone.trim() } : {}),
      ...(dto.website !== undefined ? { website: dto.website.trim() || null } : {}),
      ...(dto.logoFileReference !== undefined ? { logoFileReference: dto.logoFileReference.trim() || null } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      updatedBy: actor.id,
    });

    await profile.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'UNIVERSITY_PROFILE_UPDATE',
      module: 'university_profile',
      resourceType: 'university_profile',
      resourcePublicId: profile.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: {
        before,
        after: {
          universityName: profile.universityName,
          officialEmail: profile.officialEmail,
          officialPhone: profile.officialPhone,
          website: profile.website,
        },
      },
      meta,
    });

    return this.serialize(profile);
  }

  private serialize(p: UniversityProfile) {
    return {
      publicId: p.publicId,
      universityName: p.universityName,
      shortName: p.shortName,
      universityCode: p.universityCode,
      addressLine1: p.addressLine1,
      addressLine2: p.addressLine2,
      district: p.district,
      state: p.state,
      country: p.country,
      pinCode: p.pinCode,
      officialEmail: p.officialEmail,
      officialPhone: p.officialPhone,
      website: p.website,
      logoFileReference: p.logoFileReference,
      isActive: p.isActive,
      updatedAt: p.updatedAt,
    };
  }
}
