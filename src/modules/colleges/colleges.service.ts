import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { College, CollegeStatus } from './models/college.model';
import { CollegeType } from './models/college-type.model';
import { ManagementType } from './models/management-type.model';
import { MinorityType } from './models/minority-type.model';
import { UserCollegeAssignment } from './models/user-college-assignment.model';
import { User } from '../users/models/user.model';
import { Role } from '../roles/models/role.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { Course } from '../courses/models/course.model';
import { ProgrammeCategory } from '../courses/models/programme-category.model';
import {
  AssignCollegeStaffDto,
  CreateCollegeDto,
  CreateLookupItemDto,
  QueryCollegesDto,
  UpdateCollegeDto,
  UpdateCollegeStatusDto,
  UpdateLookupItemDto,
} from './dto/colleges.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { isCollegeScopedActor } from '../../common/utils/college-scope.util';
import {
  buildPaginationMeta,
  RequestMeta,
} from '../../common/utils/security.util';

@Injectable()
export class CollegesService {
  constructor(
    @InjectModel(College) private readonly collegeModel: typeof College,
    @InjectModel(CollegeType) private readonly collegeTypeModel: typeof CollegeType,
    @InjectModel(ManagementType) private readonly managementTypeModel: typeof ManagementType,
    @InjectModel(MinorityType) private readonly minorityTypeModel: typeof MinorityType,
    @InjectModel(UserCollegeAssignment)
    private readonly userCollegeAssignmentModel: typeof UserCollegeAssignment,
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(CollegeCourse) private readonly collegeCourseModel: typeof CollegeCourse,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getAssignedCollegeIdsForUser(userId: number): Promise<number[]> {
    const assignments = await this.userCollegeAssignmentModel.findAll({
      where: { userId, revokedAt: null },
      attributes: ['collegeId'],
    });
    return assignments.map((a) => a.collegeId);
  }

  async assertCollegeAccess(actor: AuthenticatedUser, collegeId: number): Promise<void> {
    if (!isCollegeScopedActor(actor)) {
      return;
    }
    const allowedIds = await this.getAssignedCollegeIdsForUser(actor.id);
    if (!allowedIds.includes(collegeId)) {
      throw new ForbiddenException(
        'You are only authorized to access data for your assigned college.',
      );
    }
  }

  // --- Lookup Masters ---
  async listCollegeTypes() {
    const rows = await this.collegeTypeModel.findAll({ order: [['name', 'ASC']] });
    return rows.map((r) => this.serializeLookup(r));
  }

  async createCollegeType(dto: CreateLookupItemDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.collegeTypeModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`College type '${code}' already exists.`);
    const row = await this.collegeTypeModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      isActive: true,
    } as CollegeType);
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_TYPE_CREATE',
      module: 'college_types',
      resourceType: 'college_type',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: row.code, name: row.name },
      meta,
    });
    return this.serializeLookup(row);
  }

  async updateCollegeType(publicId: string, dto: UpdateLookupItemDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const row = await this.collegeTypeModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('College type not found.');
    if (dto.name !== undefined) row.name = dto.name.trim();
    if (dto.description !== undefined) row.description = dto.description.trim() || null;
    if (dto.isActive !== undefined) row.isActive = dto.isActive;
    await row.save();
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_TYPE_UPDATE',
      module: 'college_types',
      resourceType: 'college_type',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { name: row.name, isActive: row.isActive },
      meta,
    });
    return this.serializeLookup(row);
  }

  async listManagementTypes() {
    const rows = await this.managementTypeModel.findAll({ order: [['name', 'ASC']] });
    return rows.map((r) => this.serializeLookup(r));
  }

  async createManagementType(dto: CreateLookupItemDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.managementTypeModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Management type '${code}' already exists.`);
    const row = await this.managementTypeModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      isActive: true,
    } as ManagementType);
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'MANAGEMENT_TYPE_CREATE',
      module: 'management_types',
      resourceType: 'management_type',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { code: row.code, name: row.name },
      meta,
    });
    return this.serializeLookup(row);
  }

  async updateManagementType(publicId: string, dto: UpdateLookupItemDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const row = await this.managementTypeModel.findOne({ where: { publicId } });
    if (!row) throw new NotFoundException('Management type not found.');
    if (dto.name !== undefined) row.name = dto.name.trim();
    if (dto.description !== undefined) row.description = dto.description.trim() || null;
    if (dto.isActive !== undefined) row.isActive = dto.isActive;
    await row.save();
    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'MANAGEMENT_TYPE_UPDATE',
      module: 'management_types',
      resourceType: 'management_type',
      resourcePublicId: row.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { name: row.name, isActive: row.isActive },
      meta,
    });
    return this.serializeLookup(row);
  }

  async listMinorityTypes() {
    const rows = await this.minorityTypeModel.findAll({ order: [['name', 'ASC']] });
    return rows.map((r) => this.serializeLookup(r));
  }

  async createMinorityType(dto: CreateLookupItemDto) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.minorityTypeModel.findOne({ where: { code } });
    if (exists) throw new ConflictException(`Minority type '${code}' already exists.`);
    const row = await this.minorityTypeModel.create({
      code,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      isActive: true,
    } as MinorityType);
    return this.serializeLookup(row);
  }

  // --- Colleges CRUD ---
  async findAll(query: QueryCollegesDto, actor: AuthenticatedUser) {
    const where: WhereOptions = {};

    if (isCollegeScopedActor(actor)) {
      const allowedIds = await this.getAssignedCollegeIdsForUser(actor.id);
      if (allowedIds.length === 0) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      where.id = { [Op.in]: allowedIds };
    }

    if (query.status) where.status = query.status;
    if (query.district) where.district = { [Op.like]: `%${query.district.trim()}%` };
    if (query.taluk) where.taluk = { [Op.like]: `%${query.taluk.trim()}%` };
    if (query.minorityStatus === 'true' || query.minorityStatus === 'false') {
      where.minorityStatus = query.minorityStatus === 'true';
    }
    if (query.participatesInCap === 'true' || query.participatesInCap === 'false') {
      where.participatesInCap = query.participatesInCap === 'true';
    }
    if (query.collegeTypePublicId) {
      const ct = await this.collegeTypeModel.findOne({ where: { publicId: query.collegeTypePublicId } });
      if (!ct) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      where.collegeTypeId = ct.id;
    }
    if (query.managementTypePublicId) {
      const mt = await this.managementTypeModel.findOne({ where: { publicId: query.managementTypePublicId } });
      if (!mt) return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      where.managementTypeId = mt.id;
    }
    if (query.search) {
      const p = `%${query.search.trim()}%`;
      where[Op.or as unknown as string] = [
        { name: { [Op.like]: p } },
        { collegeCode: { [Op.like]: p } },
        { shortName: { [Op.like]: p } },
      ];
    }

    const offset = (query.page - 1) * query.limit;
    const { rows, count } = await this.collegeModel.findAndCountAll({
      where,
      include: [CollegeType, ManagementType, MinorityType],
      order: [['name', 'ASC']],
      limit: query.limit,
      offset,
    });

    return {
      items: rows.map((c) => this.serializeCollege(c)),
      meta: buildPaginationMeta(query.page, query.limit, count),
    };
  }

  async findOne(publicId: string, actor: AuthenticatedUser) {
    const college = await this.collegeModel.findOne({
      where: { publicId },
      include: [CollegeType, ManagementType, MinorityType],
    });
    if (!college) throw new NotFoundException('College not found.');
    await this.assertCollegeAccess(actor, college.id);
    return this.serializeCollege(college);
  }

  async create(dto: CreateCollegeDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const code = dto.collegeCode.trim().toUpperCase();
    const existing = await this.collegeModel.findOne({ where: { collegeCode: code } });
    if (existing) {
      throw new ConflictException(`College with code '${code}' already exists.`);
    }

    const collegeType = await this.collegeTypeModel.findOne({
      where: { publicId: dto.collegeTypePublicId, isActive: true },
    });
    if (!collegeType) throw new BadRequestException('Selected college type is invalid or inactive.');

    let managementTypeId: number | null = null;
    if (dto.managementTypePublicId) {
      const mt = await this.managementTypeModel.findOne({
        where: { publicId: dto.managementTypePublicId, isActive: true },
      });
      if (!mt) throw new BadRequestException('Selected management type is invalid or inactive.');
      managementTypeId = mt.id;
    }

    let minorityTypeId: number | null = null;
    if (dto.minorityStatus) {
      if (dto.minorityTypePublicId) {
        const min = await this.minorityTypeModel.findOne({
          where: { publicId: dto.minorityTypePublicId, isActive: true },
        });
        if (!min) throw new BadRequestException('Selected minority type is invalid or inactive.');
        minorityTypeId = min.id;
      }
    }

    const college = await this.collegeModel.create({
      collegeCode: code,
      name: dto.name.trim(),
      shortName: dto.shortName?.trim() || null,
      establishmentYear: dto.establishmentYear ?? null,
      collegeTypeId: collegeType.id,
      managementTypeId,
      minorityStatus: Boolean(dto.minorityStatus),
      minorityTypeId,
      managingCommunity: dto.managingCommunity?.trim() || null,
      institutionCategory: dto.institutionCategory?.trim() || null,
      addressLine1: dto.addressLine1.trim(),
      addressLine2: dto.addressLine2?.trim() || null,
      locality: dto.locality?.trim() || null,
      postOffice: dto.postOffice?.trim() || null,
      pinCode: dto.pinCode.trim(),
      district: dto.district.trim(),
      taluk: dto.taluk?.trim() || null,
      state: dto.state?.trim() || 'Kerala',
      country: dto.country?.trim() || 'India',
      officialEmail: dto.officialEmail.trim().toLowerCase(),
      officialPhone: dto.officialPhone.trim(),
      website: dto.website?.trim() || null,
      principalName: dto.principalName?.trim() || null,
      principalContact: dto.principalContact?.trim() || null,
      participatesInCap: dto.participatesInCap ?? true,
      hasManagementRoute: dto.hasManagementRoute ?? false,
      hasCommunityRoute: dto.hasCommunityRoute ?? false,
      status: dto.status ?? CollegeStatus.ACTIVE,
      internalRemarks: dto.internalRemarks?.trim() || null,
      createdBy: actor.id,
      updatedBy: actor.id,
    } as College);

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_CREATE',
      module: 'colleges',
      resourceType: 'college',
      resourcePublicId: college.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { collegeCode: college.collegeCode, name: college.name, district: college.district },
      meta,
    });

    return this.findOne(college.publicId, actor);
  }

  async update(publicId: string, dto: UpdateCollegeDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const college = await this.collegeModel.findOne({ where: { publicId } });
    if (!college) throw new NotFoundException('College not found.');

    if (dto.collegeTypePublicId) {
      const ct = await this.collegeTypeModel.findOne({ where: { publicId: dto.collegeTypePublicId, isActive: true } });
      if (!ct) throw new BadRequestException('Selected college type is invalid.');
      college.collegeTypeId = ct.id;
    }
    if (dto.managementTypePublicId !== undefined) {
      if (!dto.managementTypePublicId) {
        college.managementTypeId = null;
      } else {
        const mt = await this.managementTypeModel.findOne({ where: { publicId: dto.managementTypePublicId, isActive: true } });
        if (!mt) throw new BadRequestException('Selected management type is invalid.');
        college.managementTypeId = mt.id;
      }
    }
    if (dto.minorityStatus !== undefined) {
      college.minorityStatus = dto.minorityStatus;
      if (!dto.minorityStatus) {
        college.minorityTypeId = null;
      }
    }
    if (dto.minorityTypePublicId !== undefined && college.minorityStatus) {
      if (!dto.minorityTypePublicId) {
        college.minorityTypeId = null;
      } else {
        const min = await this.minorityTypeModel.findOne({ where: { publicId: dto.minorityTypePublicId, isActive: true } });
        if (!min) throw new BadRequestException('Selected minority type is invalid.');
        college.minorityTypeId = min.id;
      }
    }

    if (dto.name !== undefined) college.name = dto.name.trim();
    if (dto.shortName !== undefined) college.shortName = dto.shortName.trim() || null;
    if (dto.establishmentYear !== undefined) college.establishmentYear = dto.establishmentYear;
    if (dto.managingCommunity !== undefined) college.managingCommunity = dto.managingCommunity.trim() || null;
    if (dto.institutionCategory !== undefined) college.institutionCategory = dto.institutionCategory.trim() || null;
    if (dto.addressLine1 !== undefined) college.addressLine1 = dto.addressLine1.trim();
    if (dto.addressLine2 !== undefined) college.addressLine2 = dto.addressLine2.trim() || null;
    if (dto.locality !== undefined) college.locality = dto.locality.trim() || null;
    if (dto.postOffice !== undefined) college.postOffice = dto.postOffice.trim() || null;
    if (dto.pinCode !== undefined) college.pinCode = dto.pinCode.trim();
    if (dto.district !== undefined) college.district = dto.district.trim();
    if (dto.taluk !== undefined) college.taluk = dto.taluk.trim() || null;
    if (dto.state !== undefined) college.state = dto.state.trim();
    if (dto.officialEmail !== undefined) college.officialEmail = dto.officialEmail.trim().toLowerCase();
    if (dto.officialPhone !== undefined) college.officialPhone = dto.officialPhone.trim();
    if (dto.website !== undefined) college.website = dto.website.trim() || null;
    if (dto.principalName !== undefined) college.principalName = dto.principalName.trim() || null;
    if (dto.principalContact !== undefined) college.principalContact = dto.principalContact.trim() || null;
    if (dto.participatesInCap !== undefined) college.participatesInCap = dto.participatesInCap;
    if (dto.hasManagementRoute !== undefined) college.hasManagementRoute = dto.hasManagementRoute;
    if (dto.hasCommunityRoute !== undefined) college.hasCommunityRoute = dto.hasCommunityRoute;
    if (dto.internalRemarks !== undefined) college.internalRemarks = dto.internalRemarks.trim() || null;
    college.updatedBy = actor.id;
    await college.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_UPDATE',
      module: 'colleges',
      resourceType: 'college',
      resourcePublicId: college.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { collegeCode: college.collegeCode, name: college.name },
      meta,
    });

    return this.findOne(college.publicId, actor);
  }

  async updateStatus(publicId: string, dto: UpdateCollegeStatusDto, actor: AuthenticatedUser, meta: RequestMeta) {
    const college = await this.collegeModel.findOne({ where: { publicId } });
    if (!college) throw new NotFoundException('College not found.');
    const previous = college.status;
    college.status = dto.status;
    college.updatedBy = actor.id;
    await college.save();

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_STATUS_CHANGE',
      module: 'colleges',
      resourceType: 'college',
      resourcePublicId: college.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { before: previous, after: dto.status },
      meta,
    });

    return this.findOne(college.publicId, actor);
  }

  async getCollegeCourses(publicId: string, actor: AuthenticatedUser) {
    const college = await this.collegeModel.findOne({ where: { publicId } });
    if (!college) throw new NotFoundException('College not found.');
    await this.assertCollegeAccess(actor, college.id);

    const mappings = await this.collegeCourseModel.findAll({
      where: { collegeId: college.id },
      include: [{ model: Course, include: [ProgrammeCategory] }],
      order: [['createdAt', 'DESC']],
    });

    return mappings.map((m) => ({
      publicId: m.publicId,
      collegeProgrammeCode: m.collegeProgrammeCode,
      isActive: m.isActive,
      course: {
        publicId: m.course.publicId,
        programmeCode: m.course.programmeCode,
        programmeName: m.course.programmeName,
        programmeLevel: m.course.programmeLevel,
        categoryName: m.course.programmeCategory?.name ?? null,
        status: m.course.status,
      },
    }));
  }

  async getCollegeStaff(publicId: string, actor: AuthenticatedUser) {
    const college = await this.collegeModel.findOne({ where: { publicId } });
    if (!college) throw new NotFoundException('College not found.');
    await this.assertCollegeAccess(actor, college.id);

    const assignments = await this.userCollegeAssignmentModel.findAll({
      where: { collegeId: college.id, revokedAt: null },
      include: [{ model: User, include: [Role] }],
      order: [['isPrimary', 'DESC'], ['assignedAt', 'ASC']],
    });

    return assignments.map((a) => ({
      userPublicId: a.user.publicId,
      fullName: a.user.fullName,
      email: a.user.email,
      mobile: a.user.mobile,
      status: a.user.status,
      isPrimary: a.isPrimary,
      assignedAt: a.assignedAt,
      roles: (a.user.roles || []).map((r) => r.code),
    }));
  }

  async assignCollegeStaff(
    publicId: string,
    dto: AssignCollegeStaffDto,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const college = await this.collegeModel.findOne({ where: { publicId } });
    if (!college) throw new NotFoundException('College not found.');

    const userPublicIds = dto.staff.map((s) => s.userPublicId);
    const users =
      userPublicIds.length > 0
        ? await this.userModel.findAll({ where: { publicId: userPublicIds } })
        : [];
    if (users.length !== new Set(userPublicIds).size) {
      throw new BadRequestException('One or more specified users were not found.');
    }
    const userMap = new Map(users.map((u) => [u.publicId, u.id]));

    await this.sequelize.transaction(async (transaction) => {
      await this.userCollegeAssignmentModel.update(
        { revokedAt: new Date() },
        { where: { collegeId: college.id, revokedAt: null }, transaction },
      );

      if (dto.staff.length > 0) {
        await this.userCollegeAssignmentModel.bulkCreate(
          dto.staff.map((s) => ({
            userId: userMap.get(s.userPublicId)!,
            collegeId: college.id,
            isPrimary: Boolean(s.isPrimary),
            assignedBy: actor.id,
            assignedAt: new Date(),
          })) as UserCollegeAssignment[],
          { transaction },
        );
      }
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'COLLEGE_STAFF_ASSIGN',
      module: 'colleges',
      resourceType: 'college',
      resourcePublicId: college.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { assignedUserCount: dto.staff.length, userPublicIds },
      meta,
    });

    return this.getCollegeStaff(college.publicId, actor);
  }

  private serializeLookup(item: {
    publicId: string;
    code: string;
    name: string;
    description: string | null;
    isActive: boolean;
  }) {
    return {
      publicId: item.publicId,
      code: item.code,
      name: item.name,
      description: item.description,
      isActive: item.isActive,
    };
  }

  private serializeCollege(c: College) {
    return {
      publicId: c.publicId,
      collegeCode: c.collegeCode,
      name: c.name,
      shortName: c.shortName,
      establishmentYear: c.establishmentYear,
      collegeType: c.collegeType ? this.serializeLookup(c.collegeType) : null,
      managementType: c.managementType ? this.serializeLookup(c.managementType) : null,
      minorityStatus: c.minorityStatus,
      minorityType: c.minorityType ? this.serializeLookup(c.minorityType) : null,
      managingCommunity: c.managingCommunity,
      institutionCategory: c.institutionCategory,
      addressLine1: c.addressLine1,
      addressLine2: c.addressLine2,
      locality: c.locality,
      postOffice: c.postOffice,
      pinCode: c.pinCode,
      district: c.district,
      taluk: c.taluk,
      state: c.state,
      country: c.country,
      officialEmail: c.officialEmail,
      officialPhone: c.officialPhone,
      website: c.website,
      principalName: c.principalName,
      principalContact: c.principalContact,
      participatesInCap: c.participatesInCap,
      hasManagementRoute: c.hasManagementRoute,
      hasCommunityRoute: c.hasCommunityRoute,
      status: c.status,
      internalRemarks: c.internalRemarks,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    };
  }
}
