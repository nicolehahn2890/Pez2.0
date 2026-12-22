// Aenderungen aus der Oberflaeche: Eintraege, Wochenart, Kurzfassung, Sprungteil, Basketball.
import { toggleGame } from '../../core/jump/basketball';
import { jumpItems, tapSet } from '../../core/jump/jump';
import type { JumpMode, JumpRecord } from '../../core/jump/types';
import { exerciseData, jumpData, planData } from '../../core/plan/data';
import type { DaysPerWeek, Entry, PlanDay, PlanRow, Profile, Week } from '../../core/plan/types';
import { getEntry, hasValues } from '../../core/progression/entries';
import { createEntry } from '../../core/progression/inherit';
import { followingWeek, isBefore, type Position } from '../../core/progression/position';
import type { RowState } from '../../core/progression/state';
import { pausedSlotsWithValues } from '../../core/progression/week';
import { jumpFor, planFor, weekOf, type AppModel, type DayJump } from './model';
import { store } from './store';

export const newProfile = (days: DaysPerWeek, today: string): Profile => ({ days, equipment: exerciseData.equipment, increments: {}, createdAt: today });

// ---------- Kraft ----------

/**
 * Gespeicherter Eintrag oder ein neuer mit der angezeigten Uebung und den Zusatzsaetzen. Hat der gespeicherte Eintrag
 * noch keine Werte, uebernimmt er Bereich, Saetze und Tag aus dem aktuellen Plan.
 */
export function entryForEdit(model: AppModel, row: PlanRow, pos: Position, day: number, st: RowState): Entry {
  const stored = getEntry(model.index, pos.cycle, pos.week, row.slotId);
  if (!stored) return createEntry(row, { ...pos, day }, st.exerciseId, st.extraSets);
  return hasValues(stored) ? stored : { ...stored, day, category: row.category, repRange: row.repRange, baseSets: row.sets };
}

export function withReps(entry: Entry, index: number, value: number | null): Entry {
  const reps = Array.from({ length: Math.max(entry.reps.length, index + 1) }, (_, i) => (i === index ? value : (entry.reps[i] ?? null)));
  while (reps.length && reps[reps.length - 1] === null) reps.pop();
  return { ...entry, reps };
}

/** Zusatzsaetze setzen; Werte entfernter Saetze werden geloescht, damit sie spaeter nicht mitzaehlen. */
export const withExtraSets = (entry: Entry, extraSets: number, totalSets: number): Entry => ({ ...entry, extraSets, reps: entry.reps.slice(0, totalSets) });

/** Beim ersten Eintrag einer Woche wird ihre Wochenart festgehalten. */
function fixWeek(model: AppModel, pos: Position): void {
  if (!weekOf(model, pos)) void store.putWeek({ ...pos, days: planFor(model, pos).days });
}

/**
 * Speichert den Eintrag. An einem Sprungtag steht mit dem ersten Wert auch der Umfang des Sprungteils fest; wer nur
 * vorab Uebungen auswaehlt, legt ihn noch nicht fest (Basketball kann noch dazwischenkommen).
 */
export function saveEntry(model: AppModel, entry: Entry, today: string): void {
  const pos = { cycle: entry.cycle, week: entry.week };
  fixWeek(model, pos);
  const unit = planFor(model, pos).dayPlans[entry.day]?.jump;
  if (unit && hasValues(entry)) {
    const jump = jumpFor(model, pos, unit, today);
    if (!jump.record) void store.putJump(recordOf(pos, jump, today));
  }
  void store.putEntry(entry);
}

// ---------- Woche ----------

const sameRows = (a: PlanDay | undefined, b: PlanDay | undefined) => !!a && !!b && a.rows.length === b.rows.length && a.rows.every((r, i) => r.slotId === b.rows[i]?.slotId);

/** Wochenart einer Woche speichern; die Kurzfassung bleibt fuer Tage, die es in der neuen Wochenart genauso gibt. */
function putDays(model: AppModel, at: Position, days: DaysPerWeek): void {
  const from = planFor(model, at);
  const short = weekOf(model, at)?.short?.filter((letter) => {
    const find = (d: PlanDay) => d.letter === letter;
    return sameRows(from.dayPlans.find(find), model.plans[days].dayPlans.find(find));
  });
  void store.putWeek({ ...at, days, ...(short?.length && { short }) });
}

/** Wochenart der angezeigten Woche. Ab der aktuellen Woche wird sie auch zum Standard fuer alle folgenden. */
export function saveWeekDays(model: AppModel, pos: Position, days: DaysPerWeek): void {
  putDays(model, pos, days);
  if (!isBefore(pos, model.latest) && days !== model.profile.days) void store.saveProfile({ ...model.profile, days });
}

/**
 * Trainingstage unter "Mehr": gelten ab der aktuellen Woche. Fielen dort Uebungen mit Werten weg, erst ab der
 * folgenden. Rueckgabe: true, wenn sie erst ab der folgenden Woche gelten.
 */
export function saveDefaultDays(model: AppModel, pos: Position, days: DaysPerWeek): boolean {
  void store.saveProfile({ ...model.profile, days });
  const current = isBefore(pos, model.latest) ? model.latest : pos;
  if (planFor(model, current).days === days) return false;
  const later = pausedSlotsWithValues(model.data.entries, current.cycle, current.week, model.plans[days]).length > 0;
  putDays(model, later ? followingWeek(planData.progression, current) : current, days);
  return later;
}

/** Kurzfassung eines Tages an oder aus, nur fuer diese Woche. */
export function setShort(model: AppModel, pos: Position, day: PlanDay, on: boolean): void {
  const short = (weekOf(model, pos)?.short ?? []).filter((l) => l !== day.letter);
  if (on) short.push(day.letter);
  const week: Week = { ...pos, days: planFor(model, pos).days, ...(short.length && { short }) };
  void store.putWeek(week);
}

// ---------- Sprungteil ----------

const recordOf = (pos: Position, jump: DayJump, today: string): JumpRecord =>
  jump.record ? { ...jump.record, mode: jump.mode, date: today } : { ...pos, unit: jump.unit, mode: jump.mode, date: today, done: {}, finished: false };

function saveJump(model: AppModel, pos: Position, record: JumpRecord): void {
  fixWeek(model, pos);
  void store.putJump(record);
}

/** Satz antippen. Der Tag der Einheit bleibt der erste Eintrag, damit der Grund (Basketball gestern) stimmt. */
export function tapJump(model: AppModel, pos: Position, jump: DayJump, exerciseId: string, index: number, today: string): void {
  saveJump(model, pos, tapSet(recordOf(pos, jump, jump.record?.date ?? today), jump.items, exerciseId, index));
}

/** "Fertig fuer heute" (Abbruchregel) oder wieder oeffnen. */
export function finishJump(model: AppModel, pos: Position, jump: DayJump, finished: boolean, today: string): void {
  saveJump(model, pos, { ...recordOf(pos, jump, jump.record?.date ?? today), finished });
}

/** Umfang von Hand waehlen; geschaffte Saetze bleiben, soweit es sie im neuen Umfang gibt. */
export function setJumpMode(model: AppModel, pos: Position, jump: DayJump, mode: JumpMode, today: string): void {
  const items = jumpItems(jumpData, pos.week, jump.unit, mode);
  const before = jump.record?.done ?? {};
  const done = Object.fromEntries(items.map((i) => [i.exercise.id, Math.min(i.sets, before[i.exercise.id] ?? 0)]));
  const finished = items.length > 0 && items.every((i) => (done[i.exercise.id] ?? 0) >= i.sets);
  saveJump(model, pos, { ...recordOf(pos, jump, jump.record?.date ?? today), mode, done, finished, chosen: true });
}

// ---------- Basketball und "Am Korb" ----------

export function tapGame(model: AppModel, date: string, today: string): void {
  const game = toggleGame(model.data.games, date, today);
  if (game) void store.putGame(game);
  else void store.deleteGame(date);
}

/** Antwort auf "Hast du gespielt?" zu einem angekuendigten Termin. */
export function confirmGame(date: string, played: boolean): void {
  if (played) void store.putGame({ date, planned: false });
  else void store.deleteGame(date);
}

export function tapRim(model: AppModel, pos: Position, id: string): void {
  if (model.data.rim.some((m) => m.id === id)) void store.deleteRim(id);
  else void store.putRim({ id, ...pos });
}
