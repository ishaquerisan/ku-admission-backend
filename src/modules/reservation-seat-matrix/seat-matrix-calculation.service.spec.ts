import {
  CalcPolicyInput,
  SeatMatrixCalculationService,
} from './seat-matrix-calculation.service';
import {
  AdditionalSeatBasis,
  AllocationMethod,
  AllocationPercentageBase,
  SeatMatrixStatus,
  SeatRoundingMethod,
  SeatType,
} from './models/reservation-seat-matrix.enums';

describe('SeatMatrixCalculationService', () => {
  const service = new SeatMatrixCalculationService();

  const govtPolicy = (roundingMethod: SeatRoundingMethod): CalcPolicyInput => ({
    policyVersionId: 1,
    policyCode: 'UG-GOVT-GEN-2025',
    versionNumber: 1,
    roundingMethod,
    roundingConfig: null,
    pools: [
      {
        poolCode: 'OPEN',
        poolName: 'Open Merit',
        basePercentage: 60,
        fixedSeatCount: null,
        sequence: 1,
        allocations: [
          {
            categoryId: 1,
            categoryCode: 'OPEN',
            categoryName: 'Open Merit',
            subcategoryId: null,
            subcategoryCode: null,
            subcategoryName: null,
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 60,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 1,
          },
        ],
      },
      {
        poolCode: 'SEBC',
        poolName: 'SEBC (20%)',
        basePercentage: 20,
        fixedSeatCount: null,
        sequence: 2,
        allocations: [
          {
            categoryId: 2,
            categoryCode: 'SEBC',
            categoryName: 'SEBC',
            subcategoryId: 21,
            subcategoryCode: 'ETB',
            subcategoryName: 'ETB',
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 8,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 1,
          },
          {
            categoryId: 2,
            categoryCode: 'SEBC',
            categoryName: 'SEBC',
            subcategoryId: 22,
            subcategoryCode: 'MU',
            subcategoryName: 'Muslim',
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 7,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 2,
          },
          {
            categoryId: 2,
            categoryCode: 'SEBC',
            categoryName: 'SEBC',
            subcategoryId: 23,
            subcategoryCode: 'LC',
            subcategoryName: 'Latin Catholic',
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 1,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 3,
          },
          {
            categoryId: 2,
            categoryCode: 'SEBC',
            categoryName: 'SEBC',
            subcategoryId: 24,
            subcategoryCode: 'OBX',
            subcategoryName: 'OBX',
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 1,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 4,
          },
          {
            categoryId: 2,
            categoryCode: 'SEBC',
            categoryName: 'SEBC',
            subcategoryId: 25,
            subcategoryCode: 'OBH',
            subcategoryName: 'OBH',
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 3,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 5,
          },
        ],
      },
      {
        poolCode: 'SC',
        poolName: 'SC (15%)',
        basePercentage: 15,
        fixedSeatCount: null,
        sequence: 3,
        allocations: [
          {
            categoryId: 3,
            categoryCode: 'SC',
            categoryName: 'SC',
            subcategoryId: null,
            subcategoryCode: null,
            subcategoryName: null,
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 15,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 1,
          },
        ],
      },
      {
        poolCode: 'ST',
        poolName: 'ST (5%)',
        basePercentage: 5,
        fixedSeatCount: null,
        sequence: 4,
        allocations: [
          {
            categoryId: 4,
            categoryCode: 'ST',
            categoryName: 'ST',
            subcategoryId: null,
            subcategoryCode: null,
            subcategoryName: null,
            allocationMethod: AllocationMethod.PERCENTAGE,
            allocationValue: 5,
            percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
            priorityOrder: 1,
          },
        ],
      },
    ],
    additionalSeatRules: [
      {
        code: 'EWS_10',
        name: 'EWS 10% Additional',
        categoryId: 5,
        categoryCode: 'EWS',
        categoryName: 'EWS',
        seatBasis: AdditionalSeatBasis.PERCENTAGE,
        seatValue: 10,
        unitScope: 'PER_PROGRAMME',
        priorityOrder: 1,
        sourceReference: 'Prospectus 2025-26',
      },
      {
        code: 'TG_2',
        name: 'Transgender 2 Additional',
        categoryId: 6,
        categoryCode: 'TRANSGENDER',
        categoryName: 'Transgender',
        seatBasis: AdditionalSeatBasis.FIXED_COUNT,
        seatValue: 2,
        unitScope: 'PER_PROGRAMME',
        priorityOrder: 2,
        sourceReference: 'Prospectus 2025-26',
      },
    ],
  });

  it('calculates exact Govt college matrix + over-and-above additional seats for intake 100', () => {
    const out = service.calculate(100, govtPolicy(SeatRoundingMethod.UNCONFIGURED));
    expect(out.status).toBe(SeatMatrixStatus.GENERATED);
    expect(out.regularSeatTotal).toBe(100);
    expect(out.additionalSeatTotal).toBe(12); // EWS 10 + TG 2
    expect(out.grandTotal).toBe(112);

    const scRow = out.details.find((d) => d.categoryCode === 'SC');
    expect(scRow?.allocatedSeatCount).toBe(15);
    const ewsRow = out.details.find((d) => d.categoryCode === 'EWS');
    expect(ewsRow?.seatType).toBe(SeatType.ADDITIONAL);
    expect(ewsRow?.allocatedSeatCount).toBe(10);
  });

  it('blocks publication with NEEDS_POLICY_CONFIGURATION for intake 53 (15% = 7.95) when rounding is UNCONFIGURED', () => {
    const out = service.calculate(53, govtPolicy(SeatRoundingMethod.UNCONFIGURED));
    expect(out.status).toBe(SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION);
    expect(out.hasUnresolvedFractions).toBe(true);
    const scRow = out.details.find((d) => d.categoryCode === 'SC');
    expect(scRow?.unroundedValue).toBeCloseTo(7.95, 4);
    expect(out.validationIssues.length).toBeGreaterThan(0);
  });

  it('reconciles intake 53 cleanly when LARGEST_REMAINDER rounding is explicitly configured', () => {
    const out = service.calculate(53, govtPolicy(SeatRoundingMethod.LARGEST_REMAINDER));
    expect(out.status).toBe(SeatMatrixStatus.GENERATED);
    expect(out.regularSeatTotal).toBe(53);
    expect(out.hasUnresolvedFractions).toBe(false);
  });

  it('calculates 50% Merit Half / 50% Management nested model without double-counting subgroups', () => {
    const sfPolicy: CalcPolicyInput = {
      policyVersionId: 2,
      policyCode: 'UG-SF-50-50-2025',
      versionNumber: 1,
      roundingMethod: SeatRoundingMethod.LARGEST_REMAINDER,
      roundingConfig: null,
      pools: [
        {
          poolCode: 'MERIT_HALF',
          poolName: 'Merit Half (50%)',
          basePercentage: 50,
          fixedSeatCount: null,
          sequence: 1,
          allocations: [
            {
              categoryId: 1,
              categoryCode: 'OPEN',
              categoryName: 'Open',
              subcategoryId: null,
              subcategoryCode: null,
              subcategoryName: null,
              allocationMethod: AllocationMethod.PERCENTAGE,
              allocationValue: 65,
              percentageBase: AllocationPercentageBase.PARENT_POOL,
              priorityOrder: 1,
            },
            {
              categoryId: 3,
              categoryCode: 'SC',
              categoryName: 'SC',
              subcategoryId: null,
              subcategoryCode: null,
              subcategoryName: null,
              allocationMethod: AllocationMethod.PERCENTAGE,
              allocationValue: 8,
              percentageBase: AllocationPercentageBase.PARENT_POOL,
              priorityOrder: 2,
            },
            {
              categoryId: 4,
              categoryCode: 'ST',
              categoryName: 'ST',
              subcategoryId: null,
              subcategoryCode: null,
              subcategoryName: null,
              allocationMethod: AllocationMethod.PERCENTAGE,
              allocationValue: 2,
              percentageBase: AllocationPercentageBase.PARENT_POOL,
              priorityOrder: 3,
            },
            {
              categoryId: 2,
              categoryCode: 'SEBC',
              categoryName: 'SEBC',
              subcategoryId: 21,
              subcategoryCode: 'ETB',
              subcategoryName: 'ETB',
              allocationMethod: AllocationMethod.PERCENTAGE,
              allocationValue: 25,
              percentageBase: AllocationPercentageBase.PARENT_POOL,
              priorityOrder: 4,
            },
          ],
        },
        {
          poolCode: 'MANAGEMENT',
          poolName: 'Management (50%)',
          basePercentage: 50,
          fixedSeatCount: null,
          sequence: 2,
          allocations: [
            {
              categoryId: 7,
              categoryCode: 'MANAGEMENT',
              categoryName: 'Management',
              subcategoryId: null,
              subcategoryCode: null,
              subcategoryName: null,
              allocationMethod: AllocationMethod.PERCENTAGE,
              allocationValue: 50,
              percentageBase: AllocationPercentageBase.SANCTIONED_INTAKE,
              priorityOrder: 1,
            },
          ],
        },
      ],
      additionalSeatRules: [],
    };

    const out = service.calculate(200, sfPolicy);
    expect(out.status).toBe(SeatMatrixStatus.GENERATED);
    expect(out.regularSeatTotal).toBe(200);
    const meritOpen = out.details.find((d) => d.poolCode === 'MERIT_HALF' && d.categoryCode === 'OPEN');
    const mgmt = out.details.find((d) => d.poolCode === 'MANAGEMENT');
    // 65% of 100 (merit half) = 65, NOT 65% of 200 (130)
    expect(meritOpen?.allocatedSeatCount).toBe(65);
    expect(mgmt?.allocatedSeatCount).toBe(100);
  });

  it('detects circular conversion chains and executes vacancy conversion on immutable snapshots', () => {
    const errors = service.validateConversionGraph([
      {
        sourceCategoryCode: 'A',
        targetCategoryCode: 'B',
        conversionSequence: 1,
        requiresSpecialAllotment: false,
        requiresPublicNotification: false,
        condition: null,
      },
      {
        sourceCategoryCode: 'B',
        targetCategoryCode: 'C',
        conversionSequence: 2,
        requiresSpecialAllotment: false,
        requiresPublicNotification: false,
        condition: null,
      },
      {
        sourceCategoryCode: 'C',
        targetCategoryCode: 'A',
        conversionSequence: 3,
        requiresSpecialAllotment: false,
        requiresPublicNotification: false,
        condition: null,
      },
    ]);
    expect(errors.length).toBeGreaterThan(0);

    const initial = { SC: 3, OEC: 0, SEBC: 1, OPEN: 5 };
    const res = service.applyVacancyConversionSnapshot(initial, [
      {
        sourceCategoryCode: 'SC',
        targetCategoryCode: 'OEC',
        conversionSequence: 1,
        requiresSpecialAllotment: true,
        requiresPublicNotification: true,
        condition: 'After SC/ST special allotment',
      },
      {
        sourceCategoryCode: 'OEC',
        targetCategoryCode: 'SEBC',
        conversionSequence: 2,
        requiresSpecialAllotment: false,
        requiresPublicNotification: false,
        condition: 'If OEC exhausted',
      },
    ]);
    // Original snapshot must remain untouched
    expect(initial.SC).toBe(3);
    expect(res.resultingVacancies.SC).toBe(0);
    expect(res.resultingVacancies.SEBC).toBe(4);
    expect(res.events).toHaveLength(2);
  });
});
