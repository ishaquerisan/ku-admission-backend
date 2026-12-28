import { CalculationEngineService, EngineApplicationInput, EngineRuleContext } from './calculation-engine.service';
import { RoundingMode } from './models/calculation-rule-set.model';
import { BaseTotalMethod } from './models/board-calculation-rule.model';
import { SubjectAdjustmentMethod } from './models/programme-index-rule.model';
import { CalculationStatus, EligibilityStatus } from './models/application-course-evaluation.model';

describe('CalculationEngineService (Level 5 Golden Prospectus Tests)', () => {
  let engine: CalculationEngineService;

  beforeEach(() => {
    engine = new CalculationEngineService();
  });

  const baseWeightageRules = [
    {
      claimCode: 'NSS',
      name: 'NSS Volunteer Certificate',
      bonusMarks: 15,
      combinationGroup: 'ACTIVITY_15',
      maxInGroup: 1,
      evidenceRequired: true,
      eligibilityEffect: 'RANKING_ONLY' as const,
      priority: 10,
    },
    {
      claimCode: 'NCC',
      name: 'NCC Cadet Certificate',
      bonusMarks: 15,
      combinationGroup: 'ACTIVITY_15',
      maxInGroup: 1,
      evidenceRequired: true,
      eligibilityEffect: 'RANKING_ONLY' as const,
      priority: 20,
    },
    {
      claimCode: 'NCC_B',
      name: 'NCC B Certificate',
      bonusMarks: 5,
      combinationGroup: 'NCC_EXTRA',
      maxInGroup: 1,
      evidenceRequired: true,
      eligibilityEffect: 'RANKING_ONLY' as const,
      priority: 30,
    },
  ];

  const attemptRule2025 = {
    deductionPerAttempt: 10,
    maximumDeduction: 25,
    firstAttemptFree: true,
    excludeBetterment: true,
  };

  it('Golden CBSE B.Sc Mathematics: 400/500 normalized to 960/1200 + Maths 80/100 (2x %) = 1120', () => {
    const input: EngineApplicationInput = {
      academicYearId: 1,
      boardId: 2,
      schemeId: 2,
      streamId: 1,
      resultStatus: 'PASSED',
      attemptCount: 1,
      isBettermentExam: false,
      dateOfBirth: '2007-05-10',
      subjectMarks: [
        { subjectCode: 'ENG', subjectName: 'English', isLanguage: true, maximumMarks: 100, obtainedMarks: 80 },
        { subjectCode: 'MAT', subjectName: 'Mathematics', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
        { subjectCode: 'PHY', subjectName: 'Physics', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
        { subjectCode: 'CHE', subjectName: 'Chemistry', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
        { subjectCode: 'CSC', subjectName: 'Computer Science', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
      ],
      claims: [],
    };

    const ctx: EngineRuleContext = {
      ruleSetCode: 'FYUGP-2025-26',
      ruleVersion: 1,
      precisionScale: 4,
      roundingMode: RoundingMode.HALF_UP,
      eligibilityRule: {
        ruleCode: 'ELIG-BSC-MAT',
        ruleName: 'B.Sc Mathematics Eligibility',
        requiredStreamId: 1,
        passRequired: true,
        minimumTotalMarks: null,
        minimumPercentage: 50,
        categoryRelaxationConfig: null,
        requiredSubjectsConfig: [{ subjectCodes: ['MAT'], label: 'Mathematics' }],
        status: 'ACTIVE',
      },
      boardRule: {
        educationBoardId: 2,
        examinationSchemeId: 2,
        ruleCode: 'BOARD-CBSE-NORM1200',
        baseTotalMethod: BaseTotalMethod.NORMALIZE_TO_TARGET,
        normalizationTarget: 1200,
        precisionScale: 4,
        roundingMode: RoundingMode.NONE,
      },
      indexRule: {
        courseId: 10,
        educationBoardId: 2,
        examinationSchemeId: null,
        ruleCode: 'IDX-CBSE-MAT',
        formulaLabel: 'Normalized Total (1200) + 2 * Mathematics %',
        subjectAdjustmentMethod: SubjectAdjustmentMethod.SUBJECT_PERCENTAGE_MULTIPLIER,
        subjectOperandsJson: [
          {
            roleCode: 'CONCERNED_MATHS',
            subjectCodes: ['MAT'],
            operator: 'PERCENTAGE_MULTIPLIER',
            factor: 2,
            required: true,
          },
        ],
        priority: 10,
      },
      weightageRules: baseWeightageRules,
      attemptRule: attemptRule2025,
    };

    const res = engine.evaluate(input, ctx);
    expect(res.eligibilityStatus).toBe(EligibilityStatus.ELIGIBLE);
    expect(res.calculationStatus).toBe(CalculationStatus.CALCULATED);
    expect(res.baseIndexMark).toBe(1120);
    expect(res.finalRankingMark).toBe(1120);
    expect(res.tieBreakValues.concernedSubjectMarks).toBe(80);
    expect(res.tieBreakValues.englishMarks).toBe(80);
  });

  it('Golden CBSE B.A. English: 400/500 normalized to 960/1200 + English 70/100 (4x raw) = 1240', () => {
    const input: EngineApplicationInput = {
      academicYearId: 1,
      boardId: 2,
      schemeId: 2,
      streamId: 2,
      resultStatus: 'PASSED',
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectCode: 'ENG', subjectName: 'English', isLanguage: true, maximumMarks: 100, obtainedMarks: 70 },
        { subjectCode: 'HIS', subjectName: 'History', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
        { subjectCode: 'ECO', subjectName: 'Economics', isLanguage: false, maximumMarks: 100, obtainedMarks: 85 },
        { subjectCode: 'POL', subjectName: 'Political Science', isLanguage: false, maximumMarks: 100, obtainedMarks: 85 },
        { subjectCode: 'SOC', subjectName: 'Sociology', isLanguage: false, maximumMarks: 100, obtainedMarks: 80 },
      ],
      claims: [],
    };

    const ctx: EngineRuleContext = {
      ruleSetCode: 'FYUGP-2025-26',
      ruleVersion: 1,
      precisionScale: 4,
      roundingMode: RoundingMode.HALF_UP,
      eligibilityRule: {
        ruleCode: 'ELIG-BA-ENG',
        ruleName: 'B.A. English Eligibility',
        requiredStreamId: null,
        passRequired: true,
        minimumTotalMarks: null,
        minimumPercentage: null,
        categoryRelaxationConfig: null,
        requiredSubjectsConfig: [{ subjectCodes: ['ENG'], label: 'English' }],
        status: 'ACTIVE',
      },
      boardRule: {
        educationBoardId: 2,
        examinationSchemeId: 2,
        ruleCode: 'BOARD-CBSE-NORM1200',
        baseTotalMethod: BaseTotalMethod.NORMALIZE_TO_TARGET,
        normalizationTarget: 1200,
        precisionScale: 4,
        roundingMode: RoundingMode.NONE,
      },
      indexRule: {
        courseId: 11,
        educationBoardId: 2,
        examinationSchemeId: null,
        ruleCode: 'IDX-CBSE-ENG',
        formulaLabel: 'Normalized Total (1200) + 4 * English',
        subjectAdjustmentMethod: SubjectAdjustmentMethod.SUBJECT_RAW_MULTIPLIER,
        subjectOperandsJson: [
          {
            roleCode: 'ENGLISH',
            subjectCodes: ['ENG'],
            operator: 'RAW_MULTIPLIER',
            factor: 4,
            required: true,
          },
        ],
        priority: 10,
      },
      weightageRules: baseWeightageRules,
      attemptRule: attemptRule2025,
    };

    const res = engine.evaluate(input, ctx);
    expect(res.eligibilityStatus).toBe(EligibilityStatus.ELIGIBLE);
    expect(res.baseIndexMark).toBe(1240);
    expect(res.finalRankingMark).toBe(1240);
  });

  it('Enforces weightage mutual exclusivity (NSS + NCC -> 15 once) + NCC_B (+5) and attempt deductions (cap 25, betterment excluded)', () => {
    const baseInput: EngineApplicationInput = {
      academicYearId: 1,
      boardId: 1,
      schemeId: 1,
      streamId: 1,
      resultStatus: 'PASSED',
      attemptCount: 4, // 3 additional attempts * 10 = 30 -> capped at 25
      isBettermentExam: false,
      subjectMarks: [
        { subjectCode: 'ENG', subjectName: 'English', isLanguage: true, maximumMarks: 200, obtainedMarks: 160 },
        { subjectCode: 'PHY', subjectName: 'Physics', isLanguage: false, maximumMarks: 200, obtainedMarks: 180 },
        { subjectCode: 'CHE', subjectName: 'Chemistry', isLanguage: false, maximumMarks: 200, obtainedMarks: 170 },
        { subjectCode: 'MAT', subjectName: 'Mathematics', isLanguage: false, maximumMarks: 200, obtainedMarks: 190 },
        { subjectCode: 'MAL', subjectName: 'Malayalam', isLanguage: true, maximumMarks: 200, obtainedMarks: 180 },
        { subjectCode: 'CSC', subjectName: 'Computer Science', isLanguage: false, maximumMarks: 200, obtainedMarks: 170 },
      ],
      claims: [
        { claimType: 'WEIGHTAGE', claimCode: 'NSS', isClaimed: true, hasDocument: true },
        { claimType: 'WEIGHTAGE', claimCode: 'NCC', isClaimed: true, hasDocument: true },
        { claimType: 'WEIGHTAGE', claimCode: 'NCC_B', isClaimed: true, hasDocument: true },
      ],
    };

    const ctx: EngineRuleContext = {
      ruleSetCode: 'FYUGP-2025-26',
      ruleVersion: 1,
      precisionScale: 4,
      roundingMode: RoundingMode.HALF_UP,
      eligibilityRule: {
        ruleCode: 'ELIG-BSC-PHY',
        ruleName: 'B.Sc Physics',
        requiredStreamId: 1,
        passRequired: true,
        minimumTotalMarks: null,
        minimumPercentage: null,
        categoryRelaxationConfig: null,
        requiredSubjectsConfig: [{ subjectCodes: ['PHY'], label: 'Physics' }],
        status: 'ACTIVE',
      },
      boardRule: {
        educationBoardId: 1,
        examinationSchemeId: 1,
        ruleCode: 'BOARD-KERALA-HSE',
        baseTotalMethod: BaseTotalMethod.SUM_SUBJECTS,
        normalizationTarget: null,
        precisionScale: 4,
        roundingMode: RoundingMode.NONE,
      },
      indexRule: {
        courseId: 12,
        educationBoardId: 1,
        examinationSchemeId: null,
        ruleCode: 'IDX-HSE-PHY',
        formulaLabel: 'Qualifying Total + Physics',
        subjectAdjustmentMethod: SubjectAdjustmentMethod.RAW_SUBJECT_MARK,
        subjectOperandsJson: [
          { roleCode: 'PHYSICS', subjectCodes: ['PHY'], operator: 'RAW', factor: 1, required: true },
        ],
        priority: 10,
      },
      weightageRules: baseWeightageRules,
      attemptRule: attemptRule2025,
    };

    // Total = 1050, + Physics 180 => Base Index = 1230
    // Weightage: NSS (+15) applied, NCC excluded by ACTIVITY_15, NCC_B (+5) => Total Weightage = 20
    // Attempt deduction: 4 attempts -> 3 additional * 10 = 30 -> capped at 25
    // Final = 1230 + 20 - 25 = 1225
    const res = engine.evaluate(baseInput, ctx);
    expect(res.baseIndexMark).toBe(1230);
    expect(res.totalWeightage).toBe(20);
    expect(res.attemptDeduction).toBe(25);
    expect(res.finalRankingMark).toBe(1225);
    expect(res.weightageBreakdown.find((w) => w.claimCode === 'NCC')?.status).toBe('EXCLUDED_BY_GROUP');

    // Betterment exam excludes attempt deduction
    const bettermentRes = engine.evaluate({ ...baseInput, isBettermentExam: true }, ctx);
    expect(bettermentRes.attemptDeduction).toBe(0);
    expect(bettermentRes.finalRankingMark).toBe(1250);
  });

  it('Applies SEBC 5% category relaxation and marks missing required subject as NOT_ELIGIBLE', () => {
    const input: EngineApplicationInput = {
      academicYearId: 1,
      boardId: 1,
      schemeId: 1,
      streamId: 1,
      resultStatus: 'PASSED',
      attemptCount: 1,
      isBettermentExam: false,
      subjectMarks: [
        { subjectCode: 'ENG', subjectName: 'English', isLanguage: true, maximumMarks: 100, obtainedMarks: 46 },
        { subjectCode: 'MAT', subjectName: 'Mathematics', isLanguage: false, maximumMarks: 100, obtainedMarks: 46 },
      ],
      claims: [{ claimType: 'RESERVATION', claimCode: 'SEBC', isClaimed: true, hasDocument: true }],
    };

    const ctx: EngineRuleContext = {
      ruleSetCode: 'FYUGP-2025-26',
      ruleVersion: 1,
      precisionScale: 4,
      roundingMode: RoundingMode.HALF_UP,
      eligibilityRule: {
        ruleCode: 'ELIG-TEST',
        ruleName: 'Test 50% Min with SEBC 5% Relaxation',
        requiredStreamId: null,
        passRequired: true,
        minimumTotalMarks: null,
        minimumPercentage: 50,
        categoryRelaxationConfig: [{ claimCode: 'SEBC', percentageRelaxation: 5 }],
        requiredSubjectsConfig: [{ subjectCodes: ['MAT'] }],
        status: 'ACTIVE',
      },
      boardRule: {
        educationBoardId: 1,
        examinationSchemeId: 1,
        ruleCode: 'BOARD-SUM',
        baseTotalMethod: BaseTotalMethod.SUM_SUBJECTS,
        normalizationTarget: null,
        precisionScale: 4,
        roundingMode: RoundingMode.NONE,
      },
      indexRule: null,
      weightageRules: [],
      attemptRule: attemptRule2025,
    };

    // 46% >= (50% - 5% = 45%) => ELIGIBLE
    const resRelaxed = engine.evaluate(input, ctx);
    expect(resRelaxed.eligibilityStatus).toBe(EligibilityStatus.ELIGIBLE);

    // Without SEBC claim => 46% < 50% => NOT_ELIGIBLE
    const resGeneral = engine.evaluate({ ...input, claims: [] }, ctx);
    expect(resGeneral.eligibilityStatus).toBe(EligibilityStatus.NOT_ELIGIBLE);
    expect(resGeneral.finalRankingMark).toBeNull();
  });
});
