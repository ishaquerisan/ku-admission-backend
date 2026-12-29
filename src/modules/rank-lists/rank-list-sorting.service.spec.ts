import {
  RankableCandidate,
  RankListSortingService,
  TieBreakRuleInput,
} from './rank-list-sorting.service';
import {
  FinalTiePolicy,
  NullHandling,
  SortDirection,
  TieBreakFieldCode,
} from './models/rank-lists.enums';

describe('RankListSortingService', () => {
  const service = new RankListSortingService();

  const makeCandidate = (
    id: number,
    finalIndex: number,
    overrides: Partial<RankableCandidate['tieValues']> = {},
    ruleVersion = 1,
  ): RankableCandidate => ({
    applicationId: id,
    evaluationId: id * 10,
    applicationNumber: `APP-2025-${String(id).padStart(4, '0')}`,
    finalIndex,
    ruleSetId: 1,
    ruleVersion,
    eligibilityStatus: 'ELIGIBLE',
    tieValues: {
      concernedSubjectMarks: 90,
      englishMarks: 85,
      qualifyingTotal: 1100,
      baseIndexMark: finalIndex,
      dateOfBirth: '2007-05-10',
      attemptCount: 1,
      ...overrides,
    },
    categoryClaims: [],
  });

  const standardRules: TieBreakRuleInput[] = [
    {
      sequence: 1,
      fieldCode: TieBreakFieldCode.CONCERNED_SUBJECT_MARKS,
      sortDirection: SortDirection.DESC,
      nullHandling: NullHandling.NULLS_LAST,
    },
    {
      sequence: 2,
      fieldCode: TieBreakFieldCode.ENGLISH_MARKS,
      sortDirection: SortDirection.DESC,
      nullHandling: NullHandling.NULLS_LAST,
    },
    {
      sequence: 3,
      fieldCode: TieBreakFieldCode.DATE_OF_BIRTH,
      sortDirection: SortDirection.ASC, // older first
      nullHandling: NullHandling.NULLS_LAST,
    },
  ];

  it('orders by finalIndex DESC and breaks ties strictly by configured tie-break rules', () => {
    const candidates = [
      makeCandidate(1, 1050.5, { concernedSubjectMarks: 92, englishMarks: 88, dateOfBirth: '2007-08-01' }),
      makeCandidate(2, 1080.0, { concernedSubjectMarks: 80 }),
      makeCandidate(3, 1050.5, { concernedSubjectMarks: 95, englishMarks: 80 }),
      makeCandidate(4, 1050.5, { concernedSubjectMarks: 92, englishMarks: 88, dateOfBirth: '2006-11-15' }),
    ];

    const ranked = service.rankCandidates(candidates, standardRules, FinalTiePolicy.SAME_RANK);
    expect(ranked.map((r) => r.candidate.applicationId)).toEqual([2, 3, 4, 1]);
    expect(ranked.map((r) => r.rankPosition)).toEqual([1, 2, 3, 4]);
    expect(ranked.every((r) => !r.isTie)).toBe(true);
  });

  it('assigns SAME_RANK (1, 1, 3) vs DENSE_RANK (1, 1, 2) on exact merit ties without hidden ID tie-breaking', () => {
    const candidates = [
      makeCandidate(10, 1000, { concernedSubjectMarks: 90, englishMarks: 85, dateOfBirth: '2007-01-01' }),
      makeCandidate(11, 1000, { concernedSubjectMarks: 90, englishMarks: 85, dateOfBirth: '2007-01-01' }),
      makeCandidate(12, 990, { concernedSubjectMarks: 90, englishMarks: 85, dateOfBirth: '2007-01-01' }),
    ];

    const sameRank = service.rankCandidates(candidates, standardRules, FinalTiePolicy.SAME_RANK);
    expect(sameRank.map((r) => r.rankPosition)).toEqual([1, 1, 3]);
    expect(sameRank[0].isTie).toBe(true);
    expect(sameRank[1].isTie).toBe(true);
    expect(sameRank[0].tieGroupNumber).toBe(1);
    expect(sameRank[1].tieGroupNumber).toBe(1);
    expect(sameRank[2].isTie).toBe(false);

    const denseRank = service.rankCandidates(candidates, standardRules, FinalTiePolicy.DENSE_RANK);
    expect(denseRank.map((r) => r.rankPosition)).toEqual([1, 1, 2]);
  });

  it('blocks incomparable Level 5 evaluation rule versions in the same ranking scope', () => {
    const candidates = [
      makeCandidate(1, 1020, {}, 1),
      makeCandidate(2, 1010, {}, 2),
    ];
    const check = service.validateScoreComparability(candidates);
    expect(check.comparable).toBe(false);
    expect(check.error).toContain('Incompatible Level 5 evaluation rule versions');
  });
});
