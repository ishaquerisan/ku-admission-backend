import { Injectable } from '@nestjs/common';
import {
  FinalTiePolicy,
  NullHandling,
  SortDirection,
  TieBreakFieldCode,
} from './models/rank-lists.enums';

export interface RankableCandidate {
  applicationId: number;
  evaluationId: number;
  applicationNumber: string;
  finalIndex: number;
  ruleSetId: number;
  ruleVersion: number;
  eligibilityStatus: string;
  tieValues: {
    concernedSubjectMarks: number | null;
    englishMarks: number | null;
    qualifyingTotal: number | null;
    baseIndexMark: number | null;
    dateOfBirth: string | null; // ISO YYYY-MM-DD (ASC = older first)
    attemptCount: number | null;
  };
  categoryClaims: Array<{ code: string; status: string }>;
}

export interface TieBreakRuleInput {
  sequence: number;
  fieldCode: TieBreakFieldCode;
  sortDirection: SortDirection;
  nullHandling: NullHandling;
}

export interface RankedCandidateOutput {
  candidate: RankableCandidate;
  rankPosition: number;
  isTie: boolean;
  tieGroupNumber: number | null;
  tieBreakSnapshot: Record<string, unknown>;
}

@Injectable()
export class RankListSortingService {
  /**
   * Checks that all candidates in a single rank list share a comparable Level 5
   * evaluation formula version. Prevents mixing incomparable scores.
   */
  validateScoreComparability(candidates: RankableCandidate[]): {
    comparable: boolean;
    error: string | null;
  } {
    if (candidates.length <= 1) return { comparable: true, error: null };
    const versions = new Set(candidates.map((c) => `${c.ruleSetId}:v${c.ruleVersion}`));
    if (versions.size > 1) {
      return {
        comparable: false,
        error: `Incompatible Level 5 evaluation rule versions detected in the same ranking scope (${[...versions].join(', ')}). Recalculate evaluations under a single published rule version before ranking.`,
      };
    }
    return { comparable: true, error: null };
  }

  /**
   * Pure, deterministic ranking & tie-breaking engine.
   * - Sorts by `finalIndex DESC`, then configured `tieBreakRules` in sequence.
   * - Never uses DB ID, application ID, or insertion timestamp as a merit tie-breaker.
   * - Assigns official ranks strictly by `finalTiePolicy`:
   *   - SAME_RANK (competition ranking: 1, 1, 3)
   *   - DENSE_RANK (1, 1, 2)
   *   - MANUAL_REVIEW / UNIVERSITY_DEFINED_FINAL_RULE (preserves same rank & flags tie group)
   */
  rankCandidates(
    candidates: RankableCandidate[],
    tieBreakRules: TieBreakRuleInput[],
    finalTiePolicy: FinalTiePolicy,
  ): RankedCandidateOutput[] {
    if (candidates.length === 0) return [];

    const sortedRules = [...tieBreakRules].sort((a, b) => a.sequence - b.sequence);

    // Deterministic sort: merit comparison first; applicationNumber only for stable storage order (never alters official rank!)
    const sorted = [...candidates].sort((a, b) => {
      const meritCmp = this.compareMerit(a, b, sortedRules);
      if (meritCmp !== 0) return meritCmp;
      return a.applicationNumber.localeCompare(b.applicationNumber);
    });

    const results: RankedCandidateOutput[] = [];
    let currentRank = 1;
    let tieGroupCounter = 0;

    for (let i = 0; i < sorted.length; i++) {
      const curr = sorted[i];
      const prev = i > 0 ? sorted[i - 1] : null;
      const next = i + 1 < sorted.length ? sorted[i + 1] : null;

      const tiedWithPrev = prev !== null && this.compareMerit(prev, curr, sortedRules) === 0;
      const tiedWithNext = next !== null && this.compareMerit(curr, next, sortedRules) === 0;
      const isTie = tiedWithPrev || tiedWithNext;

      if (i > 0) {
        if (!tiedWithPrev) {
          currentRank =
            finalTiePolicy === FinalTiePolicy.DENSE_RANK ? currentRank + 1 : i + 1;
        }
      }

      let tieGroupNumber: number | null = null;
      if (isTie) {
        if (!tiedWithPrev) {
          tieGroupCounter += 1;
        }
        tieGroupNumber = tieGroupCounter;
      }

      results.push({
        candidate: curr,
        rankPosition: currentRank,
        isTie,
        tieGroupNumber,
        tieBreakSnapshot: {
          finalIndex: curr.finalIndex,
          ...curr.tieValues,
          appliedRules: sortedRules.map((r) => `${r.fieldCode}:${r.sortDirection}`),
          finalTiePolicy,
        },
      });
    }

    return results;
  }

  private compareMerit(
    a: RankableCandidate,
    b: RankableCandidate,
    rules: TieBreakRuleInput[],
  ): number {
    // 1. Primary score: Higher Final Index first (fixed 4-decimal comparison)
    const scoreDiff = Math.round(b.finalIndex * 10000) - Math.round(a.finalIndex * 10000);
    if (scoreDiff !== 0) return scoreDiff;

    // 2. Configured tie-break sequence
    for (const rule of rules) {
      const valA = this.extractTieValue(a, rule.fieldCode);
      const valB = this.extractTieValue(b, rule.fieldCode);

      if (valA === null && valB === null) continue;
      if (valA === null) return rule.nullHandling === NullHandling.NULLS_FIRST ? -1 : 1;
      if (valB === null) return rule.nullHandling === NullHandling.NULLS_FIRST ? 1 : -1;

      if (valA !== valB) {
        if (typeof valA === 'string' && typeof valB === 'string') {
          const cmp = valA.localeCompare(valB);
          return rule.sortDirection === SortDirection.ASC ? cmp : -cmp;
        }
        const numDiff = Number(valA) - Number(valB);
        return rule.sortDirection === SortDirection.ASC ? numDiff : -numDiff;
      }
    }

    return 0;
  }

  private extractTieValue(
    candidate: RankableCandidate,
    fieldCode: TieBreakFieldCode,
  ): number | string | null {
    switch (fieldCode) {
      case TieBreakFieldCode.CONCERNED_SUBJECT_MARKS:
        return candidate.tieValues.concernedSubjectMarks;
      case TieBreakFieldCode.ENGLISH_MARKS:
        return candidate.tieValues.englishMarks;
      case TieBreakFieldCode.QUALIFYING_TOTAL:
        return candidate.tieValues.qualifyingTotal;
      case TieBreakFieldCode.BASE_INDEX_MARK:
        return candidate.tieValues.baseIndexMark;
      case TieBreakFieldCode.DATE_OF_BIRTH:
        return candidate.tieValues.dateOfBirth;
      case TieBreakFieldCode.ATTEMPT_COUNT:
        return candidate.tieValues.attemptCount;
      default:
        return null;
    }
  }
}
