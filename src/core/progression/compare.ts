// Fortschritt gegenueber dem Vorwert.
import type { LoadMode } from '../plan/types';
import { cmpWeight } from './weight';

/** w = mehr Gewicht, r = mehr Wiederholungen, s = gleich, d = weniger. */
export type ProgressStatus = 'w' | 'r' | 's' | 'd';

export interface Performance {
  weight: string;
  reps: (number | null)[];
}

export const filledReps = (reps: (number | null)[]): number[] => reps.filter((n): n is number => n !== null && n > 0);

/**
 * Gewicht schlaegt Wiederholungen: mehr Gewicht -> w, weniger -> d (auch bei mehr Wdh.).
 * Bei gleichem Gewicht entscheidet der Durchschnitt je ausgefuelltem Satz (12/15 = 15/12).
 * null, solange eine Seite keine Wiederholungen hat.
 */
export function progressStatus(current: Performance, previous: Performance, load: LoadMode = 'normal'): ProgressStatus | null {
  const cur = filledReps(current.reps);
  const prev = filledReps(previous.reps);
  if (!cur.length || !prev.length) return null;
  const weight = cmpWeight(current.weight, previous.weight, load);
  if (weight > 0) return 'w';
  if (weight < 0) return 'd';
  const avg = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const diff = avg(cur) - avg(prev);
  return Math.abs(diff) < 1e-9 ? 's' : diff > 0 ? 'r' : 'd';
}

/** Lage einer Wiederholungszahl im Bereich "min-max": top = Obergrenze erreicht, in = im Bereich, below = darunter. */
export function repZone(value: number | null, repRange: string): 'top' | 'in' | 'below' | null {
  const [min, max] = repRange.split('-').map(Number);
  if (value === null || min === undefined || max === undefined) return null;
  return value >= max ? 'top' : value >= min ? 'in' : 'below';
}
