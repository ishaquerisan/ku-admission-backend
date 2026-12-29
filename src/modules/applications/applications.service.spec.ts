import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApplicationsService } from './applications.service';
import { Application, ApplicationStatus } from './models/application.model';
import {
  ApplicationWindowConfig,
  ApplicationWindowStatus,
} from './models/application-window-config.model';
import { MarksStructureType } from '../board-stream-mappings/models/board-stream-subject.model';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('ApplicationsService (ownership, locking, window, marks)', () => {
  const studentA: AuthenticatedUser = {
    id: 101,
    publicId: 'student-a',
    fullName: 'Student A',
    email: 'a@example.com',
    mobile: '9999999991',
    roles: ['STUDENT'],
    permissions: ['applications.read_own'],
  };

  const service = new ApplicationsService(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  it('denies cross-student application access', () => {
    const otherStudentsApp = {
      studentProfile: { userId: 202 },
    } as unknown as Application;
    expect(() => service.assertOwnership(otherStudentsApp, studentA)).toThrow(
      ForbiddenException,
    );
  });

  it('blocks editing a submitted/locked application', () => {
    const submittedApp = {
      status: ApplicationStatus.AWAITING_PAYMENT,
      lockedAt: new Date(),
      version: 3,
    } as unknown as Application;
    expect(() => service.assertEditable(submittedApp)).toThrow(
      BadRequestException,
    );
  });

  it('rejects stale draft updates via optimistic locking', () => {
    const draftApp = {
      status: ApplicationStatus.DRAFT,
      lockedAt: null,
      version: 4,
    } as unknown as Application;
    expect(() => service.assertEditable(draftApp, 3)).toThrow(ConflictException);
  });

  it('rejects application creation when admission window is closed', () => {
    const closedWindow = {
      status: ApplicationWindowStatus.CLOSED,
      allowNewApplications: true,
      opensAt: new Date(Date.now() - 100000),
      closesAt: new Date(Date.now() + 100000),
    } as unknown as ApplicationWindowConfig;
    expect(() => service.assertWindowAllowsCreation(closedWindow)).toThrow(
      BadRequestException,
    );
  });

  it('validates subject obtained marks against server-derived Level 3 maximums', () => {
    const mapping = {
      boardSubjectName: 'Physics',
      marksStructureType: MarksStructureType.THEORY_PRACTICAL,
      theoryMaxMarks: 160,
      practicalMaxMarks: 40,
      internalMaxMarks: null,
      totalMaxMarks: 200,
    };

    expect(() =>
      service.validateSubjectMarkAgainstMapping(
        { theoryObtained: 170, practicalObtained: 30 },
        mapping,
      ),
    ).toThrow(BadRequestException);

    const valid = service.validateSubjectMarkAgainstMapping(
      { theoryObtained: 150, practicalObtained: 38 },
      mapping,
    );
    expect(valid.obtainedMarks).toBe(188);
  });
});
