import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { StudentProfile } from './models/student-profile.model';
import { StudentAddress } from './models/student-address.model';
import { User } from '../users/models/user.model';
import {
  QueryStudentProfilesDto,
  UpdateStudentProfileDto,
  UpsertStudentAddressesDto,
} from './dto/student-profiles.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class StudentProfilesService {
  constructor(
    @InjectModel(StudentProfile)
    private readonly profileModel: typeof StudentProfile,
    @InjectModel(StudentAddress)
    private readonly addressModel: typeof StudentAddress,
    @InjectModel(User) private readonly userModel: typeof User,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getOrCreateOwnProfile(actor: AuthenticatedUser) {
    let profile = await this.profileModel.findOne({
      where: { userId: actor.id },
      include: [User, StudentAddress],
    });

    if (!profile) {
      profile = await this.profileModel.create({
        userId: actor.id,
        fullName: actor.fullName,
        nationality: 'Indian',
      } as StudentProfile);
      profile = await this.profileModel.findByPk(profile.id, {
        include: [User, StudentAddress],
      });
    }

    return this.serializeProfile(profile!);
  }

  async updateOwnProfile(
    actor: AuthenticatedUser,
    dto: UpdateStudentProfileDto,
    meta: RequestMeta,
  ) {
    if (dto.dateOfBirth) {
      const dobStr = dto.dateOfBirth.slice(0, 10);
      const dob = new Date(`${dobStr}T00:00:00Z`);
      const now = new Date();
      const maxDob = new Date(
        Date.UTC(now.getUTCFullYear() - 16, now.getUTCMonth(), now.getUTCDate()),
      );
      if (Number.isNaN(dob.getTime()) || dob >= now) {
        throw new BadRequestException('Date of birth must be a valid past date.');
      }
      if (dob > maxDob) {
        throw new BadRequestException(
          'Applicant must be at least 16 years old.',
        );
      }
    }

    let profile = await this.profileModel.findOne({
      where: { userId: actor.id },
    });
    if (!profile) {
      profile = await this.profileModel.create({
        userId: actor.id,
        fullName: dto.fullName?.trim() || actor.fullName,
        nationality: 'Indian',
      } as StudentProfile);
    }

    if (dto.fullName !== undefined) profile.fullName = dto.fullName.trim();
    if (dto.dateOfBirth !== undefined) profile.dateOfBirth = dto.dateOfBirth.slice(0, 10);
    if (dto.gender !== undefined) profile.gender = dto.gender;
    if (dto.nationality !== undefined) profile.nationality = dto.nationality.trim();
    if (dto.placeOfBirth !== undefined) profile.placeOfBirth = dto.placeOfBirth.trim() || null;
    if (dto.alternateMobile !== undefined) profile.alternateMobile = dto.alternateMobile.trim() || null;
    if (dto.guardianName !== undefined) profile.guardianName = dto.guardianName.trim() || null;
    if (dto.guardianMobile !== undefined) profile.guardianMobile = dto.guardianMobile.trim() || null;
    await profile.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_PROFILE_UPDATE',
      module: 'student_profiles',
      resourceType: 'student_profile',
      resourcePublicId: profile.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.getOrCreateOwnProfile(actor);
  }

  async getOwnAddresses(actor: AuthenticatedUser) {
    const profile = await this.profileModel.findOne({
      where: { userId: actor.id },
      include: [StudentAddress],
    });
    if (!profile) return [];
    return (profile.addresses || []).map((a) => this.serializeAddress(a));
  }

  async upsertOwnAddresses(
    actor: AuthenticatedUser,
    dto: UpsertStudentAddressesDto,
    meta: RequestMeta,
  ) {
    let profile = await this.profileModel.findOne({ where: { userId: actor.id } });
    if (!profile) {
      profile = await this.profileModel.create({
        userId: actor.id,
        fullName: actor.fullName,
        nationality: 'Indian',
      } as StudentProfile);
    }

    await this.sequelize.transaction(async (transaction) => {
      for (const addr of dto.addresses) {
        const existing = await this.addressModel.findOne({
          where: {
            studentProfileId: profile!.id,
            addressType: addr.addressType,
          },
          transaction,
        });

        const payload = {
          addressLine1: addr.addressLine1.trim(),
          addressLine2: addr.addressLine2?.trim() || null,
          locality: addr.locality?.trim() || null,
          postOffice: addr.postOffice?.trim() || null,
          pinCode: addr.pinCode.trim(),
          district: addr.district.trim(),
          state: addr.state?.trim() || 'Kerala',
          countryCode: addr.countryCode?.trim() || 'IN',
        };

        if (existing) {
          Object.assign(existing, payload);
          await existing.save({ transaction });
        } else {
          await this.addressModel.create(
            {
              studentProfileId: profile!.id,
              addressType: addr.addressType,
              ...payload,
            } as StudentAddress,
            { transaction },
          );
        }
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_ADDRESSES_UPDATE',
      module: 'student_profiles',
      resourceType: 'student_profile',
      resourcePublicId: profile.publicId,
      outcome: AuditOutcome.SUCCESS,
      meta,
    });

    return this.getOwnAddresses(actor);
  }

  // --- Admin ---
  async adminList(query: QueryStudentProfilesDto) {
    const where: WhereOptions = {};
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { fullName: { [Op.like]: p } },
        { '$user.email$': { [Op.like]: p } },
        { '$user.mobile$': { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.profileModel.findAndCountAll({
      where,
      include: [
        {
          model: User,
          attributes: ['publicId', 'email', 'mobile', 'status', 'emailVerifiedAt', 'mobileVerifiedAt'],
          required: true,
        },
      ],
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset,
      subQuery: false,
    });

    return {
      items: rows.map((p) => this.serializeProfile(p)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async adminFindOne(studentPublicId: string) {
    const profile = await this.profileModel.findOne({
      where: { publicId: studentPublicId },
      include: [
        {
          model: User,
          attributes: ['publicId', 'email', 'mobile', 'status', 'emailVerifiedAt', 'mobileVerifiedAt'],
        },
        StudentAddress,
      ],
    });
    if (!profile) throw new NotFoundException('Student profile not found.');
    return this.serializeProfile(profile);
  }

  private serializeProfile(p: StudentProfile) {
    return {
      publicId: p.publicId,
      fullName: p.fullName,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender,
      nationality: p.nationality,
      placeOfBirth: p.placeOfBirth,
      alternateMobile: p.alternateMobile,
      guardianName: p.guardianName,
      guardianMobile: p.guardianMobile,
      email: p.user?.email ?? null,
      mobile: p.user?.mobile ?? null,
      accountStatus: p.user?.status ?? null,
      emailVerifiedAt: p.user?.emailVerifiedAt ?? null,
      mobileVerifiedAt: p.user?.mobileVerifiedAt ?? null,
      addresses: (p.addresses || []).map((a) => this.serializeAddress(a)),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  private serializeAddress(a: StudentAddress) {
    return {
      addressType: a.addressType,
      addressLine1: a.addressLine1,
      addressLine2: a.addressLine2,
      locality: a.locality,
      postOffice: a.postOffice,
      pinCode: a.pinCode,
      district: a.district,
      state: a.state,
      countryCode: a.countryCode,
    };
  }
}
