import { BadRequestException, Injectable } from '@nestjs/common';
import { DecimalMath } from '../../common/utils/decimal-math.util';
import {
  IndexComponentOperation,
  IndexComponentStatus,
  IndexComponentType,
} from './models/course-index.enums';
import { RoundingMode } from './models/eligibility-index.enums';

export interface IndexStudentSubjectInput {
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  maximumMarks: number; // Always authoritative from DB config
  obtainedMarks: number;
  isOptional?: boolean;
}

export interface IndexStudentClaimInput {
  claimCode: string;
  hasDocument: boolean;
}

export interface IndexCalculationProfileInput {
  boardId: number | null;
  qualificationName?: string | null;
  streamName?: string | null;
  attemptCount: number;
  isBettermentExam: boolean;
  subjectMarks: IndexStudentSubjectInput[];
  weightageClaims: IndexStudentClaimInput[];
}

export interface IndexEvaluationOptions {
  treatMissingSubjectAsZero?: boolean;
}

export interface EvaluableIndexComponent {
  componentType: IndexComponentType;
  subjectId: number | null;
  subjectCode?: string | null;
  subjectName?: string | null;
  operation: IndexComponentOperation;
  multiplier: number | null;
  percentage: number | null;
  fixedValue: number | null;
  sequence: number;
  configuration: Record<string, unknown> | null;
  status: IndexComponentStatus;
}

export interface IndexCalculationBreakdown {
  baseCalculation: {
    label: string;
    formula: string;
    value: number;
  };
  subjectContributions: Array<{
    subject: string;
    subjectCode: string;
    obtainedMark: number;
    maximumMark: number;
    operation: string;
    multiplier: number;
    contribution: number;
    formula: string;
  }>;
  weightage: {
    total: number;
    items: Array<{
      claimCode: string;
      name: string;
      appliedMarks: number;
      status: 'APPLIED' | 'EXCLUDED_BY_GROUP' | 'PENDING_VERIFICATION';
      reason: string;
    }>;
  };
  attemptDeduction: {
    attempts: number;
    isBettermentExam: boolean;
    deduction: number;
    explanation: string;
  };
  finalIndexMark: number;
}

export const INDEX_COMPONENT_REGISTRY = [
  {
    type: IndexComponentType.QUALIFYING_TOTAL,
    label: 'Qualifying Examination Total',
    description: 'Uses the sum of obtained marks across qualifying subjects as the base total.',
    requiresSubject: false,
  },
  {
    type: IndexComponentType.NORMALIZED_TOTAL,
    label: 'Normalized Qualifying Total',
    description: 'Normalizes qualifying total to a configured common target (e.g. 1200).',
    requiresSubject: false,
  },
  {
    type: IndexComponentType.SUBJECT_MARK_ADDITION,
    label: 'Subject Mark Addition',
    description: 'Adds the obtained mark of a selected subject.',
    requiresSubject: true,
  },
  {
    type: IndexComponentType.SUBJECT_PERCENTAGE_ADDITION,
    label: 'Subject Percentage Addition',
    description: 'Adds a configured multiplier times the subject percentage (obtained/max * 100).',
    requiresSubject: true,
  },
  {
    type: IndexComponentType.SUBJECT_MULTIPLIER,
    label: 'Subject Mark Multiplier',
    description: 'Adds the selected subject obtained mark multiplied by a configured factor.',
    requiresSubject: true,
  },
  {
    type: IndexComponentType.WEIGHTAGE_BONUS,
    label: 'Weightage / Bonus Marks',
    description: 'Adds approved weightage bonus marks with mutual exclusivity and evidence checks.',
    requiresSubject: false,
  },
  {
    type: IndexComponentType.ATTEMPT_DEDUCTION,
    label: 'Attempt Deduction',
    description: 'Deducts marks for additional attempts with configurable cap and betterment exclusion.',
    requiresSubject: false,
  },
  {
    type: IndexComponentType.CUSTOM_COMPONENT,
    label: 'Custom Approved Component',
    description: 'Executes a predefined, tested backend calculation template.',
    requiresSubject: false,
  },
] as const;

export const INDEX_CUSTOM_TEMPLATES = [
  {
    code: 'BEST_OF_SUBJECTS_ADDITION',
    label: 'Best Mark Among Listed Subjects',
    description: 'Selects the highest obtained mark (or percentage * multiplier) from a configured subject list.',
  },
  {
    code: 'AVERAGE_OF_SUBJECTS_ADDITION',
    label: 'Average of Listed Subjects',
    description: 'Adds the average obtained mark across the configured subject codes.',
  },
  {
    code: 'OPTIONAL_LANGUAGE_BONUS',
    label: 'Optional Language Bonus',
    description: 'Adds a fixed bonus (e.g. 20 marks) if a configured language subject was studied.',
  },
  {
    code: 'SUBJECT_STUDIED_FIXED_BONUS',
    label: 'Subject Studied Fixed Bonus',
    description: 'Adds a fixed bonus (e.g. 50 marks) if the student studied any of the configured subjects.',
  },
  {
    code: 'COMMERCE_SUBJECT_BONUS_CAPPED',
    label: 'Commerce Subject Bonus (Capped)',
    description: 'Adds fixed marks per studied commerce subject up to a configured maximum cap.',
  },
  {
    code: 'PSYCHOLOGY_OR_BIOLOGY_PRIORITY_WEIGHTAGE',
    label: 'Psychology / Biology Priority Weightage',
    description: 'Applies mutually exclusive percentage weightage by priority order (e.g. Psychology 15% else Biology 10%).',
  },
  {
    code: 'VHSE_SPECIALISATION_WEIGHTAGE',
    label: 'VHSE Specialisation Weightage',
    description: 'Adds configured bonus marks for students from Vocational / VHSE stream.',
  },
  {
    code: 'APTITUDE_TEST_50_50_NON_CAP',
    label: 'Aptitude Test 50:50 (Non-CAP)',
    description: 'Records qualifying base mark; aptitude test weightage is combined during non-CAP ranking.',
  },
] as const;

@Injectable()
export class IndexComponentEvaluatorService {
  isComponentTypeRegistered(type: string): boolean {
    return INDEX_COMPONENT_REGISTRY.some((c) => c.type === type);
  }

  isCustomTemplateRegistered(templateCode: string): boolean {
    return INDEX_CUSTOM_TEMPLATES.some((t) => t.code === templateCode);
  }

  private findSubject(
    profile: IndexCalculationProfileInput,
    subjectId: number | null,
    subjectCode?: string | null,
  ): IndexStudentSubjectInput | undefined {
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

  evaluate(
    components: EvaluableIndexComponent[],
    profile: IndexCalculationProfileInput,
    precisionScale = 4,
    roundingMode: RoundingMode = RoundingMode.HALF_UP,
    options: IndexEvaluationOptions = {},
  ): IndexCalculationBreakdown {
    const treatMissingSubjectAsZero = Boolean(options.treatMissingSubjectAsZero);
    const active = [...components]
      .filter((c) => c.status === IndexComponentStatus.ACTIVE)
      .sort((a, b) => a.sequence - b.sequence);

    if (active.length === 0) {
      throw new BadRequestException('Index rule has no active calculation components.');
    }
    if (!profile.subjectMarks || profile.subjectMarks.length === 0) {
      throw new BadRequestException('At least one qualifying subject mark is required for index calculation.');
    }

    let totalObtained = 0;
    let totalMax = 0;
    for (const sm of profile.subjectMarks) {
      if (sm.maximumMarks <= 0) {
        throw new BadRequestException(`Invalid maximum marks for subject ${sm.subjectName}.`);
      }
      totalObtained = DecimalMath.add(totalObtained, sm.obtainedMarks);
      totalMax = DecimalMath.add(totalMax, sm.maximumMarks);
    }

    let runningTotal = 0;
    let baseCalculation = {
      label: 'Base Total',
      formula: '0',
      value: 0,
    };
    const subjectContributions: IndexCalculationBreakdown['subjectContributions'] = [];
    let weightageTotal = 0;
    const weightageItems: IndexCalculationBreakdown['weightage']['items'] = [];
    let attemptDeductionTotal = 0;
    let attemptExplanation = 'No attempt deduction configured.';

    for (const comp of active) {
      const cfg = comp.configuration ?? {};

      switch (comp.componentType) {
        case IndexComponentType.QUALIFYING_TOTAL: {
          runningTotal = DecimalMath.add(runningTotal, totalObtained);
          baseCalculation = {
            label: 'Qualifying Examination Total',
            formula: `Sum of qualifying subjects (${totalObtained} / ${totalMax})`,
            value: DecimalMath.round(totalObtained, precisionScale, roundingMode),
          };
          break;
        }

        case IndexComponentType.NORMALIZED_TOTAL: {
          const target = Number(cfg.normalizationTarget ?? comp.fixedValue ?? 1200);
          if (target <= 0 || totalMax <= 0) {
            throw new BadRequestException('Invalid normalization target or maximum total marks.');
          }
          const normalized = DecimalMath.normalize(totalObtained, totalMax, target);
          runningTotal = DecimalMath.add(runningTotal, normalized);
          baseCalculation = {
            label: `Normalized Qualifying Total (to ${target})`,
            formula: `(${totalObtained} / ${totalMax}) * ${target}`,
            value: DecimalMath.round(normalized, precisionScale, roundingMode),
          };
          break;
        }

        case IndexComponentType.SUBJECT_MARK_ADDITION: {
          const subj = this.findSubject(profile, comp.subjectId, comp.subjectCode);
          if (!subj) {
            if (!treatMissingSubjectAsZero) {
              throw new BadRequestException(
                `Required subject (${comp.subjectName || comp.subjectCode || comp.subjectId}) is missing from student marks.`,
              );
            }
            subjectContributions.push({
              subject: comp.subjectName || comp.subjectCode || String(comp.subjectId ?? 'Subject'),
              subjectCode: comp.subjectCode || '',
              obtainedMark: 0,
              maximumMark: 0,
              operation: comp.operation,
              multiplier: comp.multiplier ?? 1,
              contribution: 0,
              formula: 'Not studied (0)',
            });
            break;
          }
          const mult = comp.multiplier ?? 1;
          const contribution = DecimalMath.mul(subj.obtainedMarks, mult);
          runningTotal =
            comp.operation === IndexComponentOperation.SUBTRACT
              ? DecimalMath.sub(runningTotal, contribution)
              : DecimalMath.add(runningTotal, contribution);

          subjectContributions.push({
            subject: subj.subjectName,
            subjectCode: subj.subjectCode,
            obtainedMark: subj.obtainedMarks,
            maximumMark: subj.maximumMarks,
            operation: comp.operation,
            multiplier: mult,
            contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
            formula: mult === 1 ? `${subj.obtainedMarks}` : `${subj.obtainedMarks} * ${mult}`,
          });
          break;
        }

        case IndexComponentType.SUBJECT_MULTIPLIER: {
          const subj = this.findSubject(profile, comp.subjectId, comp.subjectCode);
          if (!subj) {
            if (!treatMissingSubjectAsZero) {
              throw new BadRequestException(
                `Required subject (${comp.subjectName || comp.subjectCode || comp.subjectId}) is missing from student marks.`,
              );
            }
            subjectContributions.push({
              subject: comp.subjectName || comp.subjectCode || String(comp.subjectId ?? 'Subject'),
              subjectCode: comp.subjectCode || '',
              obtainedMark: 0,
              maximumMark: 0,
              operation: comp.operation,
              multiplier: comp.multiplier ?? 1,
              contribution: 0,
              formula: 'Not studied (0)',
            });
            break;
          }
          const mult = comp.multiplier ?? 1;
          const contribution = DecimalMath.mul(subj.obtainedMarks, mult);
          runningTotal =
            comp.operation === IndexComponentOperation.SUBTRACT
              ? DecimalMath.sub(runningTotal, contribution)
              : DecimalMath.add(runningTotal, contribution);

          subjectContributions.push({
            subject: subj.subjectName,
            subjectCode: subj.subjectCode,
            obtainedMark: subj.obtainedMarks,
            maximumMark: subj.maximumMarks,
            operation: comp.operation,
            multiplier: mult,
            contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
            formula: `${subj.obtainedMarks} * ${mult}`,
          });
          break;
        }

        case IndexComponentType.SUBJECT_PERCENTAGE_ADDITION: {
          const subj = this.findSubject(profile, comp.subjectId, comp.subjectCode);
          if (!subj) {
            if (!treatMissingSubjectAsZero) {
              throw new BadRequestException(
                `Required subject (${comp.subjectName || comp.subjectCode || comp.subjectId}) is missing from student marks.`,
              );
            }
            subjectContributions.push({
              subject: comp.subjectName || comp.subjectCode || String(comp.subjectId ?? 'Subject'),
              subjectCode: comp.subjectCode || '',
              obtainedMark: 0,
              maximumMark: 0,
              operation: comp.operation,
              multiplier: comp.multiplier ?? 1,
              contribution: 0,
              formula: 'Not studied (0)',
            });
            break;
          }
          // Server-calculated percentage from authoritative maximumMarks: (obtained / max) * 100
          const pct = DecimalMath.mul(DecimalMath.div(subj.obtainedMarks, subj.maximumMarks), 100);
          const factor =
            comp.multiplier !== null
              ? comp.multiplier
              : comp.percentage !== null
                ? DecimalMath.div(comp.percentage, 100)
                : 1;
          const contribution = DecimalMath.mul(pct, factor);
          runningTotal =
            comp.operation === IndexComponentOperation.SUBTRACT
              ? DecimalMath.sub(runningTotal, contribution)
              : DecimalMath.add(runningTotal, contribution);

          subjectContributions.push({
            subject: subj.subjectName,
            subjectCode: subj.subjectCode,
            obtainedMark: subj.obtainedMarks,
            maximumMark: subj.maximumMarks,
            operation: comp.operation,
            multiplier: factor,
            contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
            formula: `(${subj.obtainedMarks} / ${subj.maximumMarks}) * 100 * ${factor}`,
          });
          break;
        }

        case IndexComponentType.WEIGHTAGE_BONUS: {
          const rules = Array.isArray(cfg.weightageItems)
            ? (cfg.weightageItems as Array<{
                claimCode: string;
                name: string;
                bonusMarks: number;
                combinationGroup?: string | null;
                maxInGroup?: number;
                evidenceRequired?: boolean;
              }>)
            : [];
          const groupUsage = new Map<string, number>();

          for (const w of rules) {
            const claim = profile.weightageClaims.find(
              (c) => c.claimCode.toUpperCase() === w.claimCode.toUpperCase(),
            );
            if (!claim) continue;

            if (w.evidenceRequired !== false && !claim.hasDocument) {
              weightageItems.push({
                claimCode: w.claimCode,
                name: w.name,
                appliedMarks: 0,
                status: 'PENDING_VERIFICATION',
                reason: 'Supporting document/verification required before bonus is applied.',
              });
              continue;
            }

            if (w.combinationGroup) {
              const used = groupUsage.get(w.combinationGroup) ?? 0;
              const maxAllowed = w.maxInGroup ?? 1;
              if (used >= maxAllowed) {
                weightageItems.push({
                  claimCode: w.claimCode,
                  name: w.name,
                  appliedMarks: 0,
                  status: 'EXCLUDED_BY_GROUP',
                  reason: `Excluded by mutually exclusive group '${w.combinationGroup}' (max ${maxAllowed}).`,
                });
                continue;
              }
              groupUsage.set(w.combinationGroup, used + 1);
            }

            weightageTotal = DecimalMath.add(weightageTotal, w.bonusMarks);
            runningTotal = DecimalMath.add(runningTotal, w.bonusMarks);
            weightageItems.push({
              claimCode: w.claimCode,
              name: w.name,
              appliedMarks: w.bonusMarks,
              status: 'APPLIED',
              reason: 'Eligible weightage bonus applied.',
            });
          }
          break;
        }

        case IndexComponentType.ATTEMPT_DEDUCTION: {
          const deductionPerAttempt = Number(cfg.deductionPerAttempt ?? 10);
          const maximumDeduction = Number(cfg.maximumDeduction ?? 25);
          const firstAttemptFree = cfg.firstAttemptFree !== false;
          const excludeBetterment = cfg.excludeBetterment !== false;

          if (profile.isBettermentExam && excludeBetterment) {
            attemptDeductionTotal = 0;
            attemptExplanation = 'Betterment/improvement exam is excluded from attempt deduction.';
          } else {
            const attempts = Math.max(1, profile.attemptCount);
            const chargeable = firstAttemptFree ? Math.max(0, attempts - 1) : attempts;
            const rawDed = DecimalMath.mul(chargeable, deductionPerAttempt);
            attemptDeductionTotal = rawDed > maximumDeduction ? maximumDeduction : rawDed;
            runningTotal = DecimalMath.sub(runningTotal, attemptDeductionTotal);
            attemptExplanation =
              chargeable === 0
                ? 'Passed in first attempt; no deduction.'
                : `${chargeable} additional attempt(s) * ${deductionPerAttempt}, capped at ${maximumDeduction}.`;
          }
          break;
        }

        case IndexComponentType.CUSTOM_COMPONENT: {
          const templateCode = String(cfg.templateCode || '');
          const codes = Array.isArray(cfg.subjectCodes)
            ? (cfg.subjectCodes as string[]).map((c) => c.trim().toUpperCase())
            : [];
          const matching = profile.subjectMarks.filter((s) =>
            codes.includes(s.subjectCode.trim().toUpperCase()),
          );

          if (templateCode === 'BEST_OF_SUBJECTS_ADDITION') {
            if (matching.length === 0) {
              if (!treatMissingSubjectAsZero) {
                throw new BadRequestException(
                  `None of the configured subjects [${codes.join(', ')}] found in student marks.`,
                );
              }
              subjectContributions.push({
                subject: `Best of (${codes.join('/')})`,
                subjectCode: codes.join('/'),
                obtainedMark: 0,
                maximumMark: 0,
                operation: IndexComponentOperation.ADD,
                multiplier: comp.multiplier ?? 1,
                contribution: 0,
                formula: `None of [${codes.join(', ')}] studied (0)`,
              });
              break;
            }
            const best = matching.reduce((a, b) =>
              b.obtainedMarks > a.obtainedMarks ? b : a,
            );
            const mult = comp.multiplier ?? 1;
            const contribution = DecimalMath.mul(best.obtainedMarks, mult);
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: `${best.subjectName} (Best of ${codes.join('/')})`,
              subjectCode: best.subjectCode,
              obtainedMark: best.obtainedMarks,
              maximumMark: best.maximumMarks,
              operation: IndexComponentOperation.ADD,
              multiplier: mult,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula: `max(${codes.join(', ')}) = ${best.obtainedMarks} * ${mult}`,
            });
          } else if (templateCode === 'AVERAGE_OF_SUBJECTS_ADDITION') {
            if (matching.length === 0) {
              if (!treatMissingSubjectAsZero) {
                throw new BadRequestException(
                  `None of the configured subjects [${codes.join(', ')}] found in student marks.`,
                );
              }
              subjectContributions.push({
                subject: `Average (${codes.join(', ')})`,
                subjectCode: codes.join('+'),
                obtainedMark: 0,
                maximumMark: 0,
                operation: IndexComponentOperation.ADD,
                multiplier: 1,
                contribution: 0,
                formula: `None of [${codes.join(', ')}] studied (0)`,
              });
              break;
            }
            let sum = 0;
            for (const m of matching) sum = DecimalMath.add(sum, m.obtainedMarks);
            const avg = DecimalMath.div(sum, matching.length);
            runningTotal = DecimalMath.add(runningTotal, avg);
            subjectContributions.push({
              subject: `Average (${matching.map((m) => m.subjectCode).join(', ')})`,
              subjectCode: matching.map((m) => m.subjectCode).join('+'),
              obtainedMark: DecimalMath.round(avg, precisionScale, roundingMode),
              maximumMark: matching[0].maximumMarks,
              operation: IndexComponentOperation.ADD,
              multiplier: 1,
              contribution: DecimalMath.round(avg, precisionScale, roundingMode),
              formula: `(${matching.map((m) => m.obtainedMarks).join(' + ')}) / ${matching.length}`,
            });
          } else if (templateCode === 'OPTIONAL_LANGUAGE_BONUS') {
            const bonusMarks = Number(cfg.bonusMarks ?? 20);
            const matchedLang =
              matching.find((m) => m.isOptional) ?? matching[0];
            const contribution = matchedLang ? bonusMarks : 0;
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: `Optional Language Bonus (${codes.join('/')})`,
              subjectCode: matchedLang?.subjectCode ?? codes.join('/'),
              obtainedMark: matchedLang?.obtainedMarks ?? 0,
              maximumMark: matchedLang?.maximumMarks ?? 0,
              operation: IndexComponentOperation.ADD,
              multiplier: 1,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula: matchedLang
                ? `Studied ${matchedLang.subjectName}: +${bonusMarks}`
                : `Not studied (0)`,
            });
          } else if (templateCode === 'SUBJECT_STUDIED_FIXED_BONUS') {
            const bonusMarks = Number(cfg.bonusMarks ?? 50);
            const matchedSubj = matching[0];
            const contribution = matchedSubj ? bonusMarks : 0;
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: `Subject Bonus (${codes.join('/')})`,
              subjectCode: matchedSubj?.subjectCode ?? codes.join('/'),
              obtainedMark: matchedSubj?.obtainedMarks ?? 0,
              maximumMark: matchedSubj?.maximumMarks ?? 0,
              operation: IndexComponentOperation.ADD,
              multiplier: 1,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula: matchedSubj
                ? `Studied ${matchedSubj.subjectName}: +${bonusMarks}`
                : `Not studied (0)`,
            });
          } else if (templateCode === 'COMMERCE_SUBJECT_BONUS_CAPPED') {
            const perSubject = Number(cfg.perSubjectMarks ?? cfg.bonusMarks ?? 25);
            const maxBonus = Number(cfg.maximumBonus ?? 75);
            const rawBonus = DecimalMath.mul(matching.length, perSubject);
            const contribution = rawBonus > maxBonus ? maxBonus : rawBonus;
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: 'Commerce Subject Bonus',
              subjectCode: matching.map((m) => m.subjectCode).join('+') || 'COMM',
              obtainedMark: matching.length,
              maximumMark: codes.length,
              operation: IndexComponentOperation.ADD,
              multiplier: perSubject,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula:
                matching.length > 0
                  ? `${matching.length} subject(s) * ${perSubject} (capped at ${maxBonus}) = +${contribution}`
                  : 'No commerce subjects studied (0)',
            });
          } else if (templateCode === 'PSYCHOLOGY_OR_BIOLOGY_PRIORITY_WEIGHTAGE') {
            const priorityOrder = Array.isArray(cfg.priorityOrder)
              ? (cfg.priorityOrder as Array<{ subjectCode: string; percentageOfMarks: number }>)
              : [
                  { subjectCode: 'PSY', percentageOfMarks: 15 },
                  { subjectCode: 'BIO', percentageOfMarks: 10 },
                ];
            let appliedSubj: IndexStudentSubjectInput | undefined;
            let appliedPct = 0;
            for (const rule of priorityOrder) {
              const found = profile.subjectMarks.find(
                (s) => s.subjectCode.trim().toUpperCase() === rule.subjectCode.trim().toUpperCase(),
              );
              if (found) {
                appliedSubj = found;
                appliedPct = Number(rule.percentageOfMarks ?? 0);
                break;
              }
            }
            const contribution = appliedSubj
              ? DecimalMath.div(DecimalMath.mul(appliedSubj.obtainedMarks, appliedPct), 100)
              : 0;
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: appliedSubj
                ? `${appliedSubj.subjectName} Priority Weightage (${appliedPct}%)`
                : 'Psychology / Biology Priority Weightage',
              subjectCode: appliedSubj?.subjectCode ?? 'PSY/BIO',
              obtainedMark: appliedSubj?.obtainedMarks ?? 0,
              maximumMark: appliedSubj?.maximumMarks ?? 0,
              operation: IndexComponentOperation.ADD,
              multiplier: appliedPct / 100,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula: appliedSubj
                ? `${appliedSubj.obtainedMarks} * ${appliedPct}% = +${DecimalMath.round(contribution, precisionScale, roundingMode)}`
                : 'Neither Psychology nor Biology studied (0)',
            });
          } else if (templateCode === 'VHSE_SPECIALISATION_WEIGHTAGE') {
            const bonusMarks = Number(cfg.bonusMarks ?? 50);
            const streamText = `${profile.streamName || ''} ${profile.qualificationName || ''}`.toUpperCase();
            const isVocational =
              streamText.includes('VHSE') || streamText.includes('VOCATIONAL');
            const contribution = isVocational ? bonusMarks : 0;
            runningTotal = DecimalMath.add(runningTotal, contribution);
            subjectContributions.push({
              subject: 'VHSE Specialisation Weightage',
              subjectCode: 'VHSE',
              obtainedMark: contribution,
              maximumMark: bonusMarks,
              operation: IndexComponentOperation.ADD,
              multiplier: 1,
              contribution: DecimalMath.round(contribution, precisionScale, roundingMode),
              formula: isVocational ? `VHSE/Vocational stream: +${bonusMarks}` : 'Non-VHSE stream (0)',
            });
          } else if (templateCode === 'APTITUDE_TEST_50_50_NON_CAP') {
            subjectContributions.push({
              subject: 'Aptitude Test (50:50 Non-CAP)',
              subjectCode: 'APTITUDE',
              obtainedMark: 0,
              maximumMark: 0,
              operation: IndexComponentOperation.ADD,
              multiplier: 0.5,
              contribution: 0,
              formula: '50% qualifying mark base; combined with aptitude test outside CAP',
            });
          } else {
            throw new BadRequestException(`Unsupported custom index template '${templateCode}'.`);
          }
          break;
        }
      }
    }

    return {
      baseCalculation,
      subjectContributions,
      weightage: {
        total: DecimalMath.round(weightageTotal, precisionScale, roundingMode),
        items: weightageItems,
      },
      attemptDeduction: {
        attempts: profile.attemptCount,
        isBettermentExam: profile.isBettermentExam,
        deduction: DecimalMath.round(attemptDeductionTotal, precisionScale, roundingMode),
        explanation: attemptExplanation,
      },
      finalIndexMark: DecimalMath.round(runningTotal, precisionScale, roundingMode),
    };
  }
}
