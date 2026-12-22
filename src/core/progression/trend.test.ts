import { describe, expect, it } from 'vitest';
import type { LoadMode } from '../plan/types';
import { indexEntries } from './entries';
import { entry } from './testing';
import { slotTrend } from './trend';

const S = 'legs_4-6_a';
const PU = 'back_6-10_a';
const load = (id: string): LoadMode => (id === 'pull_up' ? 'body' : id === 'assisted_pull_up_wide' ? 'assisted' : 'normal');
const trend = (entries: ReturnType<typeof entry>[], slotId: string) => slotTrend(indexEntries(entries), 12, { cycle: 1, slotId }, load);

describe('Verlauf einer Zeile', () => {
  it('ohne Werte nichts, mit einer Woche kein Zuwachs', () => {
    expect(trend([], S)).toBeNull();
    expect(trend([entry(1, 1, S, 'back_squat_barbell', '100', [6])], S)).toMatchObject({ unit: 'kg', gain: null, since: 1 });
  });

  it('Zuwachs seit der ersten Woche mit derselben Uebung; andere Uebungen zaehlen nicht mit', () => {
    const t = trend([entry(1, 1, S, 'hack_squat', '150', [6]), entry(1, 2, S, 'back_squat_barbell', '100', [6]), entry(1, 5, S, 'back_squat_barbell', '110-115', [5])], S);
    expect(t).toMatchObject({ gain: 12.5, since: 2 });
    expect(t?.points[0]).toEqual({ week: 1, value: 150, same: false });
    expect(t?.points[2]).toEqual({ week: 3, value: null, same: false });
  });

  it('Klimmzug: ohne Zusatzgewicht zaehlen die Wiederholungen, mit Zusatzgewicht die kg', () => {
    expect(trend([entry(1, 1, PU, 'pull_up', '', [8, 6]), entry(1, 2, PU, 'pull_up', '', [9, 8])], PU)).toMatchObject({ unit: 'reps', gain: 1.5 });
    expect(trend([entry(1, 1, PU, 'pull_up', '', [10]), entry(1, 2, PU, 'pull_up', '5', [8])], PU)).toMatchObject({ unit: 'kg', gain: 5 });
  });

  it('assistiert: weniger Hilfe ist Zuwachs', () => {
    expect(trend([entry(1, 1, PU, 'assisted_pull_up_wide', '25', [8]), entry(1, 3, PU, 'assisted_pull_up_wide', '0', [8])], PU)).toMatchObject({ gain: 25 });
  });
});
