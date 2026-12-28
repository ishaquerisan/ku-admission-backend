import { Injectable } from '@nestjs/common';
import { DecimalMath } from '../../common/utils/decimal-math.util';
import { RoundingMode } from './models/calculation-rule-set.model';
import {
  CategoryRelaxationItem,
  RequiredSubjectCondition,
} from './models/programme-eligibility-rule.model';
import { BaseTotalMethod } from './models/board-calculation-rule.model';
import { IndexSubjectOperand, SubjectAdjustmentMethod } from './models/programme-index-rule.model';
import {
  CalculationStatus,
  EligibilityStatus,
} from './models/application-course-evaluation.model';

export interface EngineSubjectMarkInput {
  subjectCode: string;
  subjectName: string;
  isLanguage: boolean;
  languageType?: string | null;
  maximumMarks: number;
  obtainedMarks: number;
}

export interface EngineClaimInput {
  claimType: 'RESERVATION' | 'WEIGHTAGE' | string;
  claimCode: string;
  claimLabel?: string;
  isClaimed: boolean;
  hasDocument: boolean;
  verificationStatus?: string;
}

export interface EngineApplicationInput {
  applicationPublicId?: string;
  academicYearId: number;
  boardId: number;
  boardCode?: string;
  schemeId?: number | null;
  streamId?: number | null;
  resultStatus: string; // 'PASSED' | 'RESULT_AWAITED' | 'FAILED'
  attemptCount: number;
  isBettermentExam: boolean;
  dateOfBirth?: string | null;
  subjectMarks: EngineSubjectMarkInput[];
  claims: EngineClaimInput[];
}

export interface EngineEligibilityRuleInput {
  ruleCode: string;
  ruleName: string;
  requiredStreamId: number | null;
  passRequired: boolean;
  minimumTotalMarks: number | null;
  minimumPercentage: number | null;
  categoryRelaxationConfig: CategoryRelaxationItem[] | null;
  requiredSubjectsConfig: RequiredSubjectCondition[] | null;
  officialReference?: string | null;
  status: 'ACTIVE' | 'PENDING_CONFIRMATION' | 'INACTIVE';
}

export interface EngineBoardRuleInput {
  educationBoardId: number;
  examinationSchemeId: number | null;
  ruleCode: string;
  baseTotalMethod: BaseTotalMethod;
  normalizationTarget: number | null;
  precisionScale: number;
  roundingMode: RoundingMode;
  configurationJson?: Record<string, unknown> | null;
}

export interface EngineIndexRuleInput {
  courseId: number;
  educationBoardId: number | null;
  examinationSchemeId: number | null;
  ruleCode: string;
  formulaLabel: string;
  subjectAdjustmentMethod: SubjectAdjustmentMethod;
  subjectOperandsJson: IndexSubjectOperand[] | null;
  priority: number;
}

export interface EngineWeightageRuleInput {
  claimCode: string;
  name: string;
  bonusMarks: number;
  combinationGroup: string | null;
  maxInGroup: number;
  evidenceRequired: boolean;
  eligibilityEffect: 'RANKING_ONLY' | 'ELIGIBILITY_AND_RANKING';
  priority: number;
}

export interface EngineAttemptRuleInput {
  deductionPerAttempt: number;
  maximumDeduction: number;
  firstAttemptFree: boolean;
  excludeBetterment: boolean;
}

export interface EngineRuleContext {
  ruleSetCode: string;
  ruleVersion: number;
  precisionScale: number;
  roundingMode: RoundingMode;
  eligibilityRule: EngineEligibilityRuleInput | null;
  boardRule: EngineBoardRuleInput | null;
  indexRule: EngineIndexRuleInput | null;
  weightageRules: EngineWeightageRuleInput[];
  attemptRule: EngineAttemptRuleInput | null;
}

export interface EligibilityCheckDetail {
  conditionCode: string;
  description: string;
  expectedRule: string;
  actualValue: string;
  result: 'PASS' | 'FAIL' | 'PENDING' | 'NOT_APPLICABLE';
  explanation: string;
  sourceReference?: string | null;
}

export interface IndexComponentBreakdown {
  componentCode: string;
  label: string;
  formula: string;
  value: number;
}

export interface WeightageEvaluationItem {
  claimCode: string;
  name: string;
  combinationGroup: string | null;
  bonusMarksConfigured: number;
  appliedMarks: number;
  status: 'APPLIED' | 'EXCLUDED_BY_GROUP' | 'PENDING_VERIFICATION' | 'NOT_APPLICABLE';
  reason: string;
}

export interface EngineEvaluationOutput {
  eligibilityStatus: EligibilityStatus;
  calculationStatus: CalculationStatus;
  baseIndexMark: number | null;
  totalWeightage: number;
  attemptDeduction: number;
  otherAdjustments: number;
  finalRankingMark: number | null;
  errorCode: string | null;
  errorMessageSafe: string | null;
  eligibilityChecks: EligibilityCheckDetail[];
  indexBreakdown: IndexComponentBreakdown[];
  weightageBreakdown: WeightageEvaluationItem[];
  attemptBreakdown: {
    attemptCount: number;
    isBettermentExam: boolean;
    deductionApplied: number;
    explanation: string;
  };
  tieBreakValues: {
    concernedSubjectMarks: number | null;
    englishMarks: number | null;
    dateOfBirth: string | null;
  };
}

@Injectable()
export class CalculationEngineService {
  /**
   * Resolves the highest-specificity board rule for (boardId, schemeId).
   * Returns null if missing, or throws RULE_CONFIGURATION_CONFLICT if ambiguous.
   */
  resolveBoardRule(
    rules: EngineBoardRuleInput[],
    boardId: number,
    schemeId: number | null,
  ): { rule: EngineBoardRuleInput | null; conflict: boolean } {
    const exactScheme = rules.filter(
      (r) => r.educationBoardId === boardId && schemeId !== null && r.examinationSchemeId === schemeId,
    );
    if (exactScheme.length > 1) return { rule: null, conflict: true };
    if (exactScheme.length === 1) return { rule: exactScheme[0], conflict: false };

    const boardGeneric = rules.filter(
      (r) => r.educationBoardId === boardId && r.examinationSchemeId === null,
    );
    if (boardGeneric.length > 1) return { rule: null, conflict: true };
    if (boardGeneric.length === 1) return { rule: boardGeneric[0], conflict: false };

    return { rule: null, conflict: false };
  }

  /**
   * Resolves the highest-specificity programme index rule using hierarchy:
   * 1. Programme + Board + Scheme
   * 2. Programme + Board
   * 3. Programme default (board=null, scheme=null)
   */
  resolveProgrammeIndexRule(
    rules: EngineIndexRuleInput[],
    courseId: number,
    boardId: number,
    schemeId: number | null,
  ): { rule: EngineIndexRuleInput | null; conflict: boolean } {
    const forCourse = rules.filter((r) => r.courseId === courseId);
    const pickBest = (candidates: EngineIndexRuleInput[]) => {
      if (candidates.length === 0) return { rule: null, conflict: false };
      if (candidates.length === 1) return { rule: candidates[0], conflict: false };
      const sorted = [...candidates].sort((a, b) => a.priority - b.priority);
      if (sorted[0].priority === sorted[1].priority) {
        return { rule: null, conflict: true };
      }
      return { rule: sorted[0], conflict: false };
    };

    const exact = forCourse.filter(
      (r) => r.educationBoardId === boardId && schemeId !== null && r.examinationSchemeId === schemeId,
    );
    if (exact.length > 0) return pickBest(exact);

    const byBoard = forCourse.filter(
      (r) => r.educationBoardId === boardId && r.examinationSchemeId === null,
    );
    if (byBoard.length > 0) return pickBest(byBoard);

    const generic = forCourse.filter(
      (r) => r.educationBoardId === null && r.examinationSchemeId === null,
    );
    return pickBest(generic);
  }

  /**
   * Executes the deterministic 3-level calculation pipeline:
   * Level A: Eligibility Evaluation
   * Level B: Base Index Calculation
   * Level C: Weightage & Attempt Deduction -> Final Ranking Mark
   */
  evaluate(input: EngineApplicationInput, ctx: EngineRuleContext): EngineEvaluationOutput {
    const eligibilityChecks: EligibilityCheckDetail[] = [];
    const indexBreakdown: IndexComponentBreakdown[] = [];
    const weightageBreakdown: WeightageEvaluationItem[] = [];

    const englishSubject = input.subjectMarks.find(
      (s) =>
        s.subjectCode.toUpperCase() === 'ENG' ||
        s.subjectCode.toUpperCase().includes('ENGLISH') ||
        s.subjectName.toLowerCase().includes('english'),
    );

    const baseTieBreak = {
      concernedSubjectMarks: null as number | null,
      englishMarks: englishSubject ? englishSubject.obtainedMarks : null,
      dateOfBirth: input.dateOfBirth ?? null,
    };

    // Guard: missing academic marks
    if (!input.subjectMarks || input.subjectMarks.length === 0) {
      return {
        eligibilityStatus: EligibilityStatus.NOT_EVALUATED,
        calculationStatus: CalculationStatus.PENDING_DATA,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: 'MISSING_SUBJECT_MARKS',
        errorMessageSafe: 'Qualifying examination subject marks are required before evaluation.',
        eligibilityChecks,
        indexBreakdown,
        weightageBreakdown,
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: 'Not evaluated due to missing academic marks.',
        },
        tieBreakValues: baseTieBreak,
      };
    }

    // Guard: missing eligibility rule
    if (!ctx.eligibilityRule || ctx.eligibilityRule.status === 'INACTIVE') {
      return {
        eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
        calculationStatus: CalculationStatus.RULE_NOT_CONFIGURED,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: 'RULE_CONFIGURATION_MISSING',
        errorMessageSafe: 'No active eligibility rule is configured for this programme in the selected rule set.',
        eligibilityChecks,
        indexBreakdown,
        weightageBreakdown,
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: 'Not evaluated because eligibility rule is missing.',
        },
        tieBreakValues: baseTieBreak,
      };
    }

    if (ctx.eligibilityRule.status === 'PENDING_CONFIRMATION') {
      return {
        eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
        calculationStatus: CalculationStatus.REQUIRES_REVIEW,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: 'RULE_PENDING_CONFIRMATION',
        errorMessageSafe: 'Programme eligibility rule is flagged for university confirmation.',
        eligibilityChecks,
        indexBreakdown,
        weightageBreakdown,
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: 'Pending rule confirmation.',
        },
        tieBreakValues: baseTieBreak,
      };
    }

    // =========================================================================
    // LEVEL A — ELIGIBILITY EVALUATION
    // =========================================================================
    const eligRule = ctx.eligibilityRule;
    let hasFailure = false;
    let hasPending = false;

    // A1. Pass / Result status check
    if (eligRule.passRequired) {
      if (input.resultStatus === 'PASSED') {
        eligibilityChecks.push({
          conditionCode: 'PASS_STATUS',
          description: 'Qualifying examination pass requirement',
          expectedRule: 'PASSED',
          actualValue: input.resultStatus,
          result: 'PASS',
          explanation: 'Candidate has passed the qualifying examination.',
          sourceReference: eligRule.officialReference,
        });
      } else if (input.resultStatus === 'RESULT_AWAITED') {
        hasPending = true;
        eligibilityChecks.push({
          conditionCode: 'PASS_STATUS',
          description: 'Qualifying examination pass requirement',
          expectedRule: 'PASSED',
          actualValue: input.resultStatus,
          result: 'PENDING',
          explanation: 'Qualifying examination result is awaited; provisional eligibility requires final result verification.',
          sourceReference: eligRule.officialReference,
        });
      } else {
        hasFailure = true;
        eligibilityChecks.push({
          conditionCode: 'PASS_STATUS',
          description: 'Qualifying examination pass requirement',
          expectedRule: 'PASSED',
          actualValue: input.resultStatus,
          result: 'FAIL',
          explanation: 'Candidate has not passed the qualifying examination.',
          sourceReference: eligRule.officialReference,
        });
      }
    }

    // A2. Required stream check
    if (eligRule.requiredStreamId !== null) {
      const matched = input.streamId === eligRule.requiredStreamId;
      if (!matched) hasFailure = true;
      eligibilityChecks.push({
        conditionCode: 'REQUIRED_STREAM',
        description: 'Qualifying examination stream requirement',
        expectedRule: `Stream ID ${eligRule.requiredStreamId}`,
        actualValue: input.streamId !== null && input.streamId !== undefined ? `Stream ID ${input.streamId}` : 'Not provided',
        result: matched ? 'PASS' : 'FAIL',
        explanation: matched
          ? 'Candidate belongs to the required academic stream.'
          : 'Candidate stream does not match the programme requirement.',
        sourceReference: eligRule.officialReference,
      });
    }

    // Resolve applicable category relaxation (only if claimed by student and configured on rule)
    const activeReservationClaims = input.claims.filter(
      (c) => c.claimType === 'RESERVATION' && c.isClaimed,
    );
    let passMinimumOnly = false;
    let percentageRelaxation = 0;
    let relaxationNote = '';

    if (eligRule.categoryRelaxationConfig && eligRule.categoryRelaxationConfig.length > 0) {
      for (const relax of eligRule.categoryRelaxationConfig) {
        const matchedClaim = activeReservationClaims.find(
          (c) => c.claimCode.toUpperCase() === relax.claimCode.toUpperCase(),
        );
        if (matchedClaim) {
          if (relax.passMinimumOnly) {
            passMinimumOnly = true;
            relaxationNote = `Pass-minimum relaxation applied for ${relax.claimCode}`;
          }
          if (
            typeof relax.percentageRelaxation === 'number' &&
            relax.percentageRelaxation > percentageRelaxation
          ) {
            percentageRelaxation = relax.percentageRelaxation;
            relaxationNote = `${relax.percentageRelaxation}% relaxation applied for ${relax.claimCode}`;
          }
        }
      }
    }

    // Compute aggregate obtained & max marks using DecimalMath
    let totalObtainedNum = 0;
    let totalMaxNum = 0;
    for (const sm of input.subjectMarks) {
      totalObtainedNum = DecimalMath.add(totalObtainedNum, sm.obtainedMarks);
      totalMaxNum = DecimalMath.add(totalMaxNum, sm.maximumMarks);
    }
    const overallPct =
      totalMaxNum > 0
        ? DecimalMath.round(DecimalMath.mul(DecimalMath.div(totalObtainedNum, totalMaxNum), 100), 2, 'HALF_UP')
        : 0;

    // A3. Minimum aggregate marks / percentage check
    if (eligRule.minimumPercentage !== null) {
      const effectiveMinPct = passMinimumOnly
        ? 0
        : Math.max(0, eligRule.minimumPercentage - percentageRelaxation);
      const passed = passMinimumOnly ? input.resultStatus === 'PASSED' : overallPct >= effectiveMinPct;
      if (!passed) hasFailure = true;
      eligibilityChecks.push({
        conditionCode: 'MINIMUM_PERCENTAGE',
        description: 'Minimum aggregate percentage requirement',
        expectedRule: passMinimumOnly
          ? `Pass minimum (${relaxationNote})`
          : `>= ${effectiveMinPct}%${relaxationNote ? ` (${relaxationNote})` : ''}`,
        actualValue: `${overallPct}% (${totalObtainedNum}/${totalMaxNum})`,
        result: passed ? 'PASS' : 'FAIL',
        explanation: passed
          ? 'Aggregate percentage satisfies the configured threshold.'
          : `Aggregate percentage (${overallPct}%) is below the required ${effectiveMinPct}%.`,
        sourceReference: eligRule.officialReference,
      });
    }

    if (eligRule.minimumTotalMarks !== null) {
      const passed = passMinimumOnly ? input.resultStatus === 'PASSED' : totalObtainedNum >= eligRule.minimumTotalMarks;
      if (!passed) hasFailure = true;
      eligibilityChecks.push({
        conditionCode: 'MINIMUM_TOTAL_MARKS',
        description: 'Minimum aggregate marks requirement',
        expectedRule: passMinimumOnly ? `Pass minimum (${relaxationNote})` : `>= ${eligRule.minimumTotalMarks}`,
        actualValue: `${totalObtainedNum}`,
        result: passed ? 'PASS' : 'FAIL',
        explanation: passed
          ? 'Aggregate marks satisfy the configured threshold.'
          : `Aggregate marks (${totalObtainedNum}) are below the required ${eligRule.minimumTotalMarks}.`,
        sourceReference: eligRule.officialReference,
      });
    }

    // A4. Required subject(s) & subject-level minimum checks
    if (eligRule.requiredSubjectsConfig && eligRule.requiredSubjectsConfig.length > 0) {
      for (const reqSubj of eligRule.requiredSubjectsConfig) {
        const acceptedCodes = reqSubj.subjectCodes.map((c) => c.toUpperCase());
        const matchedMark = input.subjectMarks.find((m) =>
          acceptedCodes.includes(m.subjectCode.toUpperCase()),
        );
        const label = reqSubj.label || reqSubj.subjectCodes.join(' / ');

        if (!matchedMark) {
          hasFailure = true;
          eligibilityChecks.push({
            conditionCode: `REQUIRED_SUBJECT_${acceptedCodes[0] || 'UNKNOWN'}`,
            description: `Required qualifying subject: ${label}`,
            expectedRule: `Must have studied one of: ${acceptedCodes.join(', ')}`,
            actualValue: 'Not found in subject marks',
            result: 'FAIL',
            explanation: `Required subject (${label}) was not found in the candidate's qualifying marks.`,
            sourceReference: eligRule.officialReference,
          });
          continue;
        }

        let subjectPass = true;
        let subjectReason = `Subject ${matchedMark.subjectName} (${matchedMark.subjectCode}) present with ${matchedMark.obtainedMarks}/${matchedMark.maximumMarks}.`;

        if (!passMinimumOnly && typeof reqSubj.minimumMarks === 'number') {
          if (matchedMark.obtainedMarks < reqSubj.minimumMarks) {
            subjectPass = false;
            subjectReason = `Obtained marks (${matchedMark.obtainedMarks}) in ${matchedMark.subjectName} are below minimum ${reqSubj.minimumMarks}.`;
          }
        }
        if (!passMinimumOnly && typeof reqSubj.minimumPercentage === 'number' && matchedMark.maximumMarks > 0) {
          const subjPct = (matchedMark.obtainedMarks / matchedMark.maximumMarks) * 100;
          const effSubjMinPct = Math.max(0, reqSubj.minimumPercentage - percentageRelaxation);
          if (subjPct < effSubjMinPct) {
            subjectPass = false;
            subjectReason = `Subject percentage (${subjPct.toFixed(2)}%) in ${matchedMark.subjectName} is below minimum ${effSubjMinPct}%.`;
          }
        }

        if (!subjectPass) hasFailure = true;
        eligibilityChecks.push({
          conditionCode: `REQUIRED_SUBJECT_${matchedMark.subjectCode.toUpperCase()}`,
          description: `Required qualifying subject: ${label}`,
          expectedRule: acceptedCodes.join(' / '),
          actualValue: `${matchedMark.subjectCode}: ${matchedMark.obtainedMarks}/${matchedMark.maximumMarks}`,
          result: subjectPass ? 'PASS' : 'FAIL',
          explanation: subjectReason,
          sourceReference: eligRule.officialReference,
        });
      }
    }

    const eligibilityStatus = hasFailure
      ? EligibilityStatus.NOT_ELIGIBLE
      : hasPending
        ? EligibilityStatus.CONDITIONALLY_ELIGIBLE
        : EligibilityStatus.ELIGIBLE;

    if (eligibilityStatus === EligibilityStatus.NOT_ELIGIBLE) {
      return {
        eligibilityStatus,
        calculationStatus: CalculationStatus.NOT_ELIGIBLE,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: null,
        errorMessageSafe: null,
        eligibilityChecks,
        indexBreakdown,
        weightageBreakdown,
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: 'Skipped because candidate is not eligible for this programme.',
        },
        tieBreakValues: baseTieBreak,
      };
    }

    // =========================================================================
    // LEVEL B — BASE INDEX CALCULATION
    // =========================================================================
    if (!ctx.boardRule) {
      return {
        eligibilityStatus,
        calculationStatus: CalculationStatus.RULE_NOT_CONFIGURED,
        baseIndexMark: null,
        totalWeightage: 0,
        attemptDeduction: 0,
        otherAdjustments: 0,
        finalRankingMark: null,
        errorCode: 'BOARD_RULE_MISSING',
        errorMessageSafe: 'No board calculation rule is configured for the candidate’s board/scheme.',
        eligibilityChecks,
        indexBreakdown,
        weightageBreakdown,
        attemptBreakdown: {
          attemptCount: input.attemptCount,
          isBettermentExam: input.isBettermentExam,
          deductionApplied: 0,
          explanation: 'Skipped because board calculation rule is missing.',
        },
        tieBreakValues: baseTieBreak,
      };
    }

    let baseTotal = totalObtainedNum;
    if (ctx.boardRule.baseTotalMethod === BaseTotalMethod.NORMALIZE_TO_TARGET) {
      const target = ctx.boardRule.normalizationTarget ?? 1200;
      if (totalMaxNum <= 0) {
        return {
          eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
          calculationStatus: CalculationStatus.CALCULATION_ERROR,
          baseIndexMark: null,
          totalWeightage: 0,
          attemptDeduction: 0,
          otherAdjustments: 0,
          finalRankingMark: null,
          errorCode: 'INVALID_MAX_MARKS',
          errorMessageSafe: 'Maximum total marks must be greater than zero for normalization.',
          eligibilityChecks,
          indexBreakdown,
          weightageBreakdown,
          attemptBreakdown: {
            attemptCount: input.attemptCount,
            isBettermentExam: input.isBettermentExam,
            deductionApplied: 0,
            explanation: 'Calculation aborted due to invalid maximum marks.',
          },
          tieBreakValues: baseTieBreak,
        };
      }
      baseTotal = DecimalMath.normalize(totalObtainedNum, totalMaxNum, target);
      indexBreakdown.push({
        componentCode: 'NORMALIZED_QUALIFYING_TOTAL',
        label: `Normalized Qualifying Total (to ${target})`,
        formula: `(${totalObtainedNum} / ${totalMaxNum}) * ${target}`,
        value: DecimalMath.round(baseTotal, ctx.boardRule.precisionScale, ctx.boardRule.roundingMode),
      });
    } else if (ctx.boardRule.baseTotalMethod === BaseTotalMethod.VHSE_COMPOSITION) {
      // VHSE composition: uses all configured non-excluded subjects (default sum of provided marks)
      indexBreakdown.push({
        componentCode: 'VHSE_QUALIFYING_TOTAL',
        label: 'VHSE Qualifying Examination Total',
        formula: `Sum of VHSE qualifying subjects (${totalObtainedNum}/${totalMaxNum})`,
        value: totalObtainedNum,
      });
    } else {
      indexBreakdown.push({
        componentCode: 'QUALIFYING_TOTAL',
        label: 'Qualifying Examination Total',
        formula: `Sum of qualifying subjects (${totalObtainedNum}/${totalMaxNum})`,
        value: totalObtainedNum,
      });
    }

    let runningBaseIndex = baseTotal;
    let concernedSubjectMarks: number | null = null;

    if (ctx.indexRule && ctx.indexRule.subjectAdjustmentMethod !== SubjectAdjustmentMethod.NONE) {
      const operands = ctx.indexRule.subjectOperandsJson ?? [];
      for (const op of operands) {
        const primaryCodes = op.subjectCodes.map((c) => c.toUpperCase());
        const fallbackCodes = (op.fallbackSubjectCodes ?? []).map((c) => c.toUpperCase());

        let matched = input.subjectMarks.find((m) =>
          primaryCodes.includes(m.subjectCode.toUpperCase()),
        );
        let usedFallback = false;
        if (!matched && fallbackCodes.length > 0) {
          matched = input.subjectMarks.find((m) =>
            fallbackCodes.includes(m.subjectCode.toUpperCase()),
          );
          if (matched) usedFallback = true;
        }

        if (!matched) {
          if (op.required) {
            return {
              eligibilityStatus: EligibilityStatus.REQUIRES_REVIEW,
              calculationStatus: CalculationStatus.REQUIRES_REVIEW,
              baseIndexMark: null,
              totalWeightage: 0,
              attemptDeduction: 0,
              otherAdjustments: 0,
              finalRankingMark: null,
              errorCode: 'REQUIRED_INDEX_SUBJECT_MISSING',
              errorMessageSafe: `Required index subject (${op.roleCode}) was not found for programme formula.`,
              eligibilityChecks,
              indexBreakdown,
              weightageBreakdown,
              attemptBreakdown: {
                attemptCount: input.attemptCount,
                isBettermentExam: input.isBettermentExam,
                deductionApplied: 0,
                explanation: 'Aborted because required index subject is missing.',
              },
              tieBreakValues: baseTieBreak,
            };
          }
          continue;
        }

        if (concernedSubjectMarks === null) {
          concernedSubjectMarks = matched.obtainedMarks;
        }

        let addition = 0;
        let formulaText = '';

        if (op.operator === 'PERCENTAGE_MULTIPLIER') {
          // Exact percentage normalization: (obtained / max) * 100 * factor
          const pct =
            matched.maximumMarks > 0
              ? DecimalMath.mul(DecimalMath.div(matched.obtainedMarks, matched.maximumMarks), 100)
              : 0;
          addition = DecimalMath.mul(pct, op.factor);
          formulaText = `(${matched.obtainedMarks} / ${matched.maximumMarks}) * 100 * ${op.factor}`;
        } else if (op.operator === 'RAW_MULTIPLIER') {
          addition = DecimalMath.mul(matched.obtainedMarks, op.factor);
          formulaText = `${matched.obtainedMarks} * ${op.factor}`;
        } else {
          // RAW
          addition = matched.obtainedMarks;
          formulaText = `${matched.obtainedMarks}`;
        }

        runningBaseIndex = DecimalMath.add(runningBaseIndex, addition);
        indexBreakdown.push({
          componentCode: `SUBJECT_ADD_${op.roleCode}`,
          label: `${matched.subjectName}${usedFallback ? ' (Related Subject Substitution)' : ''}`,
          formula: formulaText,
          value: DecimalMath.round(addition, ctx.precisionScale, ctx.roundingMode),
        });
      }
    }

    const baseIndexMark = DecimalMath.round(
      runningBaseIndex,
      ctx.precisionScale,
      ctx.roundingMode,
    );

    // =========================================================================
    // LEVEL C — WEIGHTAGE & ATTEMPT DEDUCTION -> FINAL RANKING MARK
    // =========================================================================
    let totalWeightageRaw = 0;
    const groupUsageCount = new Map<string, number>();

    const sortedWeightageRules = [...ctx.weightageRules].sort((a, b) => a.priority - b.priority);
    const activeWeightageClaims = input.claims.filter(
      (c) => c.claimType === 'WEIGHTAGE' && c.isClaimed,
    );

    for (const wRule of sortedWeightageRules) {
      const claim = activeWeightageClaims.find(
        (c) => c.claimCode.toUpperCase() === wRule.claimCode.toUpperCase(),
      );
      if (!claim) {
        continue;
      }

      if (wRule.evidenceRequired && !claim.hasDocument) {
        weightageBreakdown.push({
          claimCode: wRule.claimCode,
          name: wRule.name,
          combinationGroup: wRule.combinationGroup,
          bonusMarksConfigured: wRule.bonusMarks,
          appliedMarks: 0,
          status: 'PENDING_VERIFICATION',
          reason: 'Supporting certificate/document is required before bonus marks can be applied.',
        });
        continue;
      }

      if (wRule.combinationGroup) {
        const used = groupUsageCount.get(wRule.combinationGroup) ?? 0;
        if (used >= wRule.maxInGroup) {
          weightageBreakdown.push({
            claimCode: wRule.claimCode,
            name: wRule.name,
            combinationGroup: wRule.combinationGroup,
            bonusMarksConfigured: wRule.bonusMarks,
            appliedMarks: 0,
            status: 'EXCLUDED_BY_GROUP',
            reason: `Mutually exclusive with another applied bonus in group ${wRule.combinationGroup} (max ${wRule.maxInGroup}).`,
          });
          continue;
        }
        groupUsageCount.set(wRule.combinationGroup, used + 1);
      }

      totalWeightageRaw = DecimalMath.add(totalWeightageRaw, wRule.bonusMarks);
      weightageBreakdown.push({
        claimCode: wRule.claimCode,
        name: wRule.name,
        combinationGroup: wRule.combinationGroup,
        bonusMarksConfigured: wRule.bonusMarks,
        appliedMarks: wRule.bonusMarks,
        status: 'APPLIED',
        reason: 'Eligible weightage bonus applied.',
      });
    }

    // Attempt Deduction
    let attemptDeductionRaw = 0;
    let attemptExplanation = 'No attempt deduction rule configured.';

    if (ctx.attemptRule) {
      if (input.isBettermentExam && ctx.attemptRule.excludeBetterment) {
        attemptDeductionRaw = 0;
        attemptExplanation = 'Betterment/improvement examination is excluded from attempt deduction.';
      } else {
        const attempts = Math.max(1, input.attemptCount);
        const chargeableAttempts = ctx.attemptRule.firstAttemptFree
          ? Math.max(0, attempts - 1)
          : attempts;
        const rawDeduction = DecimalMath.mul(chargeableAttempts, ctx.attemptRule.deductionPerAttempt);
        attemptDeductionRaw =
          rawDeduction > ctx.attemptRule.maximumDeduction
            ? ctx.attemptRule.maximumDeduction
            : rawDeduction;
        attemptExplanation =
          chargeableAttempts === 0
            ? 'Passed in first attempt; no deduction applied.'
            : `${chargeableAttempts} additional attempt(s) * ${ctx.attemptRule.deductionPerAttempt}, capped at ${ctx.attemptRule.maximumDeduction}.`;
      }
    }

    const totalWeightage = DecimalMath.round(
      totalWeightageRaw,
      ctx.precisionScale,
      ctx.roundingMode,
    );
    const attemptDeduction = DecimalMath.round(
      attemptDeductionRaw,
      ctx.precisionScale,
      ctx.roundingMode,
    );

    const finalRaw = DecimalMath.sub(
      DecimalMath.add(runningBaseIndex, totalWeightageRaw),
      attemptDeductionRaw,
    );
    const finalRankingMark = DecimalMath.round(finalRaw, ctx.precisionScale, ctx.roundingMode);

    return {
      eligibilityStatus,
      calculationStatus: CalculationStatus.CALCULATED,
      baseIndexMark,
      totalWeightage,
      attemptDeduction,
      otherAdjustments: 0,
      finalRankingMark,
      errorCode: null,
      errorMessageSafe: null,
      eligibilityChecks,
      indexBreakdown,
      weightageBreakdown,
      attemptBreakdown: {
        attemptCount: input.attemptCount,
        isBettermentExam: input.isBettermentExam,
        deductionApplied: attemptDeduction,
        explanation: attemptExplanation,
      },
      tieBreakValues: {
        concernedSubjectMarks,
        englishMarks: baseTieBreak.englishMarks,
        dateOfBirth: baseTieBreak.dateOfBirth,
      },
    };
  }
}
