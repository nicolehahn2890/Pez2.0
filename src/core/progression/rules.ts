// Steigerungsregeln: Zusatzsatz nach Stillstand und Gewichtsvorschlag.
import type { LoadMode, ProgressionRules } from '../plan/types';
import { progressStatus } from './compare';
import { getEntry, hasReps, hasValues, type EntryIndex } from './entries';
import { parseWeight } from './weight';

/**
 * Zusatzsatz: die letzten `stagnationComparisons` Wochenvergleiche derselben Zeile mit derselben Uebung waren gleich
 * oder schlechter -> `autoExtraSets` Saetze mehr. Eine Woche ohne Uebung, ohne Vorwoche oder mit anderer Uebung
 * bricht die Serie ab. Fruehestens in Woche stagnationComparisons + 2.
 */
export function autoExtraSets(
  index: EntryIndex,
  rules: ProgressionRules,
  loadOf: (exerciseId: string) => LoadMode,
  q: { cycle: number; week: number; slotId: string },
): number {
  for (let i = 1; i <= rules.stagnationComparisons; i++) {
    const cur = getEntry(index, q.cycle, q.week - i, q.slotId);
    const prev = getEntry(index, q.cycle, q.week - i - 1, q.slotId);
    if (!cur?.exerciseId || !prev || cur.exerciseId !== prev.exerciseId || !hasValues(prev) || !hasReps(cur)) return 0;
    const status = progressStatus(cur, prev, loadOf(cur.exerciseId));
    if (status !== 's' && status !== 'd') return 0;
  }
  return rules.autoExtraSets;
}

/**
 * Konkreter Vorschlag fuer heute: letzte Angabe plus Schrittweite (assistiert: minus; Koerpergewicht: ab 0).
 * null, wenn es keine Schrittweite gibt (Maschine = eine Stufe) oder kein Gewicht vorliegt.
 */
export function suggestWeight(previousWeight: string, increment: number | null, load: LoadMode = 'normal'): number | null {
  if (increment === null || increment <= 0) return null;
  const base = parseWeight(previousWeight) ?? (load === 'body' ? 0 : null);
  if (base === null || (base <= 0 && load !== 'body')) return null;
  const next = load === 'assisted' ? Math.max(0, base - increment) : base + increment;
  return Math.round(next * 100) / 100;
}
