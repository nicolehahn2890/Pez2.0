// Abgeleitete Daten fuer die Oberflaeche: Plaene je Wochenart, Uebungen, Kontext fuer den Steigerungs-Kern,
// Sprungteil eines Tages. Wird bei jeder Datenaenderung neu gebaut (unveraenderlich).
import { jumpAdvice, type JumpAdvice } from '../../core/jump/basketball';
import { countJumps, jumpItems, jumpStarted } from '../../core/jump/jump';
import type { JumpItem, JumpMode, JumpRecord } from '../../core/jump/types';
import { buildPlan } from '../../core/plan/buildPlan';
import { exerciseData, jumpData, planData } from '../../core/plan/data';
import { DAY_COUNTS, type CategoryId, type DaysPerWeek, type Exercise, type JumpUnit, type Plan, type PlanDay, type PlanRow, type Profile, type Week } from '../../core/plan/types';
import { roundMinutes, sessionMinutes } from '../../core/plan/validate';
import { carryOver } from '../../core/progression/cycle';
import { indexEntries, type EntryIndex } from '../../core/progression/entries';
import { dayProgress, isBefore, latestWeek, type DayProgress, type Position } from '../../core/progression/position';
import { rowState, type RowContext } from '../../core/progression/state';
import { weekDays } from '../../core/progression/week';
import { text } from '../../i18n';
import type { StoredData } from '../../storage/interface';

export interface ExerciseInfo extends Exercise {
  custom: boolean;
}

export interface AppModel {
  data: StoredData;
  profile: Profile;
  plans: Record<DaysPerWeek, Plan>;
  exercises: Map<string, ExerciseInfo>;
  index: EntryIndex;
  /** Juengste Woche mit Eintraegen. */
  latest: Position;
  carryCache: Map<string, Record<string, string>>;
}

const PLANS = Object.fromEntries(DAY_COUNTS.map((days) => [days, buildPlan(planData, days)])) as Record<DaysPerWeek, Plan>;

export function buildModel(data: StoredData, profile: Profile): AppModel {
  const exercises = new Map<string, ExerciseInfo>(exerciseData.exercises.map((e) => [e.id, { ...e, custom: false }]));
  for (const c of data.custom) exercises.set(c.id, { ...c, equipment: [], focus: [], star: false, load: 'normal', timed: false, tip: '', custom: true });
  const index = indexEntries(data.entries);
  return { data, profile, plans: PLANS, exercises, index, latest: latestWeek(index, data.jumps), carryCache: new Map() };
}

export const weekOf = (model: AppModel, pos: Position): Week | undefined => model.data.weeks.find((w) => w.cycle === pos.cycle && w.week === pos.week);

export const planFor = (model: AppModel, pos: Position): Plan => model.plans[weekDays(model.data.weeks, pos.cycle, pos.week, model.profile.days)];

/** Vorschlag der Zeile; fehlt die Ausstattung im Studio, die erste empfohlene Uebung, die dort geht. */
export function proposalFor(model: AppModel, row: Pick<PlanRow, 'category' | 'focus' | 'exercise'>): string {
  const usable = (e: ExerciseInfo | undefined) => !!e && e.equipment.every((q) => model.profile.equipment.includes(q));
  if (usable(model.exercises.get(row.exercise))) return row.exercise;
  const options = [...model.exercises.values()].filter((e) => !e.custom && e.category === row.category && (!row.focus || e.focus.includes(row.focus)) && usable(e));
  return (options.find((e) => e.star) ?? options[0])?.id ?? row.exercise;
}

export function rowContext(model: AppModel, pos: Position): RowContext {
  const plan = planFor(model, pos);
  const key = `${pos.cycle}:${plan.days}`;
  let carried = model.carryCache.get(key);
  if (!carried) {
    carried = carryOver(model.data.entries, pos.cycle, plan, (id) => model.exercises.get(id)?.category);
    model.carryCache.set(key, carried);
  }
  const carriedMap = carried;
  const short = weekOf(model, pos)?.short ?? [];
  return {
    index: model.index,
    limits: planData.limits,
    rules: planData.progression,
    loadOf: (id) => model.exercises.get(id)?.load ?? 'normal',
    isTimed: (id) => model.exercises.get(id)?.timed ?? false,
    carried: (slotId) => carriedMap[slotId],
    proposal: (row) => proposalFor(model, row),
    skipped: new Set(plan.dayPlans.filter((d) => short.includes(d.letter)).flatMap((d) => d.rows.filter((r) => !d.short.includes(r.slotId)).map((r) => r.slotId))),
  };
}

// ---------- Sprungteil ----------

export interface DayJump {
  unit: JumpUnit;
  record: JumpRecord | undefined;
  mode: JumpMode;
  items: JumpItem[];
  /** Spruenge heute und bei vollem Umfang. */
  jumps: number;
  fullJumps: number;
  /** Was Basketball fuer den Tag dieser Einheit bedeutet. */
  advice: JumpAdvice;
}

/**
 * Umfang einer Sprungeinheit. Er folgt Basketball, bis der erste Satz steht, der Tag vorbei ist oder jemand ihn von
 * Hand waehlt; danach bleibt er, wie er war. In Wochen vor der juengsten zaehlt Basketball von heute nicht.
 */
export function jumpFor(model: AppModel, pos: Position, unit: JumpUnit, today: string): DayJump {
  const inWeek = model.data.jumps.filter((r) => r.cycle === pos.cycle && r.week === pos.week);
  const record = inWeek.find((r) => r.unit === unit);
  const past = !record && isBefore(pos, model.latest);
  const advice = jumpAdvice(past ? [] : model.data.games, record?.date ?? today, unit, inWeek);
  const fixed = !!record && (jumpStarted(record) || record.date !== today || !!record.chosen);
  const mode = fixed ? record.mode : advice.mode;
  const items = jumpItems(jumpData, pos.week, unit, mode);
  return { unit, record, mode, items, jumps: countJumps(items), fullJumps: countJumps(jumpItems(jumpData, pos.week, unit, 'full')), advice };
}

export const jumpOfDay = (model: AppModel, pos: Position, day: PlanDay, today: string): DayJump | null => (day.jump ? jumpFor(model, pos, day.jump, today) : null);

export const progressOf = (model: AppModel, ctx: RowContext, day: PlanDay, pos: Position, today: string): DayProgress => {
  const jump = jumpOfDay(model, pos, day, today);
  return dayProgress(ctx, day, pos, { items: jump?.items ?? [], record: jump?.record });
};

/** Geschaetzte Minuten eines Tages mit den Saetzen dieser Woche, auf 5 gerundet. Halber Sprungteil = halbe Sprungzeit. */
export function dayMinutes(model: AppModel, ctx: RowContext, day: PlanDay, pos: Position, today: string): number {
  const { jumpMinutes, shoulderMinutes } = planData.timing;
  const mode = jumpOfDay(model, pos, day, today)?.mode;
  const start = mode === 'full' ? jumpMinutes : mode === 'half' ? (jumpMinutes + shoulderMinutes) / 2 : shoulderMinutes;
  const rows = day.rows.map((row) => rowState(ctx, row, pos)).map((st) => ({ repRange: st.repRange, sets: st.skipped ? 0 : st.totalSets }));
  return roundMinutes(sessionMinutes(rows, planData.timing, start));
}

// ---------- Anzeige ----------

export const isShortDay = (model: AppModel, pos: Position, day: PlanDay) => weekOf(model, pos)?.short?.includes(day.letter) ?? false;

export const categoryLabel = (id: CategoryId) => planData.categories[id]?.label ?? id;

/** Muskelgruppe der Zeile mit Schwerpunkt: "Rücken, Rudern". */
export const slotLabel = (row: Pick<PlanRow, 'category' | 'focus'>) => (row.focus ? `${categoryLabel(row.category)}, ${text.focus[row.focus]}` : categoryLabel(row.category));

export const exerciseName = (model: AppModel, id: string) => model.exercises.get(id)?.name ?? '';

/** Schrittweite fuer den Gewichtsvorschlag: eigene Einstellung, sonst Standard der ersten Ausstattung. */
export function incrementFor(model: AppModel, exerciseId: string): number | null {
  const eq = model.exercises.get(exerciseId)?.equipment[0];
  if (!eq) return null;
  const own = model.profile.increments[eq];
  return own !== undefined ? own : (exerciseData.increments[eq] ?? null);
}
