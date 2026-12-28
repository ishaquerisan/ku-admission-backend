import { BadRequestException } from '@nestjs/common';
import { CourseIntakesService } from './course-intakes.service';
import { CourseIntakeStatus } from './models/course-intake.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('CourseIntakesService (versioning & immutability)', () => {
  const actor: AuthenticatedUser = {
    id: 1,
    publicId: 'uni-1',
    fullName: 'Uni Admin',
    email: 'admin@kannuruniversity.ac.in',
    mobile: null,
    roles: ['SUPER_ADMIN'],
    permissions: ['course_intakes.update', 'course_intakes.amend'],
  };
  const meta = { ipAddress: '127.0.0.1', userAgent: 'jest', requestId: 'r-1' };

  it('blocks silent editing of an APPROVED intake record', async () => {
    const intakeModel = {
      findOne: jest.fn().mockResolvedValue({
        id: 1,
        publicId: 'intake-1',
        status: CourseIntakeStatus.APPROVED,
        offering: { collegeCourse: { collegeId: 10 } },
      }),
    };
    const collegesService = { assertCollegeAccess: jest.fn() };
    const service = new CourseIntakesService(
      intakeModel as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      collegesService as never,
      {} as never,
      { log: jest.fn() } as never,
    );

    await expect(
      service.update('intake-1', { sanctionedIntake: 50 }, actor, meta),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates a new version and supersedes the prior record on amend', async () => {
    const existing = {
      id: 10,
      publicId: 'intake-v1',
      collegeCourseOfferingId: 5,
      sanctionedIntake: 40,
      approvedAdditionalIntake: 0,
      effectiveTotalIntake: 40,
      status: CourseIntakeStatus.APPROVED,
      versionNumber: 1,
      updatedBy: null as number | null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const createdV2 = {
      id: 11,
      publicId: 'intake-v2',
      versionNumber: 2,
      effectiveTotalIntake: 50,
      approvalReference: 'UO/2026/99',
    };

    const intakeModel = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce({
          ...createdV2,
          sanctionedIntake: 40,
          approvedAdditionalIntake: 10,
          status: CourseIntakeStatus.APPROVED,
          offering: { collegeCourse: { collegeId: 1 } },
        }),
      create: jest.fn().mockResolvedValue(createdV2),
    };
    const sequelize = {
      transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) => cb({})),
    };
    const collegesService = { assertCollegeAccess: jest.fn() };
    const auditLogsService = { log: jest.fn() };

    const service = new CourseIntakesService(
      intakeModel as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      collegesService as never,
      sequelize as never,
      auditLogsService as never,
    );

    const result = await service.amend(
      'intake-v1',
      {
        sanctionedIntake: 40,
        approvedAdditionalIntake: 10,
        approvalReference: 'UO/2026/99',
        remarks: 'Syndicate additional seat order',
      },
      actor,
      meta,
    );

    expect(existing.status).toBe(CourseIntakeStatus.SUPERSEDED);
    expect(intakeModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        versionNumber: 2,
        supersedesId: 10,
        effectiveTotalIntake: 50,
      }),
      expect.anything(),
    );
    expect(result.versionNumber).toBe(2);
  });
});
