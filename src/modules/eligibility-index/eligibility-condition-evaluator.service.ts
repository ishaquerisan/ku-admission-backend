import { Injectable } from '@nestjs/common';
import { DecimalMath } from '../../common/utils/decimal-math.util';
import {
  ConditionStatus,
  EligibilityConditionOperator,
  EligibilityConditionType,
} from './models/course-eligibility.enums';

export interface StudentSubjectRecord {
  subjectId: number;
  subjectPublicId?: string;
  subjectCode: string;
  subjectName: string;
  isLanguage: boolean;
  languageType?: string | null;
  maximumMarks: number; // Always loaded from authoritative DB config
  obtainedMarks: number;
}

export interface StudentAcademicProfileInput {
  qualification: string;
  boardId: number;
  boardPublicId?: string;
  boardCode: string;
  streamId: number | null;
  streamPublicId?: string | null;
  streamCode?: string | null;
  resultStatus: string; // 'PASSED' | 'RESULT_AWAITED' | 'FAILED'
  subjectMarks: StudentSubjectRecord[];
  reservationClaims?: string[];
}

export interface EvaluableCondition {
  conditionGroup: number;
  conditionType: EligibilityConditionType;
  operator: EligibilityConditionOperator;
  subjectId: number | null;
  subjectCode?: string | null;
  expectedValue: string | null;
  configuration: Record<string, unknown> | null;
  sequence: number;
  status: ConditionStatus;
}

export interface ConditionEvaluationResult {
  conditionGroup: number;
  conditionType: EligibilityConditionType;
  passed: boolean;
  reason: string;
}

export interface RuleEvaluationResult {
  eligible: boolean;
  matchedGroup: number | null;
  groupResults: Array<{
    conditionGroup: number;
    passed: boolean;
    conditions: ConditionEvaluationResult[];
  }>;
}

export interface ConditionTypeMetadata {
  type: EligibilityConditionType;
  label: string;
  description: string;
  supportedOperators: EligibilityConditionOperator[];
  requiresSubject: boolean;
  requiresExpectedValue: boolean;
}

export const CUSTOM_TEMPLATES = [
  {
    code: 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION',
    label: 'Minimum Aggregate % with Category Relaxation',
    description:
      'Checks aggregate percentage against a base minimum with explicit category relaxations.',
    paramsSchema: ['basePercentage', 'relaxations'],
  },
  {
    code: 'SUBJECT_ANY_OF_WITH_MIN_PERCENTAGE',
    label: 'Any One of Subjects with Minimum %',
    description:
      'Requires at least one subject from the configured list to meet a minimum percentage.',
    paramsSchema: ['subjectCodes', 'minimumPercentage'],
  },
  {
    code: 'EQUIVALENT_QUALIFICATION_ACCEPTED',
    label: 'Accepted Equivalent Qualification',
    description:
      'Accepts any qualification matching the configured list of equivalent qualifications.',
    paramsSchema: ['acceptedQualifications'],
  },
] as const;

export const CONDITION_TYPE_REGISTRY: ConditionTypeMetadata[] = [
  {
    type: EligibilityConditionType.QUALIFICATION,
    label: 'Qualification',
    description: 'Qualifying examination name/level matches configured value(s).',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.NOT_EQUALS,
      EligibilityConditionOperator.IN,
      EligibilityConditionOperator.NOT_IN,
    ],
    requiresSubject: false,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.BOARD,
    label: 'Education Board',
    description: 'Student education board matches configured board(s).',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.NOT_EQUALS,
      EligibilityConditionOperator.IN,
      EligibilityConditionOperator.NOT_IN,
    ],
    requiresSubject: false,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.STREAM,
    label: 'Academic Stream',
    description: 'Student academic stream matches configured stream(s).',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.NOT_EQUALS,
      EligibilityConditionOperator.IN,
      EligibilityConditionOperator.NOT_IN,
    ],
    requiresSubject: false,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.SUBJECT_EXISTS,
    label: 'Subject Studied (Exists)',
    description: 'Student has studied the selected subject in qualifying exam.',
    supportedOperators: [EligibilityConditionOperator.EXISTS],
    requiresSubject: true,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.SUBJECT_PASSED,
    label: 'Subject Passed',
    description: 'Student passed the selected subject according to configured pass percentage/mark.',
    supportedOperators: [EligibilityConditionOperator.EXISTS, EligibilityConditionOperator.GREATER_THAN_OR_EQUAL],
    requiresSubject: true,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.SUBJECT_MARK,
    label: 'Subject Obtained Marks',
    description: 'Obtained marks in the selected subject satisfy a numeric comparison.',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.GREATER_THAN,
      EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
      EligibilityConditionOperator.LESS_THAN,
      EligibilityConditionOperator.LESS_THAN_OR_EQUAL,
    ],
    requiresSubject: true,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.SUBJECT_PERCENTAGE,
    label: 'Subject Percentage',
    description: 'Server-calculated subject percentage satisfies a numeric comparison.',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.GREATER_THAN,
      EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
      EligibilityConditionOperator.LESS_THAN,
      EligibilityConditionOperator.LESS_THAN_OR_EQUAL,
    ],
    requiresSubject: true,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.TOTAL_MARK,
    label: 'Total Qualifying Marks',
    description: 'Total obtained marks across qualifying subjects satisfy a numeric comparison.',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.GREATER_THAN,
      EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
      EligibilityConditionOperator.LESS_THAN,
      EligibilityConditionOperator.LESS_THAN_OR_EQUAL,
    ],
    requiresSubject: false,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.TOTAL_PERCENTAGE,
    label: 'Total Qualifying Percentage',
    description: 'Server-calculated aggregate percentage satisfies a numeric comparison.',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.GREATER_THAN,
      EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
      EligibilityConditionOperator.LESS_THAN,
      EligibilityConditionOperator.LESS_THAN_OR_EQUAL,
    ],
    requiresSubject: false,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.SUBJECT_COUNT,
    label: 'Subject Count',
    description: 'Number of qualifying subjects satisfies a numeric comparison.',
    supportedOperators: [
      EligibilityConditionOperator.EQUALS,
      EligibilityConditionOperator.GREATER_THAN,
      EligibilityConditionOperator.GREATER_THAN_OR_EQUAL,
      EligibilityConditionOperator.LESS_THAN,
      EligibilityConditionOperator.LESS_THAN_OR_EQUAL,
    ],
    requiresSubject: false,
    requiresExpectedValue: true,
  },
  {
    type: EligibilityConditionType.SUBJECT_COMBINATION,
    label: 'Subject Combination',
    description: 'Student has all (or configured minimum count) of the required subjects.',
    supportedOperators: [EligibilityConditionOperator.IN, EligibilityConditionOperator.EXISTS],
    requiresSubject: false,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.LANGUAGE,
    label: 'Language Requirement',
    description: 'Student studied a language subject (or specific language code/type).',
    supportedOperators: [EligibilityConditionOperator.EXISTS, EligibilityConditionOperator.EQUALS, EligibilityConditionOperator.IN],
    requiresSubject: false,
    requiresExpectedValue: false,
  },
  {
    type: EligibilityConditionType.CUSTOM,
    label: 'Custom Approved Template',
    description: 'Evaluates a predefined, tested backend custom eligibility template.',
    supportedOperators: [EligibilityConditionOperator.EXISTS],
    requiresSubject: false,
    requiresExpectedValue: false,
  },
];

@Injectable()
export class EligibilityConditionEvaluatorService {
  isConditionTypeRegistered(type: string): boolean {
    return CONDITION_TYPE_REGISTRY.some((entry) => entry.type === type);
  }

  isCustomTemplateRegistered(templateCode: string): boolean {
    return CUSTOM_TEMPLATES.some((t) => t.code === templateCode);
  }

  private compareNumbers(
    actual: number,
    expected: number,
    operator: EligibilityConditionOperator,
  ): boolean {
    switch (operator) {
      case EligibilityConditionOperator.EQUALS:
        return Math.abs(actual - expected) < 1e-6;
      case EligibilityConditionOperator.NOT_EQUALS:
        return Math.abs(actual - expected) >= 1e-6;
      case EligibilityConditionOperator.GREATER_THAN:
        return actual > expected;
      case EligibilityConditionOperator.GREATER_THAN_OR_EQUAL:
        return actual >= expected;
      case EligibilityConditionOperator.LESS_THAN:
        return actual < expected;
      case EligibilityConditionOperator.LESS_THAN_OR_EQUAL:
        return actual <= expected;
      default:
        return false;
    }
  }

  private compareStringSet(
    actual: string,
    values: string[],
    operator: EligibilityConditionOperator,
  ): boolean {
    const normActual = actual.trim().toUpperCase();
    const normValues = values.map((v) => v.trim().toUpperCase());
    switch (operator) {
      case EligibilityConditionOperator.EQUALS:
        return normValues.length > 0 && normActual === normValues[0];
      case EligibilityConditionOperator.NOT_EQUALS:
        return normValues.length > 0 && normActual !== normValues[0];
      case EligibilityConditionOperator.IN:
        return normValues.includes(normActual);
      case EligibilityConditionOperator.NOT_IN:
        return !normValues.includes(normActual);
      default:
        return false;
    }
  }

  private computeAggregate(profile: StudentAcademicProfileInput): {
    totalObtained: number;
    totalMax: number;
    percentage: number;
  } {
    let totalObtained = 0;
    let totalMax = 0;
    for (const sm of profile.subjectMarks) {
      totalObtained = DecimalMath.add(totalObtained, sm.obtainedMarks);
      totalMax = DecimalMath.add(totalMax, sm.maximumMarks);
    }
    const percentage =
      totalMax > 0
        ? DecimalMath.round(DecimalMath.mul(DecimalMath.div(totalObtained, totalMax), 100), 4, 'HALF_UP')
        : 0;
    return { totalObtained, totalMax, percentage };
  }

  private findSubject(
    profile: StudentAcademicProfileInput,
    subjectId: number | null,
    subjectCode?: string | null,
  ): StudentSubjectRecord | undefined {
    if (subjectId !== null) {
      const byId = profile.subjectMarks.find((s) => s.subjectId === subjectId);
      if (byId) return byId;
    }
    if (subjectCode) {
      const norm = subjectCode.trim().toUpperCase();
      return profile.subjectMarks.find((s) => s.subjectCode.trim().toUpperCase() === norm);
    }
    return undefined;
  }

  evaluateCondition(
    condition: EvaluableCondition,
    profile: StudentAcademicProfileInput,
  ): ConditionEvaluationResult {
    const cfg = condition.configuration ?? {};

    switch (condition.conditionType) {
      case EligibilityConditionType.QUALIFICATION: {
        const list = Array.isArray(cfg.values)
          ? (cfg.values as string[])
          : condition.expectedValue
            ? condition.expectedValue.split(',').map((s) => s.trim())
            : [];
        const passed = this.compareStringSet(profile.qualification || '', list, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Qualification '${profile.qualification}' matches requirement.`
            : `Qualification '${profile.qualification}' does not satisfy ${condition.operator} [${list.join(', ')}].`,
        };
      }

      case EligibilityConditionType.BOARD: {
        const configuredCodes = Array.isArray(cfg.boardCodes)
          ? (cfg.boardCodes as string[])
          : Array.isArray(cfg.values)
            ? (cfg.values as string[])
            : condition.expectedValue
              ? condition.expectedValue.split(',').map((s) => s.trim())
              : [];
        const configuredIds = Array.isArray(cfg.boardIds) ? (cfg.boardIds as number[]) : [];
        const matched =
          configuredIds.length > 0
            ? condition.operator === EligibilityConditionOperator.NOT_IN ||
              condition.operator === EligibilityConditionOperator.NOT_EQUALS
              ? !configuredIds.includes(profile.boardId)
              : configuredIds.includes(profile.boardId)
            : this.compareStringSet(profile.boardCode, configuredCodes, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed: matched,
          reason: matched
            ? `Board '${profile.boardCode}' satisfies rule.`
            : `Board '${profile.boardCode}' does not satisfy board eligibility requirement.`,
        };
      }

      case EligibilityConditionType.STREAM: {
        const configuredCodes = Array.isArray(cfg.streamCodes)
          ? (cfg.streamCodes as string[])
          : Array.isArray(cfg.values)
            ? (cfg.values as string[])
            : condition.expectedValue
              ? condition.expectedValue.split(',').map((s) => s.trim())
              : [];
        const configuredIds = Array.isArray(cfg.streamIds) ? (cfg.streamIds as number[]) : [];
        const matched =
          configuredIds.length > 0
            ? profile.streamId !== null &&
              (condition.operator === EligibilityConditionOperator.NOT_IN ||
              condition.operator === EligibilityConditionOperator.NOT_EQUALS
                ? !configuredIds.includes(profile.streamId)
                : configuredIds.includes(profile.streamId))
            : Boolean(profile.streamCode) &&
              this.compareStringSet(profile.streamCode || '', configuredCodes, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed: matched,
          reason: matched
            ? `Stream satisfies rule.`
            : `Student stream does not match required stream condition.`,
        };
      }

      case EligibilityConditionType.SUBJECT_EXISTS: {
        const subj = this.findSubject(profile, condition.subjectId, condition.subjectCode ?? condition.expectedValue);
        const passed = Boolean(subj);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Required subject '${subj!.subjectName}' is present.`
            : `Required subject is missing from student's qualifying subjects.`,
        };
      }

      case EligibilityConditionType.SUBJECT_PASSED: {
        const subj = this.findSubject(profile, condition.subjectId, condition.subjectCode);
        if (!subj) {
          return {
            conditionGroup: condition.conditionGroup,
            conditionType: condition.conditionType,
            passed: false,
            reason: 'Required subject is missing.',
          };
        }
        const passPct =
          typeof cfg.passPercentage === 'number'
            ? cfg.passPercentage
            : condition.expectedValue !== null && condition.expectedValue !== ''
              ? Number(condition.expectedValue)
              : 30;
        const actualPct =
          subj.maximumMarks > 0
            ? DecimalMath.round(DecimalMath.mul(DecimalMath.div(subj.obtainedMarks, subj.maximumMarks), 100), 4, 'HALF_UP')
            : 0;
        const passed = profile.resultStatus === 'PASSED' && actualPct >= passPct;
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Passed '${subj.subjectName}' with ${actualPct}% (>= ${passPct}%).`
            : `Did not pass '${subj.subjectName}' (${actualPct}%, required >= ${passPct}% and PASSED status).`,
        };
      }

      case EligibilityConditionType.SUBJECT_MARK: {
        const subj = this.findSubject(profile, condition.subjectId, condition.subjectCode);
        if (!subj) {
          return {
            conditionGroup: condition.conditionGroup,
            conditionType: condition.conditionType,
            passed: false,
            reason: 'Required subject is missing.',
          };
        }
        const threshold = Number(condition.expectedValue);
        const passed = Number.isFinite(threshold) && this.compareNumbers(subj.obtainedMarks, threshold, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `${subj.subjectName} marks (${subj.obtainedMarks}) satisfy ${condition.operator} ${threshold}.`
            : `${subj.subjectName} marks (${subj.obtainedMarks}) do not satisfy ${condition.operator} ${threshold}.`,
        };
      }

      case EligibilityConditionType.SUBJECT_PERCENTAGE: {
        const subj = this.findSubject(profile, condition.subjectId, condition.subjectCode);
        if (!subj || subj.maximumMarks <= 0) {
          return {
            conditionGroup: condition.conditionGroup,
            conditionType: condition.conditionType,
            passed: false,
            reason: 'Required subject is missing or has invalid maximum marks.',
          };
        }
        const actualPct = DecimalMath.round(
          DecimalMath.mul(DecimalMath.div(subj.obtainedMarks, subj.maximumMarks), 100),
          4,
          'HALF_UP',
        );
        const threshold = Number(condition.expectedValue);
        const passed = Number.isFinite(threshold) && this.compareNumbers(actualPct, threshold, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `${subj.subjectName} percentage (${actualPct}%) satisfies ${condition.operator} ${threshold}%.`
            : `${subj.subjectName} percentage (${actualPct}%) does not satisfy ${condition.operator} ${threshold}%.`,
        };
      }

      case EligibilityConditionType.TOTAL_MARK: {
        const { totalObtained } = this.computeAggregate(profile);
        const threshold = Number(condition.expectedValue);
        const passed = Number.isFinite(threshold) && this.compareNumbers(totalObtained, threshold, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Total marks (${totalObtained}) satisfy ${condition.operator} ${threshold}.`
            : `Total marks (${totalObtained}) do not satisfy ${condition.operator} ${threshold}.`,
        };
      }

      case EligibilityConditionType.TOTAL_PERCENTAGE: {
        const { percentage } = this.computeAggregate(profile);
        const threshold = Number(condition.expectedValue);
        const passed = Number.isFinite(threshold) && this.compareNumbers(percentage, threshold, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Total percentage (${percentage}%) satisfies ${condition.operator} ${threshold}%.`
            : `Total percentage (${percentage}%) does not satisfy ${condition.operator} ${threshold}%.`,
        };
      }

      case EligibilityConditionType.SUBJECT_COUNT: {
        const count = profile.subjectMarks.length;
        const threshold = Number(condition.expectedValue);
        const passed = Number.isFinite(threshold) && this.compareNumbers(count, threshold, condition.operator);
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Subject count (${count}) satisfies ${condition.operator} ${threshold}.`
            : `Subject count (${count}) does not satisfy ${condition.operator} ${threshold}.`,
        };
      }

      case EligibilityConditionType.SUBJECT_COMBINATION: {
        const requiredSubjectIds = Array.isArray(cfg.subjectIds)
          ? (cfg.subjectIds as number[])
          : [];
        const requiredCodes = Array.isArray(cfg.subjectCodes)
          ? (cfg.subjectCodes as string[]).map((c) => c.trim().toUpperCase())
          : condition.expectedValue
            ? condition.expectedValue.split(',').map((c) => c.trim().toUpperCase())
            : [];
        const minRequired =
          typeof cfg.minCount === 'number'
            ? cfg.minCount
            : Math.max(requiredSubjectIds.length, requiredCodes.length);

        let matchedCount = 0;
        if (requiredSubjectIds.length > 0) {
          const presentIds = new Set(profile.subjectMarks.map((s) => s.subjectId));
          matchedCount = requiredSubjectIds.filter((id) => presentIds.has(id)).length;
        } else {
          const presentCodes = new Set(
            profile.subjectMarks.map((s) => s.subjectCode.trim().toUpperCase()),
          );
          matchedCount = requiredCodes.filter((c) => presentCodes.has(c)).length;
        }

        const passed = minRequired > 0 && matchedCount >= minRequired;
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? `Subject combination satisfied (${matchedCount}/${minRequired} matched).`
            : `Subject combination not satisfied (${matchedCount}/${minRequired} matched).`,
        };
      }

      case EligibilityConditionType.LANGUAGE: {
        const langSubjects = profile.subjectMarks.filter((s) => s.isLanguage);
        const targetCode = condition.expectedValue?.trim().toUpperCase();
        const passed = targetCode
          ? langSubjects.some((s) => s.subjectCode.trim().toUpperCase() === targetCode)
          : langSubjects.length > 0;
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed,
          reason: passed
            ? 'Language subject requirement satisfied.'
            : targetCode
              ? `Required language '${targetCode}' not found.`
              : 'No qualifying language subject found.',
        };
      }

      case EligibilityConditionType.CUSTOM: {
        return this.evaluateCustomTemplate(condition, profile);
      }

      default:
        return {
          conditionGroup: condition.conditionGroup,
          conditionType: condition.conditionType,
          passed: false,
          reason: `Unsupported condition type '${String(condition.conditionType)}'.`,
        };
    }
  }

  private evaluateCustomTemplate(
    condition: EvaluableCondition,
    profile: StudentAcademicProfileInput,
  ): ConditionEvaluationResult {
    const cfg = condition.configuration ?? {};
    const templateCode = String(cfg.templateCode || '');

    if (templateCode === 'MIN_AGGREGATE_WITH_CATEGORY_RELAXATION') {
      const basePct = Number(cfg.basePercentage ?? 0);
      const relaxations = Array.isArray(cfg.relaxations)
        ? (cfg.relaxations as Array<{
            claimCode: string;
            percentageRelaxation?: number;
            passMinimumOnly?: boolean;
          }>)
        : [];
      const claims = (profile.reservationClaims ?? []).map((c) => c.toUpperCase());

      let effectiveMin = basePct;
      let passMinimumOnly = false;
      for (const r of relaxations) {
        if (claims.includes(r.claimCode.toUpperCase())) {
          if (r.passMinimumOnly) passMinimumOnly = true;
          if (typeof r.percentageRelaxation === 'number') {
            effectiveMin = Math.min(effectiveMin, Math.max(0, basePct - r.percentageRelaxation));
          }
        }
      }

      const { percentage } = this.computeAggregate(profile);
      const passed = passMinimumOnly
        ? profile.resultStatus === 'PASSED'
        : percentage >= effectiveMin;
      return {
        conditionGroup: condition.conditionGroup,
        conditionType: condition.conditionType,
        passed,
        reason: passed
          ? `Aggregate (${percentage}%) satisfies custom category-relaxed threshold.`
          : `Aggregate (${percentage}%) is below required ${effectiveMin}%.`,
      };
    }

    if (templateCode === 'SUBJECT_ANY_OF_WITH_MIN_PERCENTAGE') {
      const codes = Array.isArray(cfg.subjectCodes)
        ? (cfg.subjectCodes as string[]).map((c) => c.trim().toUpperCase())
        : [];
      const minPct = Number(cfg.minimumPercentage ?? 0);
      const matched = profile.subjectMarks.find((s) => {
        if (!codes.includes(s.subjectCode.trim().toUpperCase()) || s.maximumMarks <= 0) {
          return false;
        }
        const pct = DecimalMath.round(
          DecimalMath.mul(DecimalMath.div(s.obtainedMarks, s.maximumMarks), 100),
          4,
          'HALF_UP',
        );
        return pct >= minPct;
      });
      return {
        conditionGroup: condition.conditionGroup,
        conditionType: condition.conditionType,
        passed: Boolean(matched),
        reason: matched
          ? `Subject '${matched.subjectName}' satisfies >= ${minPct}%.`
          : `None of [${codes.join(', ')}] satisfied >= ${minPct}%.`,
      };
    }

    if (templateCode === 'EQUIVALENT_QUALIFICATION_ACCEPTED') {
      const accepted = Array.isArray(cfg.acceptedQualifications)
        ? (cfg.acceptedQualifications as string[]).map((q) => q.trim().toUpperCase())
        : [];
      const passed = accepted.includes((profile.qualification || '').trim().toUpperCase());
      return {
        conditionGroup: condition.conditionGroup,
        conditionType: condition.conditionType,
        passed,
        reason: passed
          ? `Qualification '${profile.qualification}' is in accepted equivalents.`
          : `Qualification '${profile.qualification}' is not in accepted equivalents.`,
      };
    }

    return {
      conditionGroup: condition.conditionGroup,
      conditionType: condition.conditionType,
      passed: false,
      reason: `Unsupported custom template '${templateCode}'.`,
    };
  }

  /**
   * Evaluates all active conditions of a rule:
   * - Within each conditionGroup: AND (all active conditions must pass)
   * - Across conditionGroups: OR (at least one complete non-empty group must pass)
   */
  evaluateRule(
    conditions: EvaluableCondition[],
    profile: StudentAcademicProfileInput,
  ): RuleEvaluationResult {
    const activeConditions = conditions.filter((c) => c.status === ConditionStatus.ACTIVE);
    if (activeConditions.length === 0) {
      return { eligible: false, matchedGroup: null, groupResults: [] };
    }

    const groupsMap = new Map<number, EvaluableCondition[]>();
    for (const cond of activeConditions) {
      const list = groupsMap.get(cond.conditionGroup) ?? [];
      list.push(cond);
      groupsMap.set(cond.conditionGroup, list);
    }

    const sortedGroups = Array.from(groupsMap.entries()).sort((a, b) => a[0] - b[0]);
    const groupResults: RuleEvaluationResult['groupResults'] = [];
    let matchedGroup: number | null = null;

    for (const [groupNum, groupConds] of sortedGroups) {
      const ordered = [...groupConds].sort((a, b) => a.sequence - b.sequence);
      const condResults = ordered.map((c) => this.evaluateCondition(c, profile));
      const groupPassed = condResults.length > 0 && condResults.every((r) => r.passed);
      groupResults.push({
        conditionGroup: groupNum,
        passed: groupPassed,
        conditions: condResults,
      });
      if (groupPassed && matchedGroup === null) {
        matchedGroup = groupNum;
      }
    }

    return {
      eligible: matchedGroup !== null,
      matchedGroup,
      groupResults,
    };
  }
}
