import {
  IgcvrAllotmentEngineService,
  IgcvrCandidateInput,
  IgcvrPolicyInput,
  IgcvrSeatPoolInput,
} from './igcvr-allotment-engine.service';
import { AllotmentResultStatus, SeatMovementEventType } from './models/allotment.enums';

describe('IgcvrAllotmentEngineService (5-Phase IGCVR)', () => {
  const engine = new IgcvrAllotmentEngineService();

  const defaultPolicy: IgcvrPolicyInput = {
    includeReservedInGeneral: true,
    allowCategoryUpgrades: true,
    allowOpenUpgrades: true,
    freezeFirstPreference: true,
    enableVacancyConversion: false,
    categoryProcessingOrder: ['SC', 'ST', 'ETB', 'MU'],
    maxIterations: 20,
  };

  it('executes Phase 1 Open -> Phase 2 Category Upgrade -> Phase 3 Open Refill cleanly with zero double-allotment', () => {
    // College A (offering 101, course 1): 1 OPEN seat, 1 SC seat
    // College B (offering 102, course 1): 1 OPEN seat
    const pools: IgcvrSeatPoolInput[] = [
      { poolKey: '101:OPEN:OPEN:REGULAR', courseOfferingId: 101, courseId: 1, poolCode: 'OPEN', categoryCode: 'OPEN', seatType: 'REGULAR', capacity: 1 },
      { poolKey: '101:SC:SC:REGULAR', courseOfferingId: 101, courseId: 1, poolCode: 'SC', categoryCode: 'SC', seatType: 'REGULAR', capacity: 1 },
      { poolKey: '102:OPEN:OPEN:REGULAR', courseOfferingId: 102, courseId: 1, poolCode: 'OPEN', categoryCode: 'OPEN', seatType: 'REGULAR', capacity: 1 },
    ];

    // C1 (Gen Rank 1): prefers College A -> gets 101 OPEN in Phase 1 (Priority 1 frozen)
    // C2 (Gen Rank 2, SC Rank 1): prefers College A (P1), College B (P2)
    //   -> Phase 1: gets 102 OPEN (P2)
    //   -> Phase 2: upgrades to 101 SC (P1) & releases 102 OPEN!
    // C3 (Gen Rank 3): prefers College B (P1)
    //   -> Phase 1: unallotted
    //   -> Phase 3 (Open Vacancy Refill): gets released 102 OPEN!
    const candidates: IgcvrCandidateInput[] = [
      {
        applicationId: 1,
        applicationNumber: 'APP-001',
        generalRankByCourse: { 1: 1 },
        categoryRankByCourseAndCat: {},
        eligibleCategories: [],
        preferences: [{ priority: 1, courseOfferingId: 101, courseId: 1, isEligible: true }],
      },
      {
        applicationId: 2,
        applicationNumber: 'APP-002',
        generalRankByCourse: { 1: 2 },
        categoryRankByCourseAndCat: { '1:SC': 1 },
        eligibleCategories: ['SC'],
        preferences: [
          { priority: 1, courseOfferingId: 101, courseId: 1, isEligible: true },
          { priority: 2, courseOfferingId: 102, courseId: 1, isEligible: true },
        ],
      },
      {
        applicationId: 3,
        applicationNumber: 'APP-003',
        generalRankByCourse: { 1: 3 },
        categoryRankByCourseAndCat: {},
        eligibleCategories: [],
        preferences: [{ priority: 1, courseOfferingId: 102, courseId: 1, isEligible: true }],
      },
    ];

    const out = engine.execute(candidates, pools, defaultPolicy);
    expect(out.converged).toBe(true);
    expect(out.invariantErrors).toEqual([]);

    const r1 = out.results.find((r) => r.applicationId === 1)!;
    const r2 = out.results.find((r) => r.applicationId === 2)!;
    const r3 = out.results.find((r) => r.applicationId === 3)!;

    expect(r1.courseOfferingId).toBe(101);
    expect(r1.categoryCode).toBe('OPEN');
    expect(r2.courseOfferingId).toBe(101);
    expect(r2.categoryCode).toBe('SC');
    expect(r2.resultStatus).toBe(AllotmentResultStatus.UPGRADED);
    expect(r2.previousSeatReleased).toBe(true);
    expect(r3.courseOfferingId).toBe(102);
    expect(r3.categoryCode).toBe('OPEN');
    expect(out.movements.some((m) => m.eventType === SeatMovementEventType.RELEASE)).toBe(true);
  });

  it('produces identical deterministic results regardless of candidate input array order', () => {
    const pools: IgcvrSeatPoolInput[] = [
      { poolKey: '201:OPEN:OPEN:REGULAR', courseOfferingId: 201, courseId: 10, poolCode: 'OPEN', categoryCode: 'OPEN', seatType: 'REGULAR', capacity: 1 },
    ];
    const cA: IgcvrCandidateInput = {
      applicationId: 10,
      applicationNumber: 'APP-010',
      generalRankByCourse: { 10: 2 },
      categoryRankByCourseAndCat: {},
      eligibleCategories: [],
      preferences: [{ priority: 1, courseOfferingId: 201, courseId: 10, isEligible: true }],
    };
    const cB: IgcvrCandidateInput = {
      applicationId: 11,
      applicationNumber: 'APP-011',
      generalRankByCourse: { 10: 1 },
      categoryRankByCourseAndCat: {},
      eligibleCategories: [],
      preferences: [{ priority: 1, courseOfferingId: 201, courseId: 10, isEligible: true }],
    };

    const out1 = engine.execute([cA, cB], pools, defaultPolicy);
    const out2 = engine.execute([cB, cA], pools, defaultPolicy);

    expect(out1.results.map((r) => [r.applicationId, r.courseOfferingId])).toEqual(
      out2.results.map((r) => [r.applicationId, r.courseOfferingId]),
    );
    expect(out1.results.find((r) => r.applicationId === 11)?.courseOfferingId).toBe(201);
    expect(out1.results.find((r) => r.applicationId === 10)?.resultStatus).toBe(
      AllotmentResultStatus.UNALLOTTED,
    );
  });

  it('converts unfilled category vacancies to target pool only when enableVacancyConversion is true', () => {
    const pools: IgcvrSeatPoolInput[] = [
      { poolKey: '301:OPEN:OPEN:REGULAR', courseOfferingId: 301, courseId: 5, poolCode: 'OPEN', categoryCode: 'OPEN', seatType: 'REGULAR', capacity: 0 },
      { poolKey: '301:ST:ST:REGULAR', courseOfferingId: 301, courseId: 5, poolCode: 'ST', categoryCode: 'ST', seatType: 'REGULAR', capacity: 1 },
    ];
    const candidates: IgcvrCandidateInput[] = [
      {
        applicationId: 50,
        applicationNumber: 'APP-050',
        generalRankByCourse: { 5: 1 },
        categoryRankByCourseAndCat: {},
        eligibleCategories: [],
        preferences: [{ priority: 1, courseOfferingId: 301, courseId: 5, isEligible: true }],
      },
    ];
    const convRules = [{ sourceCategoryCode: 'ST', targetCategoryCode: 'OPEN', sequence: 1 }];

    // Disabled -> stays unallotted
    const disabledOut = engine.execute(candidates, pools, { ...defaultPolicy, enableVacancyConversion: false }, convRules);
    expect(disabledOut.results[0].resultStatus).toBe(AllotmentResultStatus.UNALLOTTED);

    // Enabled -> ST converts to OPEN and candidate gets allotted in next reconciliation pass
    const enabledOut = engine.execute(candidates, pools, { ...defaultPolicy, enableVacancyConversion: true }, convRules);
    expect(enabledOut.converged).toBe(true);
    expect(enabledOut.invariantErrors).toEqual([]);
    expect(enabledOut.results[0].courseOfferingId).toBe(301);
    expect(enabledOut.results[0].categoryCode).toBe('OPEN');
  });
});
