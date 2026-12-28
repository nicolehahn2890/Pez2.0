import { describe, expect, it } from 'vitest';
import type { JumpRecord } from '../../core/jump/types';
import { emptyData } from '../../storage/interface';
import { entry, plans } from '../../core/progression/testing';
import { exerciseData } from '../../core/plan/data';
import type { Entry } from '../../core/plan/types';
import { awardsOf } from './awards';
import { buildModel, jumpFor } from './model';

const TODAY = '2026-12-22';
const pickFor = (category: string, n: number) => exerciseData.exercises.filter((e) => e.category === category && e.load === 'normal' && !e.timed)[n]?.id ?? '';

/** Jede Woche komplett trainiert, jede Woche etwas schwerer. */
function year(weeks: number) {
  const entries: Entry[] = [];
  const jumps: JumpRecord[] = [];
  for (let i = 0; i < weeks; i++) {
    const at = { cycle: 1 + Math.floor(i / 12), week: (i % 12) + 1 };
    for (const day of plans[4].dayPlans) {
      day.rows.forEach((row, n) => entries.push(entry(at.cycle, at.week, row.slotId, pickFor(row.category, n % 3), `${40 + i}`, Array.from({ length: 5 }, () => 10))));
      if (day.jump) jumps.push({ ...at, unit: day.jump, mode: 'full', date: TODAY, done: {}, finished: true });
    }
  }
  return { ...emptyData(), entries, jumps };
}
const profile = { days: 4 as const, equipment: [], increments: {}, createdAt: TODAY };

describe('Erfolge aus gespeicherten Daten', () => {
  it('Zwei volle Wochen: Trainings, Serie und Steigerungen; gleiche Daten werden nicht neu berechnet', () => {
    const model = buildModel(year(2), profile);
    const a = awardsOf(model, TODAY);
    const value = (id: string) => a.badges.find((b) => b.def.id === id)?.value;
    expect([value('sessions'), value('weeks'), value('streak'), value('jumps'), value('improved')]).toEqual([8, 2, 2, 4, 28]);
    // 56 Uebungen, 28 davon gesteigert, 4 Sprungeinheiten, 2 volle Wochen
    expect(a.points).toBe(56 * 10 + 28 * 5 + 4 * 20 + 2 * 50);
    expect(awardsOf(model, TODAY)).toBe(a);
  });

  it('Werte in Zeilen, die nicht mehr im Plan stehen, zaehlen weiter', () => {
    const data = year(1);
    const before = awardsOf(buildModel(data, profile), TODAY).points;
    const old: Entry = { cycle: 1, week: 1, slotId: 'back_8-12_g', day: 2, exerciseId: 'chest_supported_row_dumbbell', weight: '40', reps: [10, 10, 10], extraSets: 0, category: 'back', repRange: '8-12', baseSets: 3 };
    expect(awardsOf(buildModel({ ...data, entries: [...data.entries, old] }, profile), TODAY).points).toBe(before + 10);
  });

  it('Ein ganzes Jahr ist schnell genug fuer jede Eingabe', () => {
    const data = year(48);
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const model = buildModel(data, profile);
      const start = performance.now();
      awardsOf(model, TODAY);
      best = Math.min(best, performance.now() - start);
    }
    expect(best).toBeLessThan(150);
  });
});

describe('Sprungteil nach der Basketball-Regel von frueher', () => {
  const at = { cycle: 1, week: 1 };
  const mode = (r: Partial<JumpRecord>) => jumpFor(buildModel({ ...emptyData(), jumps: [{ ...at, unit: 1, mode: 'half', date: TODAY, done: {}, finished: false, ...r }] }, profile), at, 1, TODAY).mode;

  it('gekuerzt bleibt nur, was begonnen oder von Hand gewaehlt ist', () => {
    expect(mode({})).toBe('full');
    expect(mode({ date: '2026-12-20' })).toBe('full');
    expect(mode({ mode: 'replaced' })).toBe('full');
    expect(mode({ done: { x: 1 } })).toBe('half');
    expect(mode({ chosen: true })).toBe('half');
  });

  it('eine frueher entfallene Einheit bleibt erledigt, damit Punkte nicht verschwinden', () => {
    expect(mode({ mode: 'replaced', date: '2026-12-20' })).toBe('replaced');
  });
});
