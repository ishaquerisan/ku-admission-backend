import {
  EligibilityConditionEvaluatorService,
  EvaluableCondition,
  StudentAcademicProfileInput,
} from './eligibility-condition-evaluator.service';
import {
  ConditionStatus,
  EligibilityConditionOperator,
  EligibilityConditionType,
} from './models/course-eligibility.enums';

describe('EligibilityConditionEvaluatorService (Configurable Course Eligibility Rules)', () => {
  let evaluator: EligibilityConditionEvaluatorService;

  beforeEach(() => {
    evaluator = new EligibilityConditionEvaluatorService();
  });

  const scienceStudent: StudentAcademicProfileInput = {
    qualification: 'Higher Secondary (Plus Two)',
    boardId: 1,
    boardCode: 'KERALA_HSE',
    streamId: 10,
    streamCode: 'SCIENCE',
    resultStatus: 'PASSED',
    subjectMarks: [
      { subjectId: 1, subjectCode: 'ENG', subjectName: 'English', isLanguage: true, maximumMarks: 200, obtainedMarks: 160 },
      { subjectId: 2, subjectCode: 'MAT', subjectName: 'Mathematics', isLanguage: false, maximumMarks: 200, obtainedMarks: 170 },
      { subjectId: 3, subjectCode: 'PHY', subjectName: 'Physics', isLanguage: false, maximumMarks: 200, obtainedMarks: 150 },
      { subjectId: 4, subjectCode: 'CSC', subjectName: 'Computer Science', isLanguage: false, maximumMarks: 200, obtainedMarks: 180 },
    ],
    reservationClaims: ['SEBC'],
  };

  it('1. Passes when student satisfies every condition in one AND group', () => {
    const conditions: EvaluableCondition[] = [
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.BOARD,
        operator: EligibilityConditionOperator.IN,
        subjectId: null,
        expectedValue: 'KERALA_HSE,CBSE',
        configuration: { boardCodes: ['KERALA_HSE', 'CBSE'] },
        sequence: 1,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.STREAM,
        operator: EligibilityConditionOperator.EQUALS,
        subjectId: null,
        expectedValue: 'SCIENCE',
        configuration: { streamCodes: ['SCIENCE'] },
        sequence: 2,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_EXISTS,
        operator: EligibilityConditionOperator.EXISTS,
        subjectId: 2,
        subjectCode: 'MAT',
        expectedValue: null,
        configuration: null,
        sequence: 3,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_PERCENTAGE,
        operator: EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
        subjectId: 2,
        subjectCode: 'MAT',
        expectedValue: '80',
        configuration: null,
        sequence: 4,
        status: ConditionStatus.ACTIVE,
      },
    ];

    const result = evaluator.evaluateRule(conditions, scienceStudent);
    expect(result.eligible).toBe(true);
    expect(result.matchedGroup).toBe(1);
  });

  it('2. Fails group when one required condition in AND group fails (subject missing or marks below threshold)', () => {
    const conditions: EvaluableCondition[] = [
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_EXISTS,
        operator: EligibilityConditionOperator.EXISTS,
        subjectId: 2,
        subjectCode: 'MAT',
        expectedValue: null,
        configuration: null,
        sequence: 1,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_EXISTS,
        operator: EligibilityConditionOperator.EXISTS,
        subjectId: 99,
        subjectCode: 'BIO',
        expectedValue: null,
        configuration: null,
        sequence: 2,
        status: ConditionStatus.ACTIVE,
      },
    ];

    const result = evaluator.evaluateRule(conditions, scienceStudent);
    expect(result.eligible).toBe(false);
    expect(result.matchedGroup).toBeNull();
  });

  it('3. Passes via alternative OR group (Group 1: MAT+PHY+CHE fails, Group 2: MAT+PHY+CSC passes)', () => {
    const conditions: EvaluableCondition[] = [
      // Group 1: MAT + PHY + CHE (CHE missing -> fails)
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_COMBINATION,
        operator: EligibilityConditionOperator.IN,
        subjectId: null,
        expectedValue: 'MAT,PHY,CHE',
        configuration: { subjectCodes: ['MAT', 'PHY', 'CHE'] },
        sequence: 1,
        status: ConditionStatus.ACTIVE,
      },
      // Group 2: MAT + PHY + CSC (all present -> passes)
      {
        conditionGroup: 2,
        conditionType: EligibilityConditionType.SUBJECT_COMBINATION,
        operator: EligibilityConditionOperator.IN,
        subjectId: null,
        expectedValue: 'MAT,PHY,CSC',
        configuration: { subjectCodes: ['MAT', 'PHY', 'CSC'] },
        sequence: 1,
        status: ConditionStatus.ACTIVE,
      },
    ];

    const result = evaluator.evaluateRule(conditions, scienceStudent);
    expect(result.eligible).toBe(true);
    expect(result.matchedGroup).toBe(2);
  });

  it('4. Evaluates TOTAL_PERCENTAGE, TOTAL_MARK, SUBJECT_COUNT, LANGUAGE, and CUSTOM category relaxation', () => {
    // Student has 660/800 = 82.5%, 4 subjects, English (language), SEBC claim
    const conditions: EvaluableCondition[] = [
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.TOTAL_MARK,
        operator: EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
        subjectId: null,
        expectedValue: '600',
        configuration: null,
        sequence: 1,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.TOTAL_PERCENTAGE,
        operator: EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
        subjectId: null,
        expectedValue: '80',
        configuration: null,
        sequence: 2,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.SUBJECT_COUNT,
        operator: EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
        subjectId: null,
        expectedValue: '4',
        configuration: null,
        sequence: 3,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.LANGUAGE,
        operator: EligibilityConditionOperator.EXISTS,
        subjectId: null,
        expectedValue: 'ENG',
        configuration: null,
        sequence: 4,
        status: ConditionStatus.ACTIVE,
      },
      {
        conditionGroup: 1,
        conditionType: EligibilityConditionType.CUSTOM,
        operator: EligibilityConditionOperator.EXISTS,
        subjectId: null,
        expectedValue: null,
        configuration: {
          templateCode: 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION',
          basePercentage: 85,
          relaxations: [{ claimCode: 'SEBC', percentageRelaxation: 5 }],
        },
        sequence: 5,
        status: ConditionStatus.ACTIVE,
      },
    ];

    const result = evaluator.evaluateRule(conditions, scienceStudent);
    expect(result.eligible).toBe(true);

    // Without SEBC claim, 82.5% < 85% -> fails
    const withoutClaim = evaluator.evaluateRule(conditions, {
      ...scienceStudent,
      reservationClaims: [],
    });
    expect(withoutClaim.eligible).toBe(false);
  });

  it('5. Empty or all-inactive conditions never treat a course as eligible', () => {
    expect(evaluator.evaluateRule([], scienceStudent).eligible).toBe(false);
    expect(
      evaluator.evaluateRule(
        [
          {
            conditionGroup: 1,
            conditionType: EligibilityConditionType.SUBJECT_EXISTS,
            operator: EligibilityConditionOperator.EXISTS,
            subjectId: 2,
            subjectCode: 'MAT',
            expectedValue: null,
            configuration: null,
            sequence: 1,
            status: ConditionStatus.INACTIVE,
          },
        ],
        scienceStudent,
      ).eligible,
    ).toBe(false);
  });

  it('6. Rejects unsupported custom templates safely', () => {
    const res = evaluator.evaluateRule(
      [
        {
          conditionGroup: 1,
          conditionType: EligibilityConditionType.CUSTOM,
          operator: EligibilityConditionOperator.EXISTS,
          subjectId: null,
          expectedValue: null,
          configuration: { templateCode: 'RAW_SQL_INJECTION' },
          sequence: 1,
          status: ConditionStatus.ACTIVE,
        },
      ],
      scienceStudent,
    );
    expect(res.eligible).toBe(false);
    expect(evaluator.isCustomTemplateRegistered('RAW_SQL_INJECTION')).toBe(false);
  });
});
