import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Application } from '../applications/models/application.model';
import { StudentProfile } from '../student-profiles/models/student-profile.model';
import { AdmissionCycle } from '../admissions-platform/models/admission-cycle.model';
import { CollegeCourseOffering, OfferingStatus } from '../college-courses/models/college-course-offering.model';
import { CollegeCourse } from '../college-courses/models/college-course.model';
import { College } from '../colleges/models/college.model';
import { Course } from '../courses/models/course.model';
import { PreferenceListVersion } from './models/preference-list-version.model';
import { StudentPreferenceEntry } from './models/student-preference-entry.model';
import { PreferenceListStatus } from './models/allotment.enums';
import {
  ReopenPreferenceDto,
  ReorderPreferencesDto,
  SaveStudentPreferencesDto,
} from './dto/allotment.dto';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditOutcome } from '../audit-logs/models/audit-log.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class PreferenceManagementService {
  constructor(
    @InjectModel(Application)
    private readonly appModel: typeof Application,
    @InjectModel(AdmissionCycle)
    private readonly cycleModel: typeof AdmissionCycle,
    @InjectModel(CollegeCourseOffering)
    private readonly offeringModel: typeof CollegeCourseOffering,
    @InjectModel(PreferenceListVersion)
    private readonly prefVersionModel: typeof PreferenceListVersion,
    @InjectModel(StudentPreferenceEntry)
    private readonly prefEntryModel: typeof StudentPreferenceEntry,
    private readonly sequelize: Sequelize,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listAvailableOfferings(cyclePublicId?: string) {
    const where: Record<string, unknown> = { offeringStatus: OfferingStatus.ACTIVE };
    if (cyclePublicId) {
      const cycle = await this.cycleModel.findOne({ where: { publicId: cyclePublicId } });
      if (cycle) {
        where.academicYearId = cycle.academicYearId;
      }
    }
    return this.offeringModel.findAll({
      where,
      include: [
        {
          model: CollegeCourse,
          required: true,
          include: [
            { model: College, attributes: ['publicId', 'collegeCode', 'name', 'district'] },
            { model: Course, attributes: ['publicId', 'programmeCode', 'programmeName'] },
          ],
        },
      ],
      order: [['id', 'ASC']],
    });
  }

  async listOwnPreferences(actor: AuthenticatedUser) {
    return this.prefVersionModel.findAll({
      include: [
        {
          model: Application,
          required: true,
          include: [{ model: StudentProfile, required: true, where: { userId: actor.id } }],
        },
        {
          model: StudentPreferenceEntry,
          include: [
            {
              model: CollegeCourseOffering,
              include: [{ model: CollegeCourse, include: [College, Course] }],
            },
          ],
        },
      ],
      order: [['versionNumber', 'DESC']],
    });
  }

  async savePreferences(dto: SaveStudentPreferencesDto, actor: AuthenticatedUser) {
    const app = await this.appModel.findOne({
      where: { publicId: dto.applicationPublicId },
      include: [StudentProfile],
    });
    if (!app) throw new NotFoundException('Application not found.');
    if (app.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only manage preferences for your own application.');
    }

    const cycle = await this.cycleModel.findOne({
      where: { publicId: dto.admissionCyclePublicId },
    });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');

    // Deduplicate and validate offering IDs
    const uniqueOfferingIds = [...new Set(dto.offeringPublicIds)];
    if (uniqueOfferingIds.length !== dto.offeringPublicIds.length) {
      throw new BadRequestException('Duplicate college-course offerings are not allowed in preferences.');
    }

    const offerings = await this.offeringModel.findAll({
      where: { publicId: { [Op.in]: uniqueOfferingIds }, offeringStatus: OfferingStatus.ACTIVE },
    });
    if (offerings.length !== uniqueOfferingIds.length) {
      throw new BadRequestException('One or more selected college-course offerings are invalid or inactive.');
    }
    const offeringByPublicId = new Map(offerings.map((o) => [o.publicId, o]));

    const latest = await this.prefVersionModel.findOne({
      where: { applicationId: app.id, admissionCycleId: cycle.id },
      order: [['versionNumber', 'DESC']],
    });

    if (latest && latest.status === PreferenceListStatus.LOCKED) {
      throw new BadRequestException(
        'Preference list is LOCKED and cannot be edited without an authorised reopen.',
      );
    }

    const saved = await this.sequelize.transaction(async (transaction) => {
      let version = latest;
      if (!version || version.status === PreferenceListStatus.SUPERSEDED) {
        version = await this.prefVersionModel.create(
          {
            applicationId: app.id,
            admissionCycleId: cycle.id,
            admissionTypeId: cycle.admissionTypeId,
            versionNumber: latest ? latest.versionNumber + 1 : 1,
            status: PreferenceListStatus.DRAFT,
            createdBy: actor.id,
          } as unknown as PreferenceListVersion,
          { transaction },
        );
      } else {
        await this.prefEntryModel.destroy({
          where: { preferenceListVersionId: version.id },
          transaction,
        });
      }

      if (uniqueOfferingIds.length > 0) {
        await this.prefEntryModel.bulkCreate(
          uniqueOfferingIds.map((pubId, idx) => ({
            preferenceListVersionId: version!.id,
            courseOfferingId: offeringByPublicId.get(pubId)!.id,
            priorityOrder: idx + 1,
            eligibilityStatus: 'ELIGIBLE',
            isActive: true,
          })) as unknown as StudentPreferenceEntry[],
          { transaction },
        );
      }

      return version;
    });

    return this.getPreferenceVersion(saved.publicId);
  }

  async reorderPreferences(
    prefPublicId: string,
    dto: ReorderPreferencesDto,
    actor: AuthenticatedUser,
  ) {
    const version = await this.getPreferenceVersion(prefPublicId);
    if (version.application?.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only reorder your own preferences.');
    }
    if (version.status === PreferenceListStatus.LOCKED) {
      throw new BadRequestException('Locked preference lists cannot be reordered.');
    }

    const uniqueIds = [...new Set(dto.offeringPublicIds)];
    const offerings = await this.offeringModel.findAll({
      where: { publicId: { [Op.in]: uniqueIds } },
    });
    const byPubId = new Map(offerings.map((o) => [o.publicId, o]));

    await this.sequelize.transaction(async (transaction) => {
      await this.prefEntryModel.destroy({
        where: { preferenceListVersionId: version.id },
        transaction,
      });
      await this.prefEntryModel.bulkCreate(
        uniqueIds
          .filter((id) => byPubId.has(id))
          .map((id, idx) => ({
            preferenceListVersionId: version.id,
            courseOfferingId: byPubId.get(id)!.id,
            priorityOrder: idx + 1,
            eligibilityStatus: 'ELIGIBLE',
            isActive: true,
          })) as unknown as StudentPreferenceEntry[],
        { transaction },
      );
    });

    return this.getPreferenceVersion(prefPublicId);
  }

  async submitOrLock(prefPublicId: string, lock: boolean, actor: AuthenticatedUser) {
    const version = await this.getPreferenceVersion(prefPublicId);
    if (version.application?.studentProfile?.userId !== actor.id) {
      throw new ForbiddenException('You can only submit/lock your own preferences.');
    }
    if ((version.entries ?? []).length === 0) {
      throw new BadRequestException('Add at least one college-course preference before submitting.');
    }

    const now = new Date();
    version.status = lock ? PreferenceListStatus.LOCKED : PreferenceListStatus.SUBMITTED;
    version.submittedAt = version.submittedAt ?? now;
    if (lock) version.lockedAt = now;
    await version.save();

    return this.getPreferenceVersion(prefPublicId);
  }

  async adminReopenPreference(
    prefPublicId: string,
    dto: ReopenPreferenceDto,
    actor: AuthenticatedUser,
  ) {
    const current = await this.getPreferenceVersion(prefPublicId);
    if (current.status !== PreferenceListStatus.LOCKED && current.status !== PreferenceListStatus.SUBMITTED) {
      throw new BadRequestException('Only SUBMITTED or LOCKED preference lists can be reopened.');
    }

    const next = await this.sequelize.transaction(async (transaction) => {
      await current.update({ status: PreferenceListStatus.SUPERSEDED }, { transaction });
      const created = await this.prefVersionModel.create(
        {
          applicationId: current.applicationId,
          admissionCycleId: current.admissionCycleId,
          admissionTypeId: current.admissionTypeId,
          versionNumber: current.versionNumber + 1,
          status: PreferenceListStatus.REOPENED,
          reopenReason: dto.reason.trim(),
          reopenedBy: actor.id,
          createdBy: actor.id,
        } as unknown as PreferenceListVersion,
        { transaction },
      );

      if ((current.entries ?? []).length > 0) {
        await this.prefEntryModel.bulkCreate(
          (current.entries ?? []).map((e) => ({
            preferenceListVersionId: created.id,
            courseOfferingId: e.courseOfferingId,
            priorityOrder: e.priorityOrder,
            eligibilityStatus: e.eligibilityStatus,
            isActive: true,
          })) as unknown as StudentPreferenceEntry[],
          { transaction },
        );
      }

      return created;
    });

    await this.auditLogsService.log({
      actorUserId: actor.id,
      action: 'STUDENT_PREFERENCE_REOPENED',
      module: 'allotment',
      resourceType: 'preference_list_version',
      resourcePublicId: next.publicId,
      outcome: AuditOutcome.SUCCESS,
      summary: { previousPublicId: prefPublicId, newVersion: next.versionNumber, reason: dto.reason },
    });

    return this.getPreferenceVersion(next.publicId);
  }

  async getPreferenceVersion(publicId: string): Promise<PreferenceListVersion> {
    const version = await this.prefVersionModel.findOne({
      where: { publicId },
      include: [
        { model: Application, include: [StudentProfile] },
        {
          model: StudentPreferenceEntry,
          include: [
            {
              model: CollegeCourseOffering,
              include: [{ model: CollegeCourse, include: [College, Course] }],
            },
          ],
        },
      ],
    });
    if (!version) throw new NotFoundException('Preference list version not found.');
    return version;
  }

  async adminListPreferences(cyclePublicId: string) {
    const cycle = await this.cycleModel.findOne({ where: { publicId: cyclePublicId } });
    if (!cycle) throw new NotFoundException('Admission cycle not found.');
    return this.prefVersionModel.findAll({
      where: { admissionCycleId: cycle.id },
      include: [
        { model: Application, include: [{ model: StudentProfile, attributes: ['fullName'] }] },
        { model: StudentPreferenceEntry },
      ],
      order: [['updatedAt', 'DESC']],
    });
  }
}
