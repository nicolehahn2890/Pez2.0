// Hilfen fuer die Tests: echte Plaene (3/4/5 Tage), Eintraege kurz anlegen, Kontext bauen.
import { buildPlan } from '../plan/buildPlan';
import { exerciseData, planData } from '../plan/data';
import type { DaysPerWeek, Entry, PlanRow } from '../plan/types';
import { indexEntries } from './entries';
import type { RowContext } from './state';

export const plans = { 3: buildPlan(planData, 3), 4: buildPlan(planData, 4), 5: buildPlan(planData, 5) };

export function rowOf(slotId: string, days: DaysPerWeek = 4): PlanRow & { day: number } {
  for (const d of plans[days].dayPlans) {
    const row = d.rows.find((r) => r.slotId === slotId);
    if (row) return { ...row, day: d.index };
  }
  throw new Error(`Zeile ${slotId} nicht im ${days}-Tage-Plan`);
}

export function entry(cycle: number, week: number, slotId: string, exerciseId: string, weight: string, reps: (number | null)[], extra: Partial<Entry> & { days?: DaysPerWeek } = {}): Entry {
  const { days = 4, ...rest } = extra;
  const row = rowOf(slotId, days);
  return { cycle, week, slotId, day: row.day, exerciseId, weight, reps, extraSets: 0, category: row.category, repRange: row.repRange, baseSets: row.sets, ...rest };
}

const byId = new Map(exerciseData.exercises.map((e) => [e.id, e]));
export const categoryOf = (id: string) => byId.get(id)?.category;

export function context(entries: Entry[], carried: Record<string, string> = {}, skipped: string[] = []): RowContext {
  return {
    index: indexEntries(entries),
    limits: planData.limits,
    rules: planData.progression,
    loadOf: (id) => byId.get(id)?.load ?? 'normal',
    isTimed: (id) => byId.get(id)?.timed ?? false,
    carried: (slotId) => carried[slotId],
    proposal: (row) => row.exercise,
    skipped: new Set(skipped),
  };
}
