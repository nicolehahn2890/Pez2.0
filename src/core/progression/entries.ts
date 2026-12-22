// Gespeicherte Eintraege: Schluessel, Index und Lesehilfen. Schluessel ist nie eine Position: cycle:week:slotId.
import type { Entry } from '../plan/types';
import { filledReps } from './compare';

export const entryKey = (cycle: number, week: number, slotId: string) => `${cycle}:${week}:${slotId}`;

/** Reihenfolge Zyklus > Woche > Tag. */
export const entryOrder = (e: Pick<Entry, 'cycle' | 'week' | 'day'>) => e.cycle * 10000 + e.week * 100 + e.day;

export const hasReps = (e: Pick<Entry, 'reps'>) => filledReps(e.reps).length > 0;

/** Eintrag mit echtem Inhalt: ein Gewicht oder mindestens eine Wiederholung. */
export const hasValues = (e: Pick<Entry, 'weight' | 'reps'>) => e.weight.trim() !== '' || e.reps.some((r) => r !== null);

/** Die Uebung, die weitergegeben wird: bei "nur diese Woche" die Uebung davor. */
export const baseExercise = (e: Pick<Entry, 'exerciseId' | 'once' | 'baseExerciseId'>) => (e.once ? (e.baseExerciseId ?? '') : e.exerciseId);

export interface EntryIndex {
  byKey: Map<string, Entry>;
  /** Je Uebung alle Eintraege mit Inhalt, aufsteigend nach entryOrder. */
  byExercise: Map<string, Entry[]>;
}

export function indexEntries(entries: Iterable<Entry>): EntryIndex {
  const byKey = new Map<string, Entry>();
  const byExercise = new Map<string, Entry[]>();
  for (const e of entries) {
    byKey.set(entryKey(e.cycle, e.week, e.slotId), e);
    if (!e.exerciseId || !hasValues(e)) continue;
    const list = byExercise.get(e.exerciseId);
    if (list) list.push(e);
    else byExercise.set(e.exerciseId, [e]);
  }
  for (const list of byExercise.values()) list.sort((a, b) => entryOrder(a) - entryOrder(b) || a.slotId.localeCompare(b.slotId));
  return { byKey, byExercise };
}

export const getEntry = (index: EntryIndex, cycle: number, week: number, slotId: string) => index.byKey.get(entryKey(cycle, week, slotId));
