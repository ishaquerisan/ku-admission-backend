import { BadRequestException } from '@nestjs/common';
import {
  EvaluableIndexComponent,
  IndexCalculationProfileInput,
  IndexComponentEvaluatorService,
} from './index-component-evaluator.service';
import {
  IndexComponentOperation,
  IndexComponentStatus,
  IndexComponentType,
} from './models/course-index.enums';
import { RoundingMode } from './models/eligibility-index.enums';

describe('IndexComponentEvaluatorService (Separate Index Calculation Rules)', () => {
  let evaluator: IndexComponentEvaluatorService;

  beforeEach(() => {
    evaluator = new IndexComponentEvaluatorService();
  });

  it('1. Calculates Qualifying Total + Subject Mark Addition + Weightage (mutually exclusive) - Attempt Deduction', () => {
    const profile: IndexCalculationProfileInput = {
      boardId: 1,
      attemptCount: 2, // 1 additional attempt * 10 = 10
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'ENG', subjectName: 'English', maximumMarks: 200, obtainedMarks: 160 },
        { subjectId: 2, subjectCode: 'MAT', subjectName: 'Mathematics', maximumMarks: 200, obtainedMarks: 150 },
        { subjectId: 3, subjectCode: 'PHY', subjectName: 'Physics', maximumMarks: 200, obtainedMarks: 170 },
        { subjectId: 4, subjectCode: 'CHE', subjectName: 'Chemistry', maximumMarks: 200, obtainedMarks: 160 },
        { subjectId: 5, subjectCode: 'CSC', subjectName: 'Computer Science', maximumMarks: 200, obtainedMarks: 160 },
      ],
      weightageClaims: [
        { claimCode: 'NSS', hasDocument: true },
        { claimCode: 'NCC', hasDocument: true }, // Excluded by ACTIVITY_15 group
      ],
    };

    const components: EvaluableIndexComponent[] = [
      {
        componentType: IndexComponentType.QUALIFYING_TOTAL,
        subjectId: null,
        operation: IndexComponentOperation.SET_BASE,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 1,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.SUBJECT_MARK_ADDITION,
        subjectId: 2,
        subjectCode: 'MAT',
        subjectName: 'Mathematics',
        operation: IndexComponentOperation.ADD,
        multiplier: 1,
        percentage: null,
        fixedValue: null,
        sequence: 2,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.WEIGHTAGE_BONUS,
        subjectId: null,
        operation: IndexComponentOperation.ADD,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 3,
        configuration: {
          weightageItems: [
            { claimCode: 'NSS', name: 'NSS', bonusMarks: 15, combinationGroup: 'ACTIVITY_15', maxInGroup: 1, evidenceRequired: true },
            { claimCode: 'NCC', name: 'NCC', bonusMarks: 15, combinationGroup: 'ACTIVITY_15', maxInGroup: 1, evidenceRequired: true },
          ],
        },
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.ATTEMPT_DEDUCTION,
        subjectId: null,
        operation: IndexComponentOperation.SUBTRACT,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 4,
        configuration: {
          deductionPerAttempt: 10,
          maximumDeduction: 25,
          firstAttemptFree: true,
          excludeBetterment: true,
        },
        status: IndexComponentStatus.ACTIVE,
      },
    ];

    // Base = 800, + Maths 150 = 950, + NSS 15 = 965, - Attempt 10 = 955
    const res = evaluator.evaluate(components, profile, 4, RoundingMode.HALF_UP);
    expect(res.baseCalculation.value).toBe(800);
    expect(res.subjectContributions[0].contribution).toBe(150);
    expect(res.weightage.total).toBe(15);
    expect(res.weightage.items.find((i) => i.claimCode === 'NCC')?.status).toBe('EXCLUDED_BY_GROUP');
    expect(res.attemptDeduction.deduction).toBe(10);
    expect(res.finalIndexMark).toBe(955);
  });

  it('2. Applies Normalization (to 1200) and Subject Percentage Addition with decimal precision', () => {
    const profile: IndexCalculationProfileInput = {
      boardId: 2,
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'ENG', subjectName: 'English', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 2, subjectCode: 'MAT', subjectName: 'Mathematics', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 3, subjectCode: 'PHY', subjectName: 'Physics', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 4, subjectCode: 'CHE', subjectName: 'Chemistry', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 5, subjectCode: 'CSC', subjectName: 'Computer Science', maximumMarks: 100, obtainedMarks: 80 },
      ],
      weightageClaims: [],
    };

    const components: EvaluableIndexComponent[] = [
      {
        componentType: IndexComponentType.NORMALIZED_TOTAL,
        subjectId: null,
        operation: IndexComponentOperation.SET_BASE,
        multiplier: null,
        percentage: null,
        fixedValue: 1200,
        sequence: 1,
        configuration: { normalizationTarget: 1200 },
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.SUBJECT_PERCENTAGE_ADDITION,
        subjectId: 2,
        subjectCode: 'MAT',
        subjectName: 'Mathematics',
        operation: IndexComponentOperation.ADD,
        multiplier: 2,
        percentage: null,
        fixedValue: null,
        sequence: 2,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
    ];

    // Normalized: (400/500)*1200 = 960; Maths % * 2 = 80 * 2 = 160; Final = 1120
    const res = evaluator.evaluate(components, profile, 4, RoundingMode.HALF_UP);
    expect(res.baseCalculation.value).toBe(960);
    expect(res.subjectContributions[0].contribution).toBe(160);
    expect(res.finalIndexMark).toBe(1120);
  });

  it('3. Throws clear BadRequestException when required subject is missing', () => {
    const profile: IndexCalculationProfileInput = {
      boardId: 1,
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'ENG', subjectName: 'English', maximumMarks: 100, obtainedMarks: 70 },
      ],
      weightageClaims: [],
    };

    const components: EvaluableIndexComponent[] = [
      {
        componentType: IndexComponentType.QUALIFYING_TOTAL,
        subjectId: null,
        operation: IndexComponentOperation.SET_BASE,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 1,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.SUBJECT_MULTIPLIER,
        subjectId: 99,
        subjectCode: 'MAT',
        subjectName: 'Mathematics',
        operation: IndexComponentOperation.ADD,
        multiplier: 2,
        percentage: null,
        fixedValue: null,
        sequence: 2,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
    ];

    expect(() => evaluator.evaluate(components, profile)).toThrow(BadRequestException);
  });

  it('4. Skips weightage bonus when evidence is missing and excludes attempt deduction on betterment exam', () => {
    const profile: IndexCalculationProfileInput = {
      boardId: 1,
      attemptCount: 3,
      isBettermentExam: true,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'ENG', subjectName: 'English', maximumMarks: 100, obtainedMarks: 90 },
      ],
      weightageClaims: [{ claimCode: 'NSS', hasDocument: false }],
    };

    const components: EvaluableIndexComponent[] = [
      {
        componentType: IndexComponentType.QUALIFYING_TOTAL,
        subjectId: null,
        operation: IndexComponentOperation.SET_BASE,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 1,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.WEIGHTAGE_BONUS,
        subjectId: null,
        operation: IndexComponentOperation.ADD,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 2,
        configuration: {
          weightageItems: [
            { claimCode: 'NSS', name: 'NSS', bonusMarks: 15, evidenceRequired: true },
          ],
        },
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.ATTEMPT_DEDUCTION,
        subjectId: null,
        operation: IndexComponentOperation.SUBTRACT,
        multiplier: null,
        percentage: null,
        fixedValue: null,
        sequence: 3,
        configuration: {
          deductionPerAttempt: 10,
          maximumDeduction: 25,
          firstAttemptFree: true,
          excludeBetterment: true,
        },
        status: IndexComponentStatus.ACTIVE,
      },
    ];

    const res = evaluator.evaluate(components, profile);
    expect(res.weightage.total).toBe(0);
    expect(res.weightage.items[0].status).toBe('PENDING_VERIFICATION');
    expect(res.attemptDeduction.deduction).toBe(0);
    expect(res.finalIndexMark).toBe(90);
  });

  it('5. Common Index Calculation (Type 1): produces identical results across Kerala HSE, CBSE, and CISCE via common subjectId mapping', () => {
    const commonFormula: EvaluableIndexComponent[] = [
      {
        componentType: IndexComponentType.NORMALIZED_TOTAL,
        subjectId: null,
        operation: IndexComponentOperation.SET_BASE,
        multiplier: null,
        percentage: null,
        fixedValue: 1200,
        sequence: 1,
        configuration: { normalizationTarget: 1200 },
        status: IndexComponentStatus.ACTIVE,
      },
      {
        componentType: IndexComponentType.SUBJECT_PERCENTAGE_ADDITION,
        subjectId: 2, // Canonical Subject Master ID for Mathematics
        subjectCode: 'MAT',
        subjectName: 'Mathematics',
        operation: IndexComponentOperation.ADD,
        multiplier: 2,
        percentage: null,
        fixedValue: null,
        sequence: 2,
        configuration: null,
        status: IndexComponentStatus.ACTIVE,
      },
    ];

    // Kerala HSE student (out of 200 per subject -> 80% in Maths and 80% overall)
    const keralaHseStudent: IndexCalculationProfileInput = {
      boardId: 1,
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'HSE_ENG', subjectName: 'HSE English', maximumMarks: 200, obtainedMarks: 160 },
        { subjectId: 2, subjectCode: 'HSE_MAT', subjectName: 'HSE Mathematics', maximumMarks: 200, obtainedMarks: 160 },
        { subjectId: 3, subjectCode: 'HSE_PHY', subjectName: 'HSE Physics', maximumMarks: 200, obtainedMarks: 160 },
      ],
      weightageClaims: [],
    };

    // CBSE student (out of 100 per subject -> 80% in Maths and 80% overall)
    const cbseStudent: IndexCalculationProfileInput = {
      boardId: 2,
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'CBSE_301', subjectName: 'English Core', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 2, subjectCode: 'CBSE_041', subjectName: 'Mathematics', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 3, subjectCode: 'CBSE_042', subjectName: 'Physics', maximumMarks: 100, obtainedMarks: 80 },
      ],
      weightageClaims: [],
    };

    // CISCE student (out of 100 per subject -> 80% in Maths and 80% overall)
    const cisceStudent: IndexCalculationProfileInput = {
      boardId: 3,
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectId: 1, subjectCode: 'ISC_ENG', subjectName: 'ISC English', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 2, subjectCode: 'ISC_MAT', subjectName: 'ISC Mathematics', maximumMarks: 100, obtainedMarks: 80 },
        { subjectId: 3, subjectCode: 'ISC_PHY', subjectName: 'ISC Physics', maximumMarks: 100, obtainedMarks: 80 },
      ],
      weightageClaims: [],
    };

    const hseRes = evaluator.evaluate(commonFormula, keralaHseStudent, 4, RoundingMode.HALF_UP);
    const cbseRes = evaluator.evaluate(commonFormula, cbseStudent, 4, RoundingMode.HALF_UP);
    const cisceRes = evaluator.evaluate(commonFormula, cisceStudent, 4, RoundingMode.HALF_UP);

    // All three boards must yield exact same normalized base (960) + Maths % * 2 (160) = 1120
    expect(hseRes.finalIndexMark).toBe(1120);
    expect(cbseRes.finalIndexMark).toBe(1120);
    expect(cisceRes.finalIndexMark).toBe(1120);
  });
});
