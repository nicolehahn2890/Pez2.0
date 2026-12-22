// Wo steht die Person: Tagesstand, aktuelle Woche.
import type { JumpItem, JumpRecord } from '../jump/types';
import { jumpStarted } from '../jump/jump';
import type { PlanDay, ProgressionRules } from '../plan/types';
import { hasValues, type EntryIndex } from './entries';
import { rowState, type RowContext } from './state';

export interface Position {
  cycle: number;
  week: number;
}

export interface DayProgress {
  /** Fertige Kraftuebungen. Der Sprungteil zaehlt hier nicht mit. */
  done: number;
  /** Kraftuebungen des Tages; in der Kurzfassung ohne die ausgelassenen (ausser sie wurden doch eingetragen). */
  total: number;
  /** Heute gehoert ein Sprungteil dazu. */
  jump: boolean;
  /** Alle Kraftuebungen und der Sprungteil sind fertig. */
  complete: boolean;
  /** Mindestens ein Wert oder Sprungsatz eingetragen = Tag trainiert. */
  started: boolean;
}

export function dayProgress(ctx: RowContext, day: PlanDay, q: Position, jump: { items: JumpItem[]; record: JumpRecord | undefined }): DayProgress {
  const { items, record } = jump;
  const jumpDone = items.every((i) => record && (record.finished || (record.done[i.exercise.id] ?? 0) >= i.sets));
  let done = 0;
  let total = 0;
  let started = jumpStarted(record);
  for (const row of day.rows) {
    const st = rowState(ctx, row, q);
    if (st.skipped && !st.started) continue;
    total++;
    if (st.done) done++;
    if (st.started) started = true;
  }
  return { done, total, jump: items.length > 0, complete: total > 0 && done === total && jumpDone, started };
}

export const isBefore = (a: Position, b: Position) => a.cycle < b.cycle || (a.cycle === b.cycle && a.week < b.week);

/** Woche nach (cycle, week); nach der letzten Woche beginnt der naechste Zyklus. */
export function followingWeek(rules: ProgressionRules, { cycle, week }: Position): Position {
  return week >= rules.cycleWeeks ? { cycle: cycle + 1, week: 1 } : { cycle, week: week + 1 };
}

/** Juengste Woche mit Werten oder Spruengen (Startposition beim Oeffnen); ohne Eintraege Zyklus 1, Woche 1. */
export function latestWeek(index: EntryIndex, jumps: JumpRecord[]): Position {
  let best: Position = { cycle: 1, week: 1 };
  for (const e of [...[...index.byKey.values()].filter(hasValues), ...jumps.filter(jumpStarted)]) {
    if (isBefore(best, e)) best = { cycle: e.cycle, week: e.week };
  }
  return best;
}
