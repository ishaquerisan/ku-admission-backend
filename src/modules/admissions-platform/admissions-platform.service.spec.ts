import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { AdmissionsPlatformService } from './admissions-platform.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RankingGrouping, RankingPolicyStatus, RankingScoreSource } from './models/admissions-platform.enums';

describe('AdmissionsPlatformService (Level 5.5 Multi-Stream Isolation & Policies)', () => {
  const makeMockModel = () => ({
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    destroy: jest.fn(),
  });

  let service: AdmissionsPlatformService;
  let admissionTypeModel: ReturnType<typeof makeMockModel>;
  let programmeStructureModel: ReturnType<typeof makeMockModel>;
  let cycleModel: ReturnType<typeof makeMockModel>;
  let assignmentModel: ReturnType<typeof makeMockModel>;
  let qualificationTypeModel: ReturnType<typeof makeMockModel>;
  let rankingPolicyModel: ReturnType<typeof makeMockModel>;
  let academicYearModel: ReturnType<typeof makeMockModel>;
  let userModel: ReturnType<typeof makeMockModel>;
  let evaluationModel: ReturnType<typeof makeMockModel>;
  let auditLogsService: { log: jest.Mock };

  beforeEach(() => {
    admissionTypeModel = makeMockModel();
    programmeStructureModel = makeMockModel();
    cycleModel = makeMockModel();
    assignmentModel = makeMockModel();
    qualificationTypeModel = makeMockModel();
    rankingPolicyModel = makeMockModel();
    academicYearModel = makeMockModel();
    userModel = makeMockModel();
    evaluationModel = makeMockModel();
    auditLogsService = { log: jest.fn().mockResolvedValue(undefined) };

    service = new AdmissionsPlatformService(
      admissionTypeModel as never,
      programmeStructureModel as never,
      cycleModel as never,
      assignmentModel as never,
      qualificationTypeModel as never,
      rankingPolicyModel as never,
      academicYearModel as never,
      userModel as never,
      evaluationModel as never,
      auditLogsService as never,
    );
  });

  const superAdmin: AuthenticatedUser = {
    id: 1,
    publicId: 'u-1',
    fullName: 'Super Admin',
    email: 'admin@ku.ac.in',
    mobile: null,
    roles: ['SUPER_ADMIN'],
    permissions: [],
  };

  const ugOnlyStaff: AuthenticatedUser = {
    id: 2,
    publicId: 'u-2',
    fullName: 'UG Section Staff',
    email: 'ug@ku.ac.in',
    mobile: null,
    roles: ['SECTION_STAFF'],
    permissions: [],
  };

  it('1. Allows global SUPER_ADMIN with no explicit stream restrictions to access all active streams', async () => {
    assignmentModel.findAll.mockResolvedValue([]);
    admissionTypeModel.findAll.mockResolvedValue([
      { id: 1, code: 'UG', isActive: true, displayOrder: 1 },
      { id: 2, code: 'PG', isActive: true, displayOrder: 2 },
    ]);
    cycleModel.findAll.mockResolvedValue([]);

    const ctx = await service.getAvailableContextForUser(superAdmin);
    expect(ctx.isGlobalScope).toBe(true);
    expect(ctx.admissionTypes).toHaveLength(2);
  });

  it('2. Enforces strict cross-stream isolation: UG-only user cannot access PG stream', async () => {
    assignmentModel.findAll.mockResolvedValue([
      { userId: 2, admissionTypeId: 1, admissionType: { id: 1, code: 'UG', isActive: true, displayOrder: 1 } },
    ]);

    await expect(service.assertUserCanAccessAdmissionType(ugOnlyStaff, 1)).resolves.toBeUndefined();
    await expect(service.assertUserCanAccessAdmissionType(ugOnlyStaff, 2)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('3. Rejects cross-stream cycle mismatch when creating a ranking policy', async () => {
    admissionTypeModel.findOne.mockResolvedValue({ id: 2, code: 'PG' });
    assignmentModel.findAll.mockResolvedValue([]);
    cycleModel.findOne.mockResolvedValue({ id: 10, admissionTypeId: 1 }); // UG cycle!

    await expect(
      service.createRankingPolicy(
        {
          admissionTypePublicId: 'pg-uuid',
          admissionCyclePublicId: 'ug-cycle-uuid',
          policyCode: 'PG-RANK-2026',
          name: 'PG Ranking Policy',
          rankingScoreSource: RankingScoreSource.FINAL_INDEX_MARK,
          rankingGrouping: RankingGrouping.COLLEGE_COURSE_WISE,
        },
        superAdmin,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('4. Never inherits UG ranking policy into PG/B.Ed/PG Department; Level 6 contract flags missing policy', async () => {
    cycleModel.findOne.mockResolvedValue({
      id: 20,
      publicId: 'pg-cycle-1',
      code: 'PG-2026',
      name: 'PG 2026 Cycle',
      status: 'OPEN',
      admissionTypeId: 2,
      academicYearId: 1,
      admissionType: { publicId: 'pg-1', code: 'PG', name: 'Postgraduate Admission' },
      academicYear: { publicId: 'ay-1', code: '2026-27', name: '2026-27' },
    });
    assignmentModel.findAll.mockResolvedValue([]);
    rankingPolicyModel.findOne.mockResolvedValue(null); // No PG published policy
    evaluationModel.findAll.mockResolvedValue([]);

    const contract = await service.getLevel6RankingInputs('pg-cycle-1', superAdmin);
    expect(contract.readyForLevel6).toBe(false);
    expect(contract.rankingPolicy).toBeNull();
    expect(contract.missingPolicyMessage).toContain('PG');
    // Confirm policy lookup strictly filtered by PG admissionTypeId = 2 and PUBLISHED status
    expect(rankingPolicyModel.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          admissionTypeId: 2,
          status: RankingPolicyStatus.PUBLISHED,
        }),
      }),
    );
  });
});
