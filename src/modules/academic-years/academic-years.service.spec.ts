import { BadRequestException } from '@nestjs/common';
import { AcademicYearsService } from './academic-years.service';
import { AcademicYearStatus } from './models/academic-year.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('AcademicYearsService', () => {
  const actor: AuthenticatedUser = {
    id: 1,
    publicId: 'actor-1',
    fullName: 'Super Admin',
    email: 'super@kannuruniversity.ac.in',
    mobile: null,
    roles: ['SUPER_ADMIN'],
    permissions: ['academic_years.create', 'academic_years.activate', 'academic_years.update'],
  };

  const meta = { ipAddress: '127.0.0.1', userAgent: 'jest', requestId: 'req-1' };

  it('rejects creation when startDate is not before endDate', async () => {
    const academicYearModel = { findOne: jest.fn(), create: jest.fn() };
    const sequelize = { transaction: jest.fn() };
    const auditLogsService = { log: jest.fn() };

    const service = new AcademicYearsService(
      academicYearModel as never,
      sequelize as never,
      auditLogsService as never,
    );

    await expect(
      service.create(
        {
          name: '2026–27',
          code: '2026-27',
          startDate: '2027-06-01',
          endDate: '2026-05-31',
        },
        actor,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces single current academic year when activating a new year', async () => {
    const previousActive = {
      id: 1,
      publicId: 'year-1',
      code: '2025-26',
      status: AcademicYearStatus.ACTIVE,
      isCurrent: true,
      updatedBy: null as number | null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const targetDraft = {
      id: 2,
      publicId: 'year-2',
      name: '2026–27',
      code: '2026-27',
      startDate: '2026-06-01',
      endDate: '2027-05-31',
      status: AcademicYearStatus.DRAFT,
      isCurrent: false,
      updatedBy: null as number | null,
      createdAt: new Date(),
      updatedAt: new Date(),
      save: jest.fn().mockResolvedValue(undefined),
    };

    const academicYearModel = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(targetDraft)
        .mockResolvedValueOnce(previousActive),
    };
    const sequelize = {
      transaction: jest.fn(async (cb: (tx: unknown) => Promise<void>) => cb({})),
    };
    const auditLogsService = { log: jest.fn().mockResolvedValue(undefined) };

    const service = new AcademicYearsService(
      academicYearModel as never,
      sequelize as never,
      auditLogsService as never,
    );

    const result = await service.activate('year-2', actor, meta);

    expect(previousActive.isCurrent).toBe(false);
    expect(previousActive.status).toBe(AcademicYearStatus.CLOSED);
    expect(targetDraft.isCurrent).toBe(true);
    expect(targetDraft.status).toBe(AcademicYearStatus.ACTIVE);
    expect(result.isCurrent).toBe(true);
    expect(auditLogsService.log).toHaveBeenCalled();
  });

  it('prevents archiving an active academic year directly', async () => {
    const activeYear = {
      id: 1,
      publicId: 'year-1',
      code: '2026-27',
      status: AcademicYearStatus.ACTIVE,
      isCurrent: true,
    };

    const academicYearModel = {
      findOne: jest.fn().mockResolvedValue(activeYear),
    };
    const sequelize = { transaction: jest.fn() };
    const auditLogsService = { log: jest.fn() };

    const service = new AcademicYearsService(
      academicYearModel as never,
      sequelize as never,
      auditLogsService as never,
    );

    await expect(service.archive('year-1', actor, meta)).rejects.toThrow(
      BadRequestException,
    );
  });
});
