import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { SectionAdminService } from './section-admin.service';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { SbiTransactionInternalStatus } from '../admission-confirmation/models/admission-confirmation.enums';
import {
  CorrectionRequestStatus,
  RefundRequestStatus,
  SectionMemoStatus,
} from './models/section-admin.enums';

describe('SectionAdminService (Level 11 maker-checker, refunds, corrections & profile safeguards)', () => {
  const staffA: AuthenticatedUser = {
    id: 501,
    publicId: 'sec-a',
    fullName: 'Section Officer A',
    email: 'section.a@ku-sample.ac.in',
    mobile: null,
    roles: [ROLE_CODES.SECTION_STAFF],
    permissions: [],
  };

  const staffB: AuthenticatedUser = {
    id: 502,
    publicId: 'sec-b',
    fullName: 'Section Approver B',
    email: 'section.b@ku-sample.ac.in',
    mobile: null,
    roles: [ROLE_CODES.SECTION_STAFF],
    permissions: [],
  };

  const meta = { ipAddress: null, userAgent: null, requestId: null };

  function buildService(overrides: Record<string, unknown> = {}) {
    const defaults = {
      cycleModel: {
        findOne: jest.fn().mockResolvedValue({ id: 1, admissionTypeId: 1, publicId: 'cyc-1', cycleName: 'UG 2026' }),
      },
      typeModel: {},
      applicationModel: { findOne: jest.fn() },
      profileModel: {},
      collegeModel: {},
      courseModel: {},
      allotmentModel: {},
      allotmentRoundModel: { findAll: jest.fn() },
      confirmationModel: { update: jest.fn() },
      applicationPaymentModel: { findOne: jest.fn(), create: jest.fn() },
      paymentTxModel: { findOne: jest.fn() },
      spotSessionModel: {},
      conversationModel: {},
      verificationModel: {},
      correctionModel: { findOne: jest.fn() },
      refundModel: { findAll: jest.fn(), findOne: jest.fn(), create: jest.fn() },
      trialModel: {},
      memoModel: { findOne: jest.fn() },
      specialRouteModel: {},
      specialRouteAppModel: {},
      auditLogsService: { log: jest.fn() },
      sequelize: {
        transaction: jest.fn().mockImplementation(async (fn) => fn({})),
      },
    };
    const d = { ...defaults, ...overrides };
    return new SectionAdminService(
      d.cycleModel as never,
      d.typeModel as never,
      d.applicationModel as never,
      d.applicationPaymentModel as never,
      d.profileModel as never,
      d.collegeModel as never,
      d.courseModel as never,
      d.allotmentModel as never,
      d.allotmentRoundModel as never,
      d.confirmationModel as never,
      d.paymentTxModel as never,
      d.spotSessionModel as never,
      d.conversationModel as never,
      d.verificationModel as never,
      d.correctionModel as never,
      d.refundModel as never,
      d.trialModel as never,
      d.memoModel as never,
      d.specialRouteModel as never,
      d.specialRouteAppModel as never,
      d.auditLogsService as never,
      d.sequelize as never,
    );
  }

  it('rejects disallowed profile fields during controlled profile editing', async () => {
    const service = buildService();
    await expect(
      service.controlledEditStudentProfile(
        'app-1',
        { fieldName: 'passwordHash', newValue: 'hacked', reason: 'test' },
        staffA,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks refund requests exceeding remaining refundable balance', async () => {
    const service = buildService({
      paymentTxModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 10,
          internalStatus: SbiTransactionInternalStatus.SUCCESS,
          serverVerified: true,
          requestedAmountInr: '1000.00',
          admissionConfirmationId: 5,
          admissionConfirmation: { applicationId: 99 },
        }),
      },
      refundModel: {
        findAll: jest.fn().mockResolvedValue([
          { requestedAmountInr: '600.00', approvedAmountInr: '600.00' },
        ]),
      },
    });

    await expect(
      service.createRefundRequest(
        {
          paymentTransactionPublicId: 'tx-10',
          requestedAmountInr: '500.00',
          reason: 'Over-refund attempt',
        },
        staffA,
        {},
        meta,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('enforces maker-checker on refund approval (requester cannot self-approve)', async () => {
    const service = buildService({
      refundModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'rfd-1',
          requestedBy: staffA.id,
          paidAmountInr: '1000.00',
          requestedAmountInr: '1000.00',
          status: RefundRequestStatus.REQUESTED,
        }),
      },
    });

    await expect(
      service.reviewRefundRequest(
        'rfd-1',
        { status: RefundRequestStatus.APPROVED, remarks: 'Self approve' },
        staffA,
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('requires verified finance/gateway reference when reconciling a refund as successful', async () => {
    const service = buildService({
      refundModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'rfd-2',
          requestedBy: staffA.id,
          paidAmountInr: '1000.00',
          requestedAmountInr: '1000.00',
          status: RefundRequestStatus.APPROVED,
        }),
      },
    });

    await expect(
      service.reviewRefundRequest(
        'rfd-2',
        { status: RefundRequestStatus.RECONCILED_SUCCESS, remarks: 'Done without ref' },
        staffB,
        meta,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces maker-checker on Re-admit / Reconsider memo approval', async () => {
    const service = buildService({
      memoModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'memo-1',
          memoType: 'RE_ADMIT',
          createdBy: staffA.id,
          status: SectionMemoStatus.PENDING_APPROVAL,
        }),
      },
    });

    await expect(
      service.decideMemo(
        'memo-1',
        { action: 'APPROVE_AND_ISSUE', remarks: 'Self approve' },
        { ...staffA, roles: [] },
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('applies actual profile field update when approving a correction request', async () => {
    const profileSave = jest.fn().mockResolvedValue(undefined);
    const reqSave = jest.fn().mockResolvedValue(undefined);
    const profile = { fullName: 'Old Name', save: profileSave };
    const reqRecord = {
      publicId: 'cor-1',
      requestNumber: 'COR-1',
      fieldName: 'fullName',
      existingValue: 'Old Name',
      requestedValue: 'Corrected Name',
      affectsEligibilityOrIndex: false,
      status: CorrectionRequestStatus.SUBMITTED,
      application: { studentProfile: profile },
      save: reqSave,
    };

    const service = buildService({
      correctionModel: { findOne: jest.fn().mockResolvedValue(reqRecord) },
    });

    await service.decideCorrectionRequest(
      'cor-1',
      { decision: CorrectionRequestStatus.APPROVED, remarks: 'Verified with SSLC' },
      staffB,
      meta,
    );

    expect(profile.fullName).toBe('Corrected Name');
    expect(profileSave).toHaveBeenCalled();
    expect(reqRecord.status).toBe(CorrectionRequestStatus.APPLIED);
  });
});
