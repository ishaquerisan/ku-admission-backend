import { BadRequestException } from '@nestjs/common';
import { StudentRegistrationService } from './student-registration.service';
import {
  ApplicationWindowConfig,
  ApplicationWindowStatus,
} from '../applications/models/application-window-config.model';

describe('StudentRegistrationService (registration window link validation)', () => {
  const buildService = (windowRecord: Partial<ApplicationWindowConfig> | null) => {
    const windowModel = {
      findOne: jest.fn().mockResolvedValue(windowRecord),
    };
    return new StudentRegistrationService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      windowModel as never,
      {} as never,
      {} as never,
      {} as never,
    );
  };

  it('returns valid=true when window is OPEN and within opensAt..closesAt', async () => {
    const now = Date.now();
    const service = buildService({
      publicId: 'win-open-1',
      applicationRouteCode: 'CAP_FYUGP',
      routeName: 'Centralised Allotment Process (FYUGP)',
      opensAt: new Date(now - 60_000),
      closesAt: new Date(now + 3_600_000),
      status: ApplicationWindowStatus.OPEN,
      allowNewApplications: true,
      academicYear: {
        publicId: 'ay-1',
        code: '2026-27',
        name: 'Academic Year 2026-27',
      } as never,
    });

    const result = await service.getRegistrationWindowStatus('win-open-1');
    expect(result.valid).toBe(true);
    expect(result.reasonCode).toBeNull();
    expect(result.window?.publicId).toBe('win-open-1');
  });

  it('marks registration link invalid (WINDOW_EXPIRED) after closesAt has passed', async () => {
    const now = Date.now();
    const service = buildService({
      publicId: 'win-expired-1',
      applicationRouteCode: 'CAP_FYUGP',
      routeName: 'Centralised Allotment Process (FYUGP)',
      opensAt: new Date(now - 7_200_000),
      closesAt: new Date(now - 1_000),
      status: ApplicationWindowStatus.OPEN,
      allowNewApplications: true,
    });

    const result = await service.getRegistrationWindowStatus('win-expired-1');
    expect(result.valid).toBe(false);
    expect(result.reasonCode).toBe('WINDOW_EXPIRED');
  });

  it('marks registration link invalid (WINDOW_NOT_OPEN_YET) before opensAt', async () => {
    const now = Date.now();
    const service = buildService({
      publicId: 'win-future-1',
      applicationRouteCode: 'CAP_FYUGP',
      routeName: 'Centralised Allotment Process (FYUGP)',
      opensAt: new Date(now + 3_600_000),
      closesAt: new Date(now + 7_200_000),
      status: ApplicationWindowStatus.OPEN,
      allowNewApplications: true,
    });

    const result = await service.getRegistrationWindowStatus('win-future-1');
    expect(result.valid).toBe(false);
    expect(result.reasonCode).toBe('WINDOW_NOT_OPEN_YET');
  });

  it('marks registration link invalid (WINDOW_CLOSED) when status is CLOSED', async () => {
    const now = Date.now();
    const service = buildService({
      publicId: 'win-closed-1',
      applicationRouteCode: 'CAP_FYUGP',
      routeName: 'Centralised Allotment Process (FYUGP)',
      opensAt: new Date(now - 60_000),
      closesAt: new Date(now + 3_600_000),
      status: ApplicationWindowStatus.CLOSED,
      allowNewApplications: true,
    });

    const result = await service.getRegistrationWindowStatus('win-closed-1');
    expect(result.valid).toBe(false);
    expect(result.reasonCode).toBe('WINDOW_CLOSED');
  });

  it('marks registration link invalid (WINDOW_NOT_FOUND) when link ID does not exist', async () => {
    const service = buildService(null);
    const result = await service.getRegistrationWindowStatus('non-existent-id');
    expect(result.valid).toBe(false);
    expect(result.reasonCode).toBe('WINDOW_NOT_FOUND');
    expect(result.window).toBeNull();
  });

  it('rejects student registration submission when windowPublicId is past closesAt', async () => {
    const now = Date.now();
    const service = buildService({
      publicId: 'win-expired-2',
      applicationRouteCode: 'CAP_FYUGP',
      routeName: 'Centralised Allotment Process (FYUGP)',
      opensAt: new Date(now - 7_200_000),
      closesAt: new Date(now - 5_000),
      status: ApplicationWindowStatus.OPEN,
      allowNewApplications: true,
    });

    await expect(
      service.register(
        {
          fullName: 'Ananya Krishnan',
          email: 'ananya@example.com',
          mobile: '9876543210',
          password: 'SecurePassword123',
          consentAccepted: true,
          windowPublicId: 'win-expired-2',
        },
        { ipAddress: '127.0.0.1', userAgent: 'jest', requestId: 'req-1' },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
