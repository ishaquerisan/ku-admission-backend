import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { CollegeOperationsService } from './college-operations.service';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { JoiningStatus } from '../admission-confirmation/models/admission-confirmation.enums';
import { SpotSessionStatus } from './models/college-operations.enums';

describe('CollegeOperationsService (Level 10 security, TC, spot & messaging safeguards)', () => {
  const collegeAdminA: AuthenticatedUser = {
    id: 101,
    publicId: 'u-col-a',
    fullName: 'College A Admin',
    email: 'admin.a@ku-sample.ac.in',
    mobile: null,
    roles: [ROLE_CODES.COLLEGE_ADMIN],
    permissions: ['college.tc.issue', 'college.spot_admission.manage', 'college.messages.manage'],
  };

  const meta = { ipAddress: null, userAgent: null, requestId: null };

  function buildService(overrides: Record<string, unknown> = {}) {
    const collegesService = {
      getAssignedCollegeIdsForUser: jest.fn().mockResolvedValue([10]),
      assertCollegeAccess: jest.fn().mockImplementation(async (_actor, collegeId: number) => {
        if (collegeId !== 10) {
          throw new ForbiddenException('Cross-college access denied.');
        }
      }),
    };

    const defaults = {
      collegeModel: {},
      offeringModel: { findOne: jest.fn() },
      cycleModel: {},
      typeModel: {},
      applicationModel: { findOne: jest.fn() },
      rankListModel: { findAll: jest.fn() },
      rankListEntryModel: { findOne: jest.fn() },
      studentAllotmentModel: {},
      confirmationModel: { findOne: jest.fn() },
      defectMemoModel: {},
      transferModel: {},
      tcModel: { findOne: jest.fn(), create: jest.fn() },
      spotSessionModel: { findOne: jest.fn() },
      spotAllocationModel: { findOne: jest.fn(), create: jest.fn() },
      conversationModel: { findOne: jest.fn() },
      messageModel: { findAll: jest.fn() },
      collegesService,
      vacancyService: { computeCollegeVacancies: jest.fn() },
      statusService: {},
      auditLogsService: { log: jest.fn() },
      sequelize: {
        transaction: jest.fn().mockImplementation(async (fn) => fn({})),
      },
    };

    const deps = { ...defaults, ...overrides };

    return new CollegeOperationsService(
      deps.collegeModel as never,
      deps.offeringModel as never,
      deps.cycleModel as never,
      deps.typeModel as never,
      deps.applicationModel as never,
      deps.rankListModel as never,
      deps.rankListEntryModel as never,
      deps.studentAllotmentModel as never,
      deps.confirmationModel as never,
      deps.defectMemoModel as never,
      deps.transferModel as never,
      deps.tcModel as never,
      deps.spotSessionModel as never,
      deps.spotAllocationModel as never,
      deps.conversationModel as never,
      deps.messageModel as never,
      deps.collegesService as never,
      deps.vacancyService as never,
      deps.statusService as never,
      deps.auditLogsService as never,
      deps.sequelize as never,
    );
  }

  it('blocks College A from issuing a TC for a student belonging to College B', async () => {
    const service = buildService({
      confirmationModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 5,
          publicId: 'conf-5',
          collegeId: 20, // College B
          joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
        }),
      },
    });

    await expect(
      service.issueTransferCertificate(
        { confirmationPublicId: 'conf-5', reason: 'Transfer' },
        collegeAdminA,
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks TC issuance for a student who has never joined the college', async () => {
    const service = buildService({
      confirmationModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 6,
          publicId: 'conf-6',
          collegeId: 10,
          joiningStatus: JoiningStatus.NOT_JOINED,
        }),
      },
    });

    await expect(
      service.issueTransferCertificate(
        { confirmationPublicId: 'conf-6', reason: 'Withdrawal' },
        collegeAdminA,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks duplicate active TC issuance unless isReissue is true', async () => {
    const service = buildService({
      confirmationModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 7,
          publicId: 'conf-7',
          collegeId: 10,
          joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
        }),
      },
      tcModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 99,
          tcNumber: 'KU-TC-2026-ABC123',
          isActive: true,
        }),
      },
    });

    await expect(
      service.issueTransferCertificate(
        { confirmationPublicId: 'conf-7', reason: 'Duplicate request' },
        collegeAdminA,
        meta,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks spot admission allocation when session is closed or outside active window', async () => {
    const service = buildService({
      spotSessionModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 1,
          publicId: 'spot-1',
          collegeId: 10,
          status: SpotSessionStatus.CLOSED,
          startsAt: new Date(Date.now() - 3600_000),
          endsAt: new Date(Date.now() + 3600_000),
        }),
      },
    });

    await expect(
      service.allocateSpotSeat(
        'spot-1',
        {
          courseOfferingPublicId: 'off-1',
          applicationPublicId: 'app-1',
          poolCode: 'OPEN',
        },
        collegeAdminA,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks spot admission allocation when live vacancy is zero (prevents overbooking)', async () => {
    const service = buildService({
      spotSessionModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 2,
          publicId: 'spot-2',
          collegeId: 10,
          admissionTypeId: 1,
          admissionCycleId: 1,
          status: SpotSessionStatus.ACTIVE,
          startsAt: new Date(Date.now() - 3600_000),
          endsAt: new Date(Date.now() + 3600_000),
          allowOnlyPublishedRankCandidates: false,
          allowedPoolCodesJson: ['OPEN'],
        }),
      },
      offeringModel: {
        findOne: jest.fn().mockResolvedValue({ id: 50, publicId: 'off-50', collegeId: 10, courseId: 3 }),
      },
      applicationModel: {
        findOne: jest.fn().mockResolvedValue({ id: 300, publicId: 'app-300' }),
      },
      spotAllocationModel: {
        findOne: jest.fn().mockResolvedValue(null),
      },
      confirmationModel: {
        findOne: jest.fn().mockResolvedValue(null),
      },
      vacancyService: {
        computeCollegeVacancies: jest.fn().mockResolvedValue([
          {
            seatMatrixId: 77,
            pools: [
              {
                poolCode: 'OPEN',
                categoryCode: 'OPEN',
                seatType: 'REGULAR',
                vacancy: 0,
              },
            ],
          },
        ]),
      },
    });

    await expect(
      service.allocateSpotSeat(
        'spot-2',
        {
          courseOfferingPublicId: 'off-50',
          applicationPublicId: 'app-300',
          poolCode: 'OPEN',
        },
        collegeAdminA,
        meta,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('never exposes internal section notes to college users in conversation details', async () => {
    const findAllMessages = jest.fn().mockResolvedValue([
      {
        publicId: 'msg-1',
        senderSide: 'SECTION',
        body: 'Public reply',
        isInternalSectionNote: false,
        sentAt: new Date(),
        sender: { fullName: 'Section Officer' },
      },
    ]);

    const service = buildService({
      conversationModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 12,
          publicId: 'conv-12',
          collegeId: 10,
          unreadByCollege: false,
          unreadBySection: false,
          sectionName: 'UG Section',
          subject: 'Vacancy Query',
          save: jest.fn(),
        }),
      },
      messageModel: {
        findAll: findAllMessages,
      },
    });

    await service.getConversationDetails('conv-12', collegeAdminA);
    expect(findAllMessages).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          conversationId: 12,
          isInternalSectionNote: false,
        }),
      }),
    );
  });
});
