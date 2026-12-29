import { Injectable } from '@nestjs/common';
import { DecimalMath } from '../../common/utils/decimal-math.util';
import {
  AdditionalSeatBasis,
  AllocationMethod,
  AllocationPercentageBase,
  SeatMatrixStatus,
  SeatRoundingMethod,
  SeatType,
} from './models/reservation-seat-matrix.enums';

export interface CalcPoolAllocationInput {
  categoryId: number;
  categoryCode: string;
  categoryName: string;
  subcategoryId: number | null;
  subcategoryCode: string | null;
  subcategoryName: string | null;
  allocationMethod: AllocationMethod;
  allocationValue: number | null;
  percentageBase: AllocationPercentageBase;
  priorityOrder: number;
}

export interface CalcPoolInput {
  poolCode: string;
  poolName: string;
  basePercentage: number | null;
  fixedSeatCount: number | null;
  sequence: number;
  allocations: CalcPoolAllocationInput[];
}

export interface CalcAdditionalRuleInput {
  code: string;
  name: string;
  categoryId: number;
  categoryCode: string;
  categoryName: string;
  seatBasis: AdditionalSeatBasis;
  seatValue: number;
  unitScope: string;
  priorityOrder: number;
  sourceReference: string | null;
}

export interface CalcPolicyInput {
  policyVersionId: number;
  policyCode: string;
  versionNumber: number;
  roundingMethod: SeatRoundingMethod;
  roundingConfig: Record<string, unknown> | null;
  pools: CalcPoolInput[];
  additionalSeatRules: CalcAdditionalRuleInput[];
}

export interface CalculatedSeatRow {
  poolCode: string;
  poolName: string;
  reservationCategoryId: number;
  categoryCode: string;
  categoryName: string;
  reservationSubcategoryId: number | null;
  subcategoryCode: string | null;
  subcategoryName: string | null;
  seatType: SeatType;
  calculationBase: number;
  percentageApplied: number | null;
  unroundedValue: number;
  allocatedSeatCount: number;
  suggestedSeatCount: number;
  roundingAdjustment: number;
  allocationSequence: number;
  policyRuleReference: string;
  explanation: string;
}

export interface SeatMatrixCalculationOutput {
  status: SeatMatrixStatus;
  sanctionedIntake: number;
  regularSeatTotal: number;
  additionalSeatTotal: number;
  grandTotal: number;
  details: CalculatedSeatRow[];
  validationIssues: string[];
  hasUnresolvedFractions: boolean;
}

export interface ConversionChainRuleInput {
  sourceCategoryCode: string;
  targetCategoryCode: string;
  conversionSequence: number;
  requiresSpecialAllotment: boolean;
  requiresPublicNotification: boolean;
  condition: string | null;
}

export interface VacancyConversionEvent {
  fromCategory: string;
  toCategory: string;
  seatsConverted: number;
  sequence: number;
  requiresSpecialAllotment: boolean;
  requiresPublicNotification: boolean;
  condition: string | null;
}

@Injectable()
export class SeatMatrixCalculationService {
  /**
   * Pure, deterministic, decimal-safe seat matrix calculation engine.
   * - Never invents rounding when `roundingMethod` is UNCONFIGURED or MANUAL_APPROVAL_REQUIRED
   *   and fractional seats occur (marks status NEEDS_POLICY_CONFIGURATION).
   * - Calculates nested pools strictly inside parent pool (never adds subgroups on top of parent).
   * - Calculates additional seats strictly over and above sanctioned intake.
   */
  calculate(
    sanctionedIntake: number,
    policy: CalcPolicyInput,
  ): SeatMatrixCalculationOutput {
    const validationIssues: string[] = [];
    const details: CalculatedSeatRow[] = [];

    if (!Number.isInteger(sanctionedIntake) || sanctionedIntake <= 0) {
      return {
        status: SeatMatrixStatus.FAILED,
        sanctionedIntake,
        regularSeatTotal: 0,
        additionalSeatTotal: 0,
        grandTotal: 0,
        details: [],
        validationIssues: ['Sanctioned intake must be a positive integer.'],
        hasUnresolvedFractions: false,
      };
    }

    if (!policy.pools || policy.pools.length === 0) {
      return {
        status: SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION,
        sanctionedIntake,
        regularSeatTotal: 0,
        additionalSeatTotal: 0,
        grandTotal: 0,
        details: [],
        validationIssues: ['No regular seat pools are configured in this policy version.'],
        hasUnresolvedFractions: false,
      };
    }

    const sortedPools = [...policy.pools].sort((a, b) => a.sequence - b.sequence);
    let seq = 1;
    let hasUnresolvedFractions = false;

    // Step 1: Compute raw parent pool targets (decimal-safe)
    const rawPoolTargets: Array<{
      pool: CalcPoolInput;
      rawTarget: number;
      allocatedTarget: number;
    }> = [];

    let allocatedRegularSoFar = 0;

    for (const pool of sortedPools) {
      let rawTarget = 0;
      if (pool.fixedSeatCount !== null && pool.fixedSeatCount !== undefined) {
        rawTarget = pool.fixedSeatCount;
      } else if (pool.basePercentage !== null && pool.basePercentage !== undefined) {
        rawTarget = DecimalMath.div(
          DecimalMath.mul(sanctionedIntake, pool.basePercentage),
          100,
        );
      }
      rawPoolTargets.push({ pool, rawTarget, allocatedTarget: 0 });
    }

    // Round parent pool totals to reconcile to sanctionedIntake
    const parentRoundResult = this.applyRoundingToGroup(
      rawPoolTargets.map((p) => p.rawTarget),
      sanctionedIntake,
      policy.roundingMethod,
    );

    if (parentRoundResult.needsPolicyConfig) {
      hasUnresolvedFractions = true;
      validationIssues.push(
        `Fractional seat count detected at regular pool level (e.g. raw values: ${rawPoolTargets
          .map((p) => `${p.pool.poolCode}=${p.rawTarget.toFixed(4)}`)
          .join(', ')}). Rounding rule is '${policy.roundingMethod}'; university policy confirmation is required before publication.`,
      );
    }

    for (let i = 0; i < rawPoolTargets.length; i++) {
      rawPoolTargets[i].allocatedTarget = parentRoundResult.allocated[i];
    }

    // Step 2: Calculate allocations inside each pool (handling flat and nested subgroups)
    for (const { pool, rawTarget, allocatedTarget } of rawPoolTargets) {
      const sortedAllocs = [...pool.allocations].sort(
        (a, b) => a.priorityOrder - b.priorityOrder,
      );

      if (sortedAllocs.length === 0) {
        validationIssues.push(
          `Pool '${pool.poolCode}' has no category allocations configured.`,
        );
        continue;
      }

      const rawChildValues: number[] = [];
      const childMeta: Array<{
        alloc: CalcPoolAllocationInput;
        calcBase: number;
        pctApplied: number | null;
      }> = [];

      let fixedAndPctRawSum = 0;
      let remainderIndex = -1;

      for (let j = 0; j < sortedAllocs.length; j++) {
        const alloc = sortedAllocs[j];
        if (alloc.allocationMethod === AllocationMethod.REMAINDER) {
          remainderIndex = j;
          rawChildValues.push(0);
          childMeta.push({
            alloc,
            calcBase: allocatedTarget,
            pctApplied: null,
          });
          continue;
        }

        if (alloc.allocationMethod === AllocationMethod.FIXED_COUNT) {
          const val = alloc.allocationValue ?? 0;
          fixedAndPctRawSum = DecimalMath.add(fixedAndPctRawSum, val);
          rawChildValues.push(val);
          childMeta.push({
            alloc,
            calcBase: allocatedTarget,
            pctApplied: null,
          });
          continue;
        }

        // PERCENTAGE
        const pct = alloc.allocationValue ?? 0;
        const base =
          alloc.percentageBase === AllocationPercentageBase.PARENT_POOL
            ? rawTarget
            : sanctionedIntake;
        const raw = DecimalMath.div(DecimalMath.mul(base, pct), 100);
        fixedAndPctRawSum = DecimalMath.add(fixedAndPctRawSum, raw);
        rawChildValues.push(raw);
        childMeta.push({
          alloc,
          calcBase: base,
          pctApplied: pct,
        });
      }

      if (remainderIndex >= 0) {
        const rem = Math.max(0, DecimalMath.sub(rawTarget, fixedAndPctRawSum));
        rawChildValues[remainderIndex] = rem;
      }

      const childRound = this.applyRoundingToGroup(
        rawChildValues,
        allocatedTarget,
        policy.roundingMethod,
      );
      const suggestedTarget =
        policy.roundingMethod === SeatRoundingMethod.UNCONFIGURED ||
        policy.roundingMethod === SeatRoundingMethod.MANUAL_APPROVAL_REQUIRED
          ? this.applyRoundingToGroup(
              rawPoolTargets.map((p) => p.rawTarget),
              sanctionedIntake,
              SeatRoundingMethod.LARGEST_REMAINDER,
            ).allocated[rawPoolTargets.findIndex((p) => p.pool === pool)]
          : allocatedTarget;
      const suggestedChildRound = this.applyRoundingToGroup(
        rawChildValues,
        suggestedTarget,
        SeatRoundingMethod.LARGEST_REMAINDER,
      );

      if (childRound.needsPolicyConfig) {
        hasUnresolvedFractions = true;
        validationIssues.push(
          `Fractional seat count in pool '${pool.poolCode}' (${childMeta
            .map(
              (m, idx) =>
                `${m.alloc.subcategoryCode ?? m.alloc.categoryCode}=${rawChildValues[idx].toFixed(4)}`,
            )
            .join(', ')}). Rounding rule is '${policy.roundingMethod}'; publication is blocked.`,
        );
      }

      for (let j = 0; j < childMeta.length; j++) {
        const { alloc, calcBase, pctApplied } = childMeta[j];
        const raw = rawChildValues[j];
        const finalCount = childRound.allocated[j];
        const suggestedCount = suggestedChildRound.allocated[j];
        const adj = DecimalMath.sub(finalCount, raw);
        allocatedRegularSoFar += finalCount;

        details.push({
          poolCode: pool.poolCode,
          poolName: pool.poolName,
          reservationCategoryId: alloc.categoryId,
          categoryCode: alloc.categoryCode,
          categoryName: alloc.categoryName,
          reservationSubcategoryId: alloc.subcategoryId,
          subcategoryCode: alloc.subcategoryCode,
          subcategoryName: alloc.subcategoryName,
          seatType: SeatType.REGULAR,
          calculationBase: calcBase,
          percentageApplied: pctApplied,
          unroundedValue: raw,
          allocatedSeatCount: finalCount,
          suggestedSeatCount: suggestedCount,
          roundingAdjustment: adj,
          allocationSequence: seq++,
          policyRuleReference: `${policy.policyCode} v${policy.versionNumber} / ${pool.poolCode}`,
          explanation:
            pctApplied !== null
              ? `Base ${calcBase} × ${pctApplied}% = ${raw.toFixed(4)} → ${finalCount} (${policy.roundingMethod})`
              : `${alloc.allocationMethod} = ${raw.toFixed(4)} → ${finalCount}`,
        });
      }
    }

    // Reconcile regular total against sanctioned intake
    if (!hasUnresolvedFractions && allocatedRegularSoFar !== sanctionedIntake) {
      validationIssues.push(
        `Regular seat total (${allocatedRegularSoFar}) does not reconcile to sanctioned intake (${sanctionedIntake}).`,
      );
    }

    // Step 3: Additional Seats (strictly OVER AND ABOVE sanctioned intake)
    let additionalSeatTotal = 0;
    const sortedAdditional = [...(policy.additionalSeatRules ?? [])].sort(
      (a, b) => a.priorityOrder - b.priorityOrder,
    );

    for (const rule of sortedAdditional) {
      let raw = 0;
      let calcBase = sanctionedIntake;
      let pctApplied: number | null = null;

      if (rule.seatBasis === AdditionalSeatBasis.PERCENTAGE) {
        pctApplied = rule.seatValue;
        raw = DecimalMath.div(DecimalMath.mul(sanctionedIntake, rule.seatValue), 100);
      } else {
        calcBase = rule.seatValue;
        raw = rule.seatValue;
      }

      const addlRound = this.applyRoundingSingle(raw, policy.roundingMethod);
      if (addlRound.needsPolicyConfig) {
        hasUnresolvedFractions = true;
        validationIssues.push(
          `Additional seat rule '${rule.code}' produced fractional value ${raw.toFixed(4)} (base ${calcBase}, value ${rule.seatValue}). Rounding rule is '${policy.roundingMethod}'.`,
        );
      }

      const finalCount = addlRound.allocated;
      const suggestedAddl = DecimalMath.round(raw, 0, 'HALF_UP');
      additionalSeatTotal += finalCount;

      details.push({
        poolCode: `ADDL_${rule.code}`,
        poolName: rule.name,
        reservationCategoryId: rule.categoryId,
        categoryCode: rule.categoryCode,
        categoryName: rule.categoryName,
        reservationSubcategoryId: null,
        subcategoryCode: null,
        subcategoryName: null,
        seatType: SeatType.ADDITIONAL,
        calculationBase: calcBase,
        percentageApplied: pctApplied,
        unroundedValue: raw,
        allocatedSeatCount: finalCount,
        suggestedSeatCount: suggestedAddl,
        roundingAdjustment: DecimalMath.sub(finalCount, raw),
        allocationSequence: seq++,
        policyRuleReference: rule.sourceReference || `${policy.policyCode} / ${rule.code}`,
        explanation:
          pctApplied !== null
            ? `Additional (${rule.unitScope}): Base ${calcBase} × ${pctApplied}% = ${raw.toFixed(4)} → ${finalCount}`
            : `Additional (${rule.unitScope}): ${rule.seatBasis} ${rule.seatValue} → ${finalCount}`,
      });
    }

    const status = hasUnresolvedFractions
      ? SeatMatrixStatus.NEEDS_POLICY_CONFIGURATION
      : validationIssues.length > 0
        ? SeatMatrixStatus.NEEDS_REVIEW
        : SeatMatrixStatus.GENERATED;

    return {
      status,
      sanctionedIntake,
      regularSeatTotal: allocatedRegularSoFar,
      additionalSeatTotal,
      grandTotal: allocatedRegularSoFar + additionalSeatTotal,
      details,
      validationIssues,
      hasUnresolvedFractions,
    };
  }

  /**
   * Applies the explicitly configured rounding/remainder method to a group of raw decimal seat counts.
   * Never silently invents a rounding method when `UNCONFIGURED` or `MANUAL_APPROVAL_REQUIRED`.
   */
  private applyRoundingToGroup(
    rawValues: number[],
    targetSum: number,
    method: SeatRoundingMethod,
  ): { allocated: number[]; needsPolicyConfig: boolean } {
    const hasFractional = rawValues.some((v) => Math.abs(v - Math.round(v)) > 1e-6);

    if (!hasFractional) {
      return {
        allocated: rawValues.map((v) => Math.round(v)),
        needsPolicyConfig: false,
      };
    }

    if (
      method === SeatRoundingMethod.UNCONFIGURED ||
      method === SeatRoundingMethod.MANUAL_APPROVAL_REQUIRED
    ) {
      // Do NOT silently convert fractions; preserve floor as provisional preview while blocking publication
      return {
        allocated: rawValues.map((v) => Math.floor(v)),
        needsPolicyConfig: true,
      };
    }

    if (method === SeatRoundingMethod.FLOOR) {
      return { allocated: rawValues.map((v) => Math.floor(v)), needsPolicyConfig: false };
    }

    if (method === SeatRoundingMethod.CEILING) {
      return { allocated: rawValues.map((v) => Math.ceil(v)), needsPolicyConfig: false };
    }

    if (method === SeatRoundingMethod.HALF_UP) {
      return {
        allocated: rawValues.map((v) => DecimalMath.round(v, 0, 'HALF_UP')),
        needsPolicyConfig: false,
      };
    }

    if (method === SeatRoundingMethod.LARGEST_REMAINDER) {
      const floors = rawValues.map((v) => Math.floor(v));
      let remainder = targetSum - floors.reduce((a, b) => a + b, 0);
      const indexed = rawValues
        .map((v, idx) => ({ idx, frac: DecimalMath.sub(v, Math.floor(v)) }))
        .sort((a, b) => b.frac - a.frac || a.idx - b.idx);

      for (const item of indexed) {
        if (remainder <= 0) break;
        floors[item.idx] += 1;
        remainder -= 1;
      }
      return { allocated: floors, needsPolicyConfig: false };
    }

    // FIXED_PRIORITY_REMAINDER: distribute remaining seats strictly in declared priority order
    const floors = rawValues.map((v) => Math.floor(v));
    let remainder = targetSum - floors.reduce((a, b) => a + b, 0);
    for (let i = 0; i < floors.length && remainder > 0; i++) {
      floors[i] += 1;
      remainder -= 1;
    }
    return { allocated: floors, needsPolicyConfig: false };
  }

  private applyRoundingSingle(
    raw: number,
    method: SeatRoundingMethod,
  ): { allocated: number; needsPolicyConfig: boolean } {
    const isExact = Math.abs(raw - Math.round(raw)) <= 1e-6;
    if (isExact) {
      return { allocated: Math.round(raw), needsPolicyConfig: false };
    }
    if (
      method === SeatRoundingMethod.UNCONFIGURED ||
      method === SeatRoundingMethod.MANUAL_APPROVAL_REQUIRED
    ) {
      return { allocated: Math.floor(raw), needsPolicyConfig: true };
    }
    if (method === SeatRoundingMethod.FLOOR) {
      return { allocated: Math.floor(raw), needsPolicyConfig: false };
    }
    if (method === SeatRoundingMethod.CEILING) {
      return { allocated: Math.ceil(raw), needsPolicyConfig: false };
    }
    return {
      allocated: DecimalMath.round(raw, 0, 'HALF_UP'),
      needsPolicyConfig: false,
    };
  }

  /**
   * Detects circular chains in conversion rules (excluding explicit mutual SC<->ST 2-node swaps
   * when allowed, or flagging any cycle of length >= 3 / self-loop).
   */
  validateConversionGraph(rules: ConversionChainRuleInput[]): string[] {
    const errors: string[] = [];
    const adjacency = new Map<string, string[]>();

    for (const r of rules) {
      if (r.sourceCategoryCode === r.targetCategoryCode) {
        errors.push(`Self-conversion loop detected on category '${r.sourceCategoryCode}'.`);
        continue;
      }
      const list = adjacency.get(r.sourceCategoryCode) ?? [];
      list.push(r.targetCategoryCode);
      adjacency.set(r.sourceCategoryCode, list);
    }

    // Detect cycles of length >= 3 via DFS
    const visited = new Set<string>();
    const stack: string[] = [];

    const dfs = (node: string) => {
      visited.add(node);
      stack.push(node);
      for (const next of adjacency.get(node) ?? []) {
        const idx = stack.indexOf(next);
        if (idx !== -1) {
          const cycle = stack.slice(idx);
          if (cycle.length >= 3) {
            errors.push(`Circular conversion path detected: ${[...cycle, next].join(' -> ')}.`);
          }
        } else if (!visited.has(next)) {
          dfs(next);
        }
      }
      stack.pop();
    };

    for (const node of adjacency.keys()) {
      if (!visited.has(node)) dfs(node);
    }

    return errors;
  }

  /**
   * Simulates vacancy conversion on an immutable vacancy snapshot (never mutates original matrix).
   */
  applyVacancyConversionSnapshot(
    initialVacancies: Record<string, number>,
    rules: ConversionChainRuleInput[],
  ): {
    resultingVacancies: Record<string, number>;
    events: VacancyConversionEvent[];
  } {
    const current: Record<string, number> = { ...initialVacancies };
    const events: VacancyConversionEvent[] = [];
    const sorted = [...rules].sort((a, b) => a.conversionSequence - b.conversionSequence);

    for (const rule of sorted) {
      const available = current[rule.sourceCategoryCode] ?? 0;
      if (available <= 0) continue;

      current[rule.sourceCategoryCode] = 0;
      current[rule.targetCategoryCode] = (current[rule.targetCategoryCode] ?? 0) + available;
      events.push({
        fromCategory: rule.sourceCategoryCode,
        toCategory: rule.targetCategoryCode,
        seatsConverted: available,
        sequence: rule.conversionSequence,
        requiresSpecialAllotment: rule.requiresSpecialAllotment,
        requiresPublicNotification: rule.requiresPublicNotification,
        condition: rule.condition,
      });
    }

    return { resultingVacancies: current, events };
  }
}
