// Verlauf einer Plan-Zeile in einem Zyklus: Werte je Woche und Zuwachs der zuletzt trainierten Uebung.
import type { Entry, LoadMode } from '../plan/types';
import { filledReps } from './compare';
import { getEntry, hasValues, type EntryIndex } from './entries';
import { parseWeight } from './weight';

/** kg = Gewicht (assistiert: Gegengewicht), reps = Wiederholungen im Schnitt (ohne Gewicht) bzw. Sekunden. */
export type TrendUnit = 'kg' | 'reps';

export interface TrendPoint {
  week: number;
  /** null = nichts eingetragen oder kein passender Wert. */
  value: number | null;
  /** Gleiche Uebung im gleichen Bereich wie zuletzt; nur diese zaehlen zum Zuwachs. */
  same: boolean;
}

export interface Trend {
  latest: Entry;
  unit: TrendUnit;
  points: TrendPoint[];
  /** Verbesserung von der ersten bis zur letzten vergleichbaren Woche (assistiert: weniger Hilfe); null unter 2 Wochen. */
  gain: number | null;
  /** Erste vergleichbare Woche. */
  since: number | null;
}

const average = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

export function slotTrend(index: EntryIndex, cycleWeeks: number, q: { cycle: number; slotId: string }, loadOf: (exerciseId: string) => LoadMode): Trend | null {
  const entries = Array.from({ length: cycleWeeks }, (_, i) => {
    const e = getEntry(index, q.cycle, i + 1, q.slotId);
    return e && e.exerciseId && hasValues(e) ? e : undefined;
  });
  const latest = entries.findLast((e) => e !== undefined);
  if (!latest) return null;
  const load = loadOf(latest.exerciseId);
  const isSame = (e: Entry) => e.exerciseId === latest.exerciseId && e.repRange === latest.repRange;
  // Ohne ein einziges Gewicht (Klimmzug ohne Zusatz, Halte-Uebung) zaehlen die Wiederholungen
  const unit: TrendUnit = entries.some((e) => e && isSame(e) && parseWeight(e.weight) !== null) ? 'kg' : 'reps';
  const valueOf = (e: Entry): number | null => {
    if (unit === 'reps') return average(filledReps(e.reps));
    const kg = parseWeight(e.weight);
    if (kg === null) return load === 'body' && isSame(e) ? 0 : null;
    return kg > 0 || load !== 'normal' ? kg : null;
  };
  const points = entries.map((e, i): TrendPoint => ({ week: i + 1, value: e ? valueOf(e) : null, same: !!e && isSame(e) }));
  const comparable = points.filter((p): p is TrendPoint & { value: number } => p.same && p.value !== null);
  const first = comparable[0];
  const last = comparable[comparable.length - 1];
  const diff = first && last && first !== last ? last.value - first.value : null;
  return { latest, unit, points, gain: diff === null ? null : load === 'assisted' && unit === 'kg' ? -diff : diff, since: first?.week ?? null };
}
