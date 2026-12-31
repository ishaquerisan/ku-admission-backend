import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PostAllotmentService } from './post-allotment.service';
import { ROLE_CODES } from '../../common/constants/permissions.constant';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  AllotmentResponseStatus,
  JoiningStatus,
  OverallDocumentVerificationStatus,
} from '../admission-confirmation/models/admission-confirmation.enums';
import {
  FinalDatasetStatus,
  PostLockAmendmentStatus,
  ReconciliationBucket,
} from './models/post-allotment.enums';

describe('PostAllotmentService (Level 12 reconciliation, dataset lock, amendments & idempotent exam hand-off)', () => {
  const uniAdmin: AuthenticatedUser = {
    id: 1,
    publicId: 'uni-1',
    fullName: 'University Admin',
    email: 'admin@kannuruniversity.ac.in',
    mobile: null,
    roles: [ROLE_CODES.UNIVERSITY_ADMIN],
    permissions: [],
  };

  const sectionOfficer: AuthenticatedUser = {
    id: 2,
    publicId: 'sec-2',
    fullName: 'Section Officer',
    email: 'section@kannuruniversity.ac.in',
    mobile: null,
    roles: [ROLE_CODES.SECTION_STAFF],
    permissions: [],
  };

  const meta = { ipAddress: null, userAgent: null, requestId: null };

  function buildService(overrides: Record<string, unknown> = {}) {
    const defaults = {
      cycleModel: {
        findOne: jest.fn().mockResolvedValue({ id: 1, admissionTypeId: 1, publicId: 'cyc-1', name: 'UG 2026' }),
      },
      typeModel: {},
      roundModel: {},
      allotmentModel: {},
      confirmationModel: { findAll: jest.fn() },
      applicationModel: {},
      collegeModel: {},
      offeringModel: {},
      spotAllocationModel: {},
      specialRouteModel: { findAll: jest.fn().mockResolvedValue([]) },
      rankListModel: {},
      rankListEntryModel: {},
      closeoutModel: {},
      quotaProposalModel: {},
      collegeSubmissionModel: {},
      datasetModel: { findOne: jest.fn() },
      joinedRecordModel: { findAll: jest.fn() },
      amendmentModel: { findOne: jest.fn() },
      handoffBatchModel: { findOne: jest.fn(), create: jest.fn() },
      collegesService: {},
      vacancyService: {},
      auditLogsService: { log: jest.fn() },
      sequelize: { transaction: jest.fn().mockImplementation(async (fn) => fn({})) },
    };
    const d = { ...defaults, ...overrides };
    return new PostAllotmentService(
      d.cycleModel as never,
      d.typeModel as never,
      d.roundModel as never,
      d.allotmentModel as never,
      d.confirmationModel as never,
      d.applicationModel as never,
      d.collegeModel as never,
      d.offeringModel as never,
      d.spotAllocationModel as never,
      d.specialRouteModel as never,
      d.rankListModel as never,
      d.rankListEntryModel as never,
      d.closeoutModel as never,
      d.quotaProposalModel as never,
      d.collegeSubmissionModel as never,
      d.datasetModel as never,
      d.joinedRecordModel as never,
      d.amendmentModel as never,
      d.handoffBatchModel as never,
      d.collegesService as never,
      d.vacancyService as never,
      d.auditLogsService as never,
      d.sequelize as never,
    );
  }

  it('includes ONLY permanently joined verified students in exam-ready bucket and holds temporary joined', async () => {
    const service = buildService({
      confirmationModel: {
        findAll: jest.fn().mockResolvedValue([
          {
            publicId: 'c-perm',
            applicationId: 1,
            collegeId: 10,
            responseStatus: AllotmentResponseStatus.ACCEPTED,
            joiningStatus: JoiningStatus.PERMANENTLY_JOINED,
            documentVerificationStatus: OverallDocumentVerificationStatus.VERIFIED,
            defectMemos: [],
            application: { applicationNumber: 'KU-001', studentProfile: { fullName: 'Asha' } },
            college: { collegeCode: 'KU-GCK', name: 'Brennen' },
            studentAllotment: {
              courseOfferingId: 5,
              poolCode: 'OPEN',
              categoryCode: 'OPEN',
              offering: { collegeCourse: { course: { programmeCode: 'BSC-MAT', programmeName: 'BSc Math' } } },
            },
          },
          {
            publicId: 'c-temp',
            applicationId: 2,
            collegeId: 10,
            responseStatus: AllotmentResponseStatus.ACCEPTED,
            joiningStatus: JoiningStatus.TEMPORARILY_JOINED,
            documentVerificationStatus: OverallDocumentVerificationStatus.VERIFIED,
            defectMemos: [],
            application: { applicationNumber: 'KU-002', studentProfile: { fullName: 'Babu' } },
            college: { collegeCode: 'KU-GCK', name: 'Brennen' },
            studentAllotment: {
              courseOfferingId: 5,
              poolCode: 'OPEN',
              categoryCode: 'OPEN',
              offering: { collegeCourse: { course: { programmeCode: 'BSC-MAT', programmeName: 'BSc Math' } } },
            },
          },
        ]),
      },
    });

    const result = await service.reconcileFinalJoinedStudents({});
    expect(result.counts.includedExamReady).toBe(1);
    expect(result.counts.held).toBe(1);
    expect(result.included[0].applicationNumber).toBe('KU-001');
    expect(result.held[0].applicationNumber).toBe('KU-002');
  });

  it('blocks locking a final dataset before it is APPROVED', async () => {
    const service = buildService({
      datasetModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'ds-1',
          status: FinalDatasetStatus.DRAFT_SNAPSHOT,
        }),
      },
    });

    await expect(
      service.lockFinalDataset('ds-1', { approvalReference: 'KU-ORD-1' }, uniAdmin, meta),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks exam export on non-LOCKED datasets', async () => {
    const service = buildService({
      datasetModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'ds-2',
          status: FinalDatasetStatus.APPROVED,
        }),
      },
    });

    await expect(
      service.exportExamReadyDataset('ds-2', { idempotencyKey: 'key-1' }, uniAdmin, meta),
    ).rejects.toThrow(BadRequestException);
  });

  it('replays existing batch on repeated exam export with same idempotencyKey (no duplicates)', async () => {
    const createBatch = jest.fn();
    const service = buildService({
      datasetModel: {
        findOne: jest.fn().mockResolvedValue({
          id: 9,
          publicId: 'ds-9',
          datasetCode: 'KU-FINAL-1-V1',
          versionNumber: 1,
          approvalReference: 'KU-ORD-9',
          status: FinalDatasetStatus.LOCKED,
        }),
      },
      handoffBatchModel: {
        findOne: jest.fn().mockResolvedValue({
          batchCode: 'EXM-1-AAA',
          exportedAt: new Date('2026-08-01T10:00:00Z'),
        }),
        create: createBatch,
      },
      joinedRecordModel: {
        findAll: jest.fn().mockResolvedValue([
          {
            reconciliationBucket: ReconciliationBucket.INCLUDED_EXAM_READY,
            examPayloadJson: { applicationNumber: 'KU-001', studentName: 'Asha' },
          },
        ]),
      },
    });

    const out = await service.exportExamReadyDataset(
      'ds-9',
      { idempotencyKey: 'idem-key-1' },
      uniAdmin,
      meta,
    );
    expect(out.idempotentReplay).toBe(true);
    expect(out.batchCode).toBe('EXM-1-AAA');
    expect(createBatch).not.toHaveBeenCalled();
  });

  it('enforces maker-checker on post-lock amendment approval', async () => {
    const service = buildService({
      amendmentModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'amd-1',
          requestedBy: sectionOfficer.id,
          status: PostLockAmendmentStatus.PENDING_APPROVAL,
        }),
      },
    });

    await expect(
      service.decidePostLockAmendment(
        'amd-1',
        { action: 'APPROVE', remarks: 'Self approve' },
        sectionOfficer,
        meta,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks duplicate approval of an already approved quota proposal', async () => {
    const service = buildService({
      quotaProposalModel: {
        findOne: jest.fn().mockResolvedValue({
          publicId: 'q-1',
          status: 'APPROVED',
        }),
      },
    });

    await expect(
      service.decideQuotaProposal('q-1', { action: 'APPROVE', remarks: 'Again' }, sectionOfficer, meta),
    ).rejects.toThrow(ConflictException);
  });
});
