import { Injectable } from '@nestjs/common';
import {
  AllotmentResultStatus,
  IgcvrPhaseCode,
  SeatMovementEventType,
} from './models/allotment.enums';

export interface IgcvrPreferenceInput {
  priority: number;
  courseOfferingId: number;
  courseId: number;
  collegeName?: string;
  courseName?: string;
  isEligible: boolean;
}

export interface IgcvrCandidateInput {
  applicationId: number;
  applicationNumber: string;
  /** Course-specific General Merit rank: courseId -> rankPosition (1 is best) */
  generalRankByCourse: Record<number, number>;
  /** Category-specific rank per course: `${courseId}:${categoryCode}` -> rankPosition */
  categoryRankByCourseAndCat: Record<string, number>;
  /** Validated category codes the candidate may compete in */
  eligibleCategories: string[];
  /** Contiguous priority-ordered preferences */
  preferences: IgcvrPreferenceInput[];
  /** Prior-round active allotment if carrying forward */
  priorAllotment?: {
    courseOfferingId: number;
    courseId: number;
    poolKey: string;
    poolCode: string;
    categoryCode: string;
    seatType: string;
    priority: number;
    rankUsed: number;
    isFrozen?: boolean;
  } | null;
}

export interface IgcvrSeatPoolInput {
  poolKey: string; // `${courseOfferingId}:${poolCode}:${categoryCode}:${seatType}`
  courseOfferingId: number;
  courseId: number;
  poolCode: string;
  categoryCode: string; // 'OPEN' for open merit, or 'SC', 'ST', 'ETB', 'MU', 'EWS', etc.
  seatType: 'REGULAR' | 'ADDITIONAL';
  capacity: number;
}

export interface IgcvrConversionRuleInput {
  sourceCategoryCode: string;
  targetCategoryCode: string;
  sequence: number;
}

export interface IgcvrPolicyInput {
  includeReservedInGeneral: boolean;
  allowCategoryUpgrades: boolean;
  allowOpenUpgrades: boolean;
  freezeFirstPreference: boolean;
  enableVacancyConversion: boolean;
  categoryProcessingOrder: string[];
  maxIterations: number;
}

export interface IgcvrPhaseLog {
  iteration: number;
  phaseCode: IgcvrPhaseCode;
  allocationsMade: number;
  upgradesMade: number;
  seatsReleased: number;
  diagnostics: Record<string, unknown>;
}

export interface IgcvrMovementEvent {
  iteration: number;
  phaseCode: IgcvrPhaseCode;
  courseOfferingId: number;
  poolKey: string;
  eventType: SeatMovementEventType;
  applicationId: number | null;
  availableBefore: number;
  availableAfter: number;
  reasonCode: string;
}

export interface IgcvrCandidateResult {
  applicationId: number;
  applicationNumber: string;
  courseOfferingId: number | null;
  poolKey: string | null;
  poolCode: string | null;
  categoryCode: string | null;
  seatType: string | null;
  allottedPriority: number | null;
  rankUsed: number | null;
  rankListTypeUsed: string | null;
  allotmentPhase: IgcvrPhaseCode | null;
  iteration: number | null;
  resultStatus: AllotmentResultStatus;
  previousSeatReleased: boolean;
  decisionTrace: Record<string, unknown>;
}

export interface IgcvrPoolSummary {
  poolKey: string;
  courseOfferingId: number;
  courseId: number;
  poolCode: string;
  categoryCode: string;
  seatType: string;
  capacity: number;
  consumed: number;
  vacant: number;
}

export interface IgcvrExecutionOutput {
  iterationsExecuted: number;
  converged: boolean;
  phases: IgcvrPhaseLog[];
  movements: IgcvrMovementEvent[];
  results: IgcvrCandidateResult[];
  poolSummaries: IgcvrPoolSummary[];
  invariantErrors: string[];
}

interface ActiveHolding {
  courseOfferingId: number;
  courseId: number;
  poolKey: string;
  poolCode: string;
  categoryCode: string;
  seatType: string;
  priority: number;
  rankUsed: number;
  rankListTypeUsed: string;
  phase: IgcvrPhaseCode;
  iteration: number;
  wasUpgraded: boolean;
  previousSeatReleased: boolean;
  isFrozen: boolean;
}

/**
 * Pure, deterministic, centralized 5-Phase IGCVR Allotment Engine
 * (Iterative General–Category Vacancy Reallocation).
 *
 * Guarantees:
 * 1. One centralized allocation manager across all offerings/courses.
 * 2. Course-specific rank resolution — never compares ranks across unrelated courses.
 * 3. Strictly monotonic preference improvement on upgrades (provable finite termination).
 * 4. Atomic paired seat release & new allocation in the append-only movement ledger.
 * 5. Deterministic output independent of input array order.
 */
@Injectable()
export class IgcvrAllotmentEngineService {
  execute(
    candidatesInput: IgcvrCandidateInput[],
    poolsInput: IgcvrSeatPoolInput[],
    policy: IgcvrPolicyInput,
    conversionRules: IgcvrConversionRuleInput[] = [],
  ): IgcvrExecutionOutput {
    // Sort deterministically by applicationNumber so input order never alters results
    const candidates = [...candidatesInput].sort((a, b) =>
      a.applicationNumber.localeCompare(b.applicationNumber),
    );

    const poolMap = new Map<string, { input: IgcvrSeatPoolInput; available: number }>();
    const openPoolsByOffering = new Map<number, string[]>();
    const catPoolsByOfferingAndCat = new Map<string, string[]>();

    for (const p of [...poolsInput].sort((a, b) => a.poolKey.localeCompare(b.poolKey))) {
      const cap = Math.max(0, p.capacity);
      poolMap.set(p.poolKey, { input: p, available: cap });

      if (p.categoryCode.toUpperCase() === 'OPEN' && p.seatType === 'REGULAR') {
        const list = openPoolsByOffering.get(p.courseOfferingId) ?? [];
        list.push(p.poolKey);
        openPoolsByOffering.set(p.courseOfferingId, list);
      } else {
        const key = `${p.courseOfferingId}:${p.categoryCode.toUpperCase()}`;
        const list = catPoolsByOfferingAndCat.get(key) ?? [];
        list.push(p.poolKey);
        catPoolsByOfferingAndCat.set(key, list);
      }
    }

    const holdings = new Map<number, ActiveHolding>();
    const phases: IgcvrPhaseLog[] = [];
    const movements: IgcvrMovementEvent[] = [];

    // Seed prior-round carry-forward allotments if present
    for (const c of candidates) {
      if (c.priorAllotment) {
        const poolEntry = poolMap.get(c.priorAllotment.poolKey);
        if (poolEntry && poolEntry.available > 0) {
          poolEntry.available -= 1;
          holdings.set(c.applicationId, {
            courseOfferingId: c.priorAllotment.courseOfferingId,
            courseId: c.priorAllotment.courseId,
            poolKey: c.priorAllotment.poolKey,
            poolCode: c.priorAllotment.poolCode,
            categoryCode: c.priorAllotment.categoryCode,
            seatType: c.priorAllotment.seatType,
            priority: c.priorAllotment.priority,
            rankUsed: c.priorAllotment.rankUsed,
            rankListTypeUsed: c.priorAllotment.categoryCode === 'OPEN' ? 'GENERAL' : c.priorAllotment.categoryCode,
            phase: IgcvrPhaseCode.GENERAL_ALLOCATION,
            iteration: 0,
            wasUpgraded: false,
            previousSeatReleased: false,
            isFrozen: Boolean(c.priorAllotment.isFrozen),
          });
        }
      }
    }

    // Derive deterministic category processing order from policy or available non-OPEN pools
    const configuredOrder =
      policy.categoryProcessingOrder && policy.categoryProcessingOrder.length > 0
        ? policy.categoryProcessingOrder.map((c) => c.toUpperCase())
        : [
            ...new Set(
              poolsInput
                .map((p) => p.categoryCode.toUpperCase())
                .filter((code) => code !== 'OPEN'),
            ),
          ].sort();

    const releaseHolding = (
      appId: number,
      iteration: number,
      phaseCode: IgcvrPhaseCode,
      reasonCode: string,
    ): boolean => {
      const prev = holdings.get(appId);
      if (!prev) return false;
      const poolEntry = poolMap.get(prev.poolKey);
      if (poolEntry) {
        const before = poolEntry.available;
        poolEntry.available += 1;
        movements.push({
          iteration,
          phaseCode,
          courseOfferingId: prev.courseOfferingId,
          poolKey: prev.poolKey,
          eventType: SeatMovementEventType.RELEASE,
          applicationId: appId,
          availableBefore: before,
          availableAfter: poolEntry.available,
          reasonCode,
        });
      }
      holdings.delete(appId);
      return true;
    };

    const allocatePool = (
      c: IgcvrCandidateInput,
      pref: IgcvrPreferenceInput,
      poolKey: string,
      rankUsed: number,
      rankListTypeUsed: string,
      iteration: number,
      phaseCode: IgcvrPhaseCode,
    ): { allocated: boolean; upgraded: boolean; released: boolean } => {
      const poolEntry = poolMap.get(poolKey);
      if (!poolEntry || poolEntry.available <= 0) {
        return { allocated: false, upgraded: false, released: false };
      }

      const prev = holdings.get(c.applicationId);
      const isUpgrade = Boolean(prev);
      let released = false;
      if (prev) {
        if (pref.priority >= prev.priority) {
          return { allocated: false, upgraded: false, released: false };
        }
        released = releaseHolding(c.applicationId, iteration, phaseCode, 'UPGRADE_TO_BETTER_PRIORITY');
      }

      const before = poolEntry.available;
      poolEntry.available -= 1;
      movements.push({
        iteration,
        phaseCode,
        courseOfferingId: pref.courseOfferingId,
        poolKey,
        eventType: isUpgrade
          ? SeatMovementEventType.UPGRADE_TRANSFER
          : SeatMovementEventType.ALLOCATE,
        applicationId: c.applicationId,
        availableBefore: before,
        availableAfter: poolEntry.available,
        reasonCode: isUpgrade ? 'UPGRADED_PRIORITY' : 'INITIAL_ALLOCATION',
      });

      holdings.set(c.applicationId, {
        courseOfferingId: pref.courseOfferingId,
        courseId: pref.courseId,
        poolKey,
        poolCode: poolEntry.input.poolCode,
        categoryCode: poolEntry.input.categoryCode,
        seatType: poolEntry.input.seatType,
        priority: pref.priority,
        rankUsed,
        rankListTypeUsed,
        phase: phaseCode,
        iteration,
        wasUpgraded: isUpgrade || Boolean(prev?.wasUpgraded),
        previousSeatReleased: released || Boolean(prev?.previousSeatReleased),
        isFrozen: false,
      });

      return { allocated: true, upgraded: isUpgrade, released };
    };

    const canCandidateParticipateInUpgrade = (
      c: IgcvrCandidateInput,
      allowUpgrades: boolean,
    ): boolean => {
      const prev = holdings.get(c.applicationId);
      if (!prev) return true;
      if (prev.isFrozen) return false;
      if (!allowUpgrades) return false;
      if (policy.freezeFirstPreference && prev.priority === 1) return false;
      return true;
    };

    // Helper: Run General/Open allocation pass (used in Phase 1 and Phase 3)
    const runOpenMeritPass = (
      iteration: number,
      phaseCode: IgcvrPhaseCode,
      allowUpgrades: boolean,
    ): { allocations: number; upgrades: number; released: number } => {
      let allocations = 0;
      let upgrades = 0;
      let released = 0;

      // Collect all distinct courses that have open pools with available seats
      const coursesWithOpenSeats = new Set<number>();
      for (const [, p] of poolMap) {
        if (
          p.available > 0 &&
          p.input.categoryCode.toUpperCase() === 'OPEN' &&
          p.input.seatType === 'REGULAR'
        ) {
          coursesWithOpenSeats.add(p.input.courseId);
        }
      }

      // Deterministic course-scoped merit processing (never compare ranks across different courses!)
      const sortedCourses = [...coursesWithOpenSeats].sort((a, b) => a - b);

      for (const courseId of sortedCourses) {
        const eligibleForCourse = candidates
          .filter((c) => {
            if (c.generalRankByCourse[courseId] === undefined) return false;
            if (!policy.includeReservedInGeneral && c.eligibleCategories.length > 0) return false;
            return canCandidateParticipateInUpgrade(c, allowUpgrades);
          })
          .sort((a, b) => {
            const rankDiff = a.generalRankByCourse[courseId] - b.generalRankByCourse[courseId];
            if (rankDiff !== 0) return rankDiff;
            return a.applicationNumber.localeCompare(b.applicationNumber);
          });

        for (const c of eligibleForCourse) {
          const prev = holdings.get(c.applicationId);
          const sortedPrefs = [...c.preferences]
            .filter((p) => p.isEligible && p.courseId === courseId)
            .sort((a, b) => a.priority - b.priority);

          for (const pref of sortedPrefs) {
            if (prev && pref.priority >= prev.priority) break;
            const openPoolKeys = openPoolsByOffering.get(pref.courseOfferingId) ?? [];
            const availableKey = openPoolKeys.find((k) => (poolMap.get(k)?.available ?? 0) > 0);
            if (!availableKey) continue;

            const res = allocatePool(
              c,
              pref,
              availableKey,
              c.generalRankByCourse[courseId],
              'GENERAL',
              iteration,
              phaseCode,
            );
            if (res.allocated) {
              allocations++;
              if (res.upgraded) upgrades++;
              if (res.released) released++;
              break;
            }
          }
        }
      }

      return { allocations, upgrades, released };
    };

    // Helper: Run Category-wise allocation pass (used in Phase 2 and Phase 4)
    const runCategoryPass = (
      iteration: number,
      phaseCode: IgcvrPhaseCode,
      allowUpgrades: boolean,
    ): { allocations: number; upgrades: number; released: number } => {
      let allocations = 0;
      let upgrades = 0;
      let released = 0;

      for (const catCode of configuredOrder) {
        const coursesWithCatSeats = new Set<number>();
        for (const [, p] of poolMap) {
          if (p.available > 0 && p.input.categoryCode.toUpperCase() === catCode) {
            coursesWithCatSeats.add(p.input.courseId);
          }
        }

        const sortedCourses = [...coursesWithCatSeats].sort((a, b) => a - b);

        for (const courseId of sortedCourses) {
          const rankKey = `${courseId}:${catCode}`;
          const eligibleForCat = candidates
            .filter((c) => {
              if (!c.eligibleCategories.includes(catCode)) return false;
              const rank =
                c.categoryRankByCourseAndCat[rankKey] ?? c.generalRankByCourse[courseId];
              if (rank === undefined) return false;
              return canCandidateParticipateInUpgrade(c, allowUpgrades);
            })
            .sort((a, b) => {
              const rankA =
                a.categoryRankByCourseAndCat[rankKey] ?? a.generalRankByCourse[courseId];
              const rankB =
                b.categoryRankByCourseAndCat[rankKey] ?? b.generalRankByCourse[courseId];
              if (rankA !== rankB) return rankA - rankB;
              return a.applicationNumber.localeCompare(b.applicationNumber);
            });

          for (const c of eligibleForCat) {
            const prev = holdings.get(c.applicationId);
            const sortedPrefs = [...c.preferences]
              .filter((p) => p.isEligible && p.courseId === courseId)
              .sort((a, b) => a.priority - b.priority);

            for (const pref of sortedPrefs) {
              if (prev && pref.priority >= prev.priority) break;
              const catPoolKeys =
                catPoolsByOfferingAndCat.get(`${pref.courseOfferingId}:${catCode}`) ?? [];
              const availableKey = catPoolKeys.find((k) => (poolMap.get(k)?.available ?? 0) > 0);
              if (!availableKey) continue;

              const rankUsed =
                c.categoryRankByCourseAndCat[rankKey] ?? c.generalRankByCourse[courseId];
              const res = allocatePool(
                c,
                pref,
                availableKey,
                rankUsed,
                catCode,
                iteration,
                phaseCode,
              );
              if (res.allocated) {
                allocations++;
                if (res.upgraded) upgrades++;
                if (res.released) released++;
                break;
              }
            }
          }
        }
      }

      return { allocations, upgrades, released };
    };

    // =========================================================================
    // MAIN 5-PHASE IGCVR LOOP (Monotonic Convergence)
    // =========================================================================
    const maxIter = Math.max(1, policy.maxIterations || 50);
    let iteration = 0;
    let converged = false;

    while (iteration < maxIter) {
      iteration += 1;
      let iterChanges = 0;

      // PHASE 1 — GENERAL / OPEN MERIT ALLOCATION
      const p1 = runOpenMeritPass(
        iteration,
        IgcvrPhaseCode.GENERAL_ALLOCATION,
        iteration === 1 ? policy.allowOpenUpgrades : policy.allowOpenUpgrades,
      );
      phases.push({
        iteration,
        phaseCode: IgcvrPhaseCode.GENERAL_ALLOCATION,
        allocationsMade: p1.allocations,
        upgradesMade: p1.upgrades,
        seatsReleased: p1.released,
        diagnostics: {},
      });
      iterChanges += p1.allocations;

      // PHASE 2 — CATEGORY-WISE ALLOCATION & ELIGIBLE UPGRADES
      const p2 = runCategoryPass(
        iteration,
        IgcvrPhaseCode.CATEGORY_ALLOCATION,
        policy.allowCategoryUpgrades,
      );
      phases.push({
        iteration,
        phaseCode: IgcvrPhaseCode.CATEGORY_ALLOCATION,
        allocationsMade: p2.allocations,
        upgradesMade: p2.upgrades,
        seatsReleased: p2.released,
        diagnostics: {},
      });
      iterChanges += p2.allocations;

      // PHASE 3 — GENERAL / OPEN VACANCY REFILL
      const p3 = runOpenMeritPass(
        iteration,
        IgcvrPhaseCode.GENERAL_VACANCY_REFILL,
        policy.allowOpenUpgrades,
      );
      phases.push({
        iteration,
        phaseCode: IgcvrPhaseCode.GENERAL_VACANCY_REFILL,
        allocationsMade: p3.allocations,
        upgradesMade: p3.upgrades,
        seatsReleased: p3.released,
        diagnostics: {},
      });
      iterChanges += p3.allocations;

      // PHASE 4 — CATEGORY VACANCY REFILL
      const p4 = runCategoryPass(
        iteration,
        IgcvrPhaseCode.CATEGORY_VACANCY_REFILL,
        policy.allowCategoryUpgrades,
      );
      phases.push({
        iteration,
        phaseCode: IgcvrPhaseCode.CATEGORY_VACANCY_REFILL,
        allocationsMade: p4.allocations,
        upgradesMade: p4.upgrades,
        seatsReleased: p4.released,
        diagnostics: {},
      });
      iterChanges += p4.allocations;

      // Optional Level 6 Vacancy Conversion (only when explicitly enabled in round policy)
      if (iterChanges === 0 && policy.enableVacancyConversion && conversionRules.length > 0) {
        let convertedSeats = 0;
        const sortedConv = [...conversionRules].sort((a, b) => a.sequence - b.sequence);
        for (const rule of sortedConv) {
          const srcCode = rule.sourceCategoryCode.toUpperCase();
          const tgtCode = rule.targetCategoryCode.toUpperCase();
          for (const [, srcPool] of poolMap) {
            if (
              srcPool.available > 0 &&
              srcPool.input.seatType === 'REGULAR' &&
              srcPool.input.categoryCode.toUpperCase() === srcCode
            ) {
              const targetKeys =
                tgtCode === 'OPEN'
                  ? openPoolsByOffering.get(srcPool.input.courseOfferingId) ?? []
                  : catPoolsByOfferingAndCat.get(`${srcPool.input.courseOfferingId}:${tgtCode}`) ?? [];
              const targetKey = targetKeys[0];
              if (!targetKey) continue;
              const tgtPool = poolMap.get(targetKey);
              if (!tgtPool) continue;

              const seatsToMove = srcPool.available;
              const srcBefore = srcPool.available;
              const tgtBefore = tgtPool.available;
              srcPool.available = 0;
              tgtPool.available += seatsToMove;
              convertedSeats += seatsToMove;

              movements.push({
                iteration,
                phaseCode: IgcvrPhaseCode.VACANCY_CONVERSION,
                courseOfferingId: srcPool.input.courseOfferingId,
                poolKey: srcPool.input.poolKey,
                eventType: SeatMovementEventType.CONVERT,
                applicationId: null,
                availableBefore: srcBefore,
                availableAfter: 0,
                reasonCode: `CONVERT_${srcCode}_TO_${tgtCode}`,
              });
              movements.push({
                iteration,
                phaseCode: IgcvrPhaseCode.VACANCY_CONVERSION,
                courseOfferingId: tgtPool.input.courseOfferingId,
                poolKey: tgtPool.input.poolKey,
                eventType: SeatMovementEventType.RESTORE,
                applicationId: null,
                availableBefore: tgtBefore,
                availableAfter: tgtPool.available,
                reasonCode: `RECEIVED_CONVERT_${srcCode}_TO_${tgtCode}`,
              });
            }
          }
        }
        if (convertedSeats > 0) {
          phases.push({
            iteration,
            phaseCode: IgcvrPhaseCode.VACANCY_CONVERSION,
            allocationsMade: 0,
            upgradesMade: 0,
            seatsReleased: convertedSeats,
            diagnostics: { convertedSeats },
          });
          iterChanges += convertedSeats;
        }
      }

      // PHASE 5 — ITERATIVE RECONCILIATION CHECK
      if (iterChanges === 0) {
        converged = true;
        break;
      }
    }

    // Build candidate-level results & explainability traces
    const results: IgcvrCandidateResult[] = candidates.map((c) => {
      const h = holdings.get(c.applicationId);
      if (!h) {
        return {
          applicationId: c.applicationId,
          applicationNumber: c.applicationNumber,
          courseOfferingId: null,
          poolKey: null,
          poolCode: null,
          categoryCode: null,
          seatType: null,
          allottedPriority: null,
          rankUsed: null,
          rankListTypeUsed: null,
          allotmentPhase: null,
          iteration: null,
          resultStatus: AllotmentResultStatus.UNALLOTTED,
          previousSeatReleased: false,
          decisionTrace: {
            applicationId: c.applicationId,
            applicationNumber: c.applicationNumber,
            generalRankByCourse: c.generalRankByCourse,
            eligibleCategories: c.eligibleCategories,
            preferencesChecked: c.preferences.length,
            reasonCode: 'ALL_PREFERRED_POOLS_EXHAUSTED',
            reason:
              c.preferences.length === 0
                ? 'No valid eligible preferences were submitted.'
                : 'Higher-ranked candidates filled all available seats in the selected preferences.',
          },
        };
      }

      const status = h.wasUpgraded
        ? AllotmentResultStatus.UPGRADED
        : c.priorAllotment && c.priorAllotment.poolKey === h.poolKey
          ? AllotmentResultStatus.RETAINED
          : AllotmentResultStatus.ALLOTTED;

      const matchedPref = c.preferences.find((p) => p.priority === h.priority);
      const skippedHigher = c.preferences
        .filter((p) => p.priority < h.priority)
        .map((p) => ({
          priority: p.priority,
          courseOfferingId: p.courseOfferingId,
          reason: p.isEligible ? 'NO_VACANCY_AT_RANK' : 'NOT_ELIGIBLE',
        }));

      return {
        applicationId: c.applicationId,
        applicationNumber: c.applicationNumber,
        courseOfferingId: h.courseOfferingId,
        poolKey: h.poolKey,
        poolCode: h.poolCode,
        categoryCode: h.categoryCode,
        seatType: h.seatType,
        allottedPriority: h.priority,
        rankUsed: h.rankUsed,
        rankListTypeUsed: h.rankListTypeUsed,
        allotmentPhase: h.phase,
        iteration: h.iteration,
        resultStatus: status,
        previousSeatReleased: h.previousSeatReleased,
        decisionTrace: {
          applicationId: c.applicationId,
          applicationNumber: c.applicationNumber,
          allottedCollege: matchedPref?.collegeName ?? null,
          allottedCourse: matchedPref?.courseName ?? null,
          allottedPriority: h.priority,
          seatType: h.categoryCode,
          rankUsed: h.rankUsed,
          rankListTypeUsed: h.rankListTypeUsed,
          allotmentPhase: h.phase,
          iteration: h.iteration,
          previousSeatReleased: h.previousSeatReleased,
          skippedHigherPreferences: skippedHigher,
          reasonCode:
            h.priority === 1
              ? 'FIRST_PREFERENCE_ALLOTTED'
              : 'HIGHER_PREFERENCE_UNAVAILABLE',
          reason:
            h.priority === 1
              ? `Allocated Priority 1 in ${h.categoryCode} pool using ${h.rankListTypeUsed} Rank #${h.rankUsed}.`
              : `Higher preference(s) had no available eligible seat at your rank. Allocated Priority ${h.priority} in ${h.categoryCode} pool using ${h.rankListTypeUsed} Rank #${h.rankUsed}.`,
        },
      };
    });

    // Build pool summaries & run final mandatory invariant checks
    const consumedByPool = new Map<string, number>();
    for (const h of holdings.values()) {
      consumedByPool.set(h.poolKey, (consumedByPool.get(h.poolKey) ?? 0) + 1);
    }

    const poolSummaries: IgcvrPoolSummary[] = [];
    const invariantErrors: string[] = [];

    if (!converged) {
      invariantErrors.push(
        `IGCVR did not converge within safety limit of ${maxIter} iterations.`,
      );
    }

    for (const [poolKey, p] of poolMap.entries()) {
      const consumed = consumedByPool.get(poolKey) ?? 0;
      const effectiveCap = consumed + p.available;
      if (p.available < 0) {
        invariantErrors.push(`Pool '${poolKey}' went negative (available=${p.available}).`);
      }
      if (!policy.enableVacancyConversion && consumed > p.input.capacity) {
        invariantErrors.push(
          `Pool '${poolKey}' exceeded published capacity (${consumed} > ${p.input.capacity}).`,
        );
      }
      poolSummaries.push({
        poolKey,
        courseOfferingId: p.input.courseOfferingId,
        courseId: p.input.courseId,
        poolCode: p.input.poolCode,
        categoryCode: p.input.categoryCode,
        seatType: p.input.seatType,
        capacity: effectiveCap,
        consumed,
        vacant: p.available,
      });
    }

    return {
      iterationsExecuted: iteration,
      converged,
      phases,
      movements,
      results,
      poolSummaries,
      invariantErrors,
    };
  }
}
