// Zustand einer Plan-Zeile an EINER Stelle: Uebung, Saetze, Vorwert, Badge, Steigerungs-Hinweis, Haken.
// Badge, Hinweis und Wochenbilanz koennen so nicht auseinanderlaufen.
import type { Limits, LoadMode, PlanDay, PlanRow, ProgressionRules, RepRange } from '../plan/types';
import { filledReps, progressStatus, type ProgressStatus } from './compare';
import { getEntry, hasReps, hasValues, type EntryIndex } from './entries';
import { findPrevious, type PreviousResult } from './history';
import { inheritExercise, inheritExtraSets } from './inherit';
import { autoExtraSets } from './rules';
import { cmpWeight, parseWeight } from './weight';

export interface RowContext {
  index: EntryIndex;
  limits: Limits;
  rules: ProgressionRules;
  loadOf: (exerciseId: string) => LoadMode;
  isTimed: (exerciseId: string) => boolean;
  /** Vorbelegung, solange im Zyklus nichts gespeichert ist: Uebung aus dem Zyklus davor. */
  carried: (slotId: string) => string | undefined;
  /** Vorschlag des Plans (passend zum Studio). */
  proposal: (row: PlanRow) => string;
  /** Kurzfassung dieser Woche: heute ausgelassene Zeilen. */
  skipped: ReadonlySet<string>;
}

export interface RowState {
  slotId: string;
  exerciseId: string;
  /** Vererbte Uebung (fruehere Woche oder Vorzyklus); Grundlage fuer die Wechsel-Rueckfrage. */
  inheritedExerciseId: string | undefined;
  once: boolean;
  repRange: RepRange;
  baseSets: number;
  extraSets: number;
  autoExtra: number;
  totalSets: number;
  /** Kurzfassung: heute ausgelassen (kann trotzdem eingetragen werden). */
  skipped: boolean;
  weight: string;
  reps: (number | null)[];
  previous: PreviousResult | null;
  /** Woche ohne Vergleich (Einstieg) oder Vorwert aus anderem Bereich. */
  noCompare: boolean;
  status: ProgressStatus | null;
  /** Diese Woche etwas eingetragen. */
  started: boolean;
  /** Alle Saetze eingetragen. */
  done: boolean;
  load: LoadMode;
  timed: boolean;
  increaseDue: boolean;
}

export function rowState(ctx: RowContext, row: PlanRow, q: { cycle: number; week: number }): RowState {
  const at = { ...q, slotId: row.slotId };
  const raw = getEntry(ctx.index, q.cycle, q.week, row.slotId);
  const inherited = inheritExercise(ctx.index, at) ?? ctx.carried(row.slotId);
  const exerciseId = raw ? raw.exerciseId : (inherited ?? ctx.proposal(row));
  const extraSets = raw ? raw.extraSets : inheritExtraSets(ctx.index, at);
  // Bereich und Basis-Saetze, mit denen die Woche trainiert wurde, stehen im Eintrag; ohne Werte gilt der Plan
  const trained = raw && hasValues(raw) ? raw : undefined;
  const repRange = trained?.repRange ?? row.repRange;
  const baseSets = trained?.baseSets ?? row.sets;
  const load = ctx.loadOf(exerciseId);
  const timed = ctx.isTimed(exerciseId);
  const previous = findPrevious(ctx.index, { ...at, exerciseId, repRange });
  const autoExtra = autoExtraSets(ctx.index, ctx.rules, ctx.loadOf, at);
  const totalSets = Math.max(1, Math.min(ctx.limits.maxSetsPerSlot, baseSets + extraSets + autoExtra));
  // Nur die Saetze dieser Woche: ein entfernter Zusatzsatz zaehlt nicht weiter mit
  const reps = (raw?.reps ?? []).slice(0, totalSets);
  const weight = raw?.weight ?? '';
  const noCompare = q.week < ctx.rules.compareFromWeek || !!previous?.orientation;
  const done = !!exerciseId && filledReps(reps).length >= totalSets;
  const status = noCompare || !previous ? null : progressStatus({ weight, reps }, previous.entry, load);

  // Steigerungsregel: Obergrenze im 1. Satz beim Vorwert aus dieser oder der Vorwoche desselben Zyklus
  // -> diesmal mehr Gewicht. Weg, sobald mehr Gewicht eingetragen oder die Uebung fertig ist.
  let increaseDue = false;
  if (previous && !noCompare && !done && !timed) {
    const prev = previous.entry;
    const prevKg = parseWeight(prev.weight);
    const top = Number(repRange.split('-')[1]);
    const recent = prev.cycle === q.cycle && prev.week >= q.week - 1;
    // ohne Gewicht gibt es nichts zu steigern (ausser Koerpergewicht: Zusatzgewicht), ohne Hilfe nichts zu senken
    const possible = load === 'body' || (prevKg !== null && prevKg > 0);
    increaseDue = possible && recent && (prev.reps[0] ?? 0) >= top && cmpWeight(weight, prev.weight, load) <= 0;
  }

  return {
    slotId: row.slotId,
    exerciseId,
    inheritedExerciseId: inherited,
    once: !!raw?.once,
    repRange,
    baseSets,
    extraSets,
    autoExtra,
    totalSets,
    skipped: ctx.skipped.has(row.slotId),
    weight,
    reps,
    previous,
    noCompare,
    status,
    started: hasValues({ weight, reps }),
    done,
    load,
    timed,
    increaseDue,
  };
}

export interface WeekStats {
  /** Uebungen mit Vergleich und eingetragenen Wiederholungen. */
  total: number;
  /** davon gesteigert (mehr Gewicht oder mehr Wiederholungen). */
  improved: number;
}

export function weekStats(ctx: RowContext, days: PlanDay[], q: { cycle: number; week: number }): WeekStats {
  const compared = days
    .flatMap((d) => d.rows)
    .map((row) => rowState(ctx, row, q))
    .filter((st) => st.previous && !st.noCompare && hasReps(st));
  return { total: compared.length, improved: compared.filter((st) => st.status === 'w' || st.status === 'r').length };
}
