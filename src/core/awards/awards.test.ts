import { describe, expect, it } from 'vitest';
import { awardData, exerciseData, jumpData } from '../plan/data';
import type { Entry } from '../plan/types';
import { rowState } from '../progression/state';
import { context, entry, plans, rowOf } from '../progression/testing';
import { closest, computeAwards, levelText, validateAwards, type AwardInput, type AwardWeek } from './awards';

const rimOrder = jumpData.rim.map((r) => r.id);
const input = (patch: Partial<AwardInput> = {}): AwardInput => ({ weeks: [], jumps: [], games: [], rim: [], rimOrder, ...patch });
const awards = (patch: Partial<AwardInput> = {}) => computeAwards(awardData, input(patch));
const badge = (a: ReturnType<typeof awards>, id: string) => {
  const b = a.badges.find((x) => x.def.id === id);
  if (!b) throw new Error(id);
  return b;
};
const week = (cycle: number, w: number, daysDone = 4, rows: AwardWeek['rows'] = []): AwardWeek => ({ cycle, week: w, rows, daysDone, days: 4 });
/** Zeilen einer Woche aus Eintraegen, bewertet wie in der App. */
const rows = (entries: Entry[], w: number): AwardWeek['rows'] => {
  const ctx = context(entries);
  return entries.filter((e) => e.week === w).map((e) => ({ category: e.category, state: rowState(ctx, rowOf(e.slotId), { cycle: e.cycle, week: w }) }));
};

describe('Erfolge', () => {
  it('Daten sind in Ordnung: Stufen steigen, Uebungen gibt es, "Am Korb" passt zum Sprungteil', () => {
    expect(validateAwards(awardData, new Set(exerciseData.exercises.map((e) => e.id)), jumpData.rim.map((r) => r.label))).toEqual([]);
    const broken = { ...awardData, badges: awardData.badges.map((b) => (b.id === 'plates' ? { ...b, levels: [100, 60], exercises: ['gibt_es_nicht'] } : b)) };
    expect(validateAwards(broken, new Set(), jumpData.rim.map((r) => r.label))).toEqual(expect.arrayContaining(['plates: Stufen muessen steigen', 'plates: Uebung gibt_es_nicht fehlt', 'plates: Namen und Stufen passen nicht zusammen']));
  });

  it('Ohne Eintraege: erster Rang, nichts zu feiern', () => {
    const a = awards();
    expect(a).toMatchObject({ points: 0, rank: 0, toNext: 400, rankProgress: 0, earned: [] });
    expect(a.badges.every((b) => b.level === 0)).toBe(true);
  });

  it('Punkte: fertige Uebung 10, gesteigert 5 dazu, halb eingetragen nichts; Hoechstgewicht nur aus fertigen Uebungen', () => {
    const data = [
      entry(1, 1, 'legs_4-6_a', 'back_squat_barbell', '140', [6, 6, 6, 6]),
      entry(1, 2, 'legs_4-6_a', 'back_squat_barbell', '142,5', [5, 5, 5, 5]),
      entry(1, 2, 'back_6-10_a', 'pull_up', '20', [8, 8, null, null]),
    ];
    const a = awards({ weeks: [week(1, 1, 0, rows(data, 1)), week(1, 2, 0, rows(data, 2))] });
    expect(a.points).toBe(25);
    expect(badge(a, 'improved').level).toBe(1);
    expect(badge(a, 'plates')).toMatchObject({ value: 142.5, level: 3, next: 180 });
    expect(badge(a, 'pullup').value).toBe(0);
    // 140 x 24 + 142,5 x 20 + 20 x 16 = 6530 kg
    expect(badge(a, 'tons').value).toBe(6);
    expect(badge(a, 'back').value).toBe(2);
    expect(a.earned).toEqual(['improved:1', 'plates:1', 'plates:2', 'plates:3']);
    expect(levelText(badge(a, 'plates').def, 3)).toBe('Drei Scheiben je Seite');
  });

  it('Serie: volle Wochen in Folge, auch ueber das Zyklus-Ende; Luecke und halbe Woche beenden sie', () => {
    const at = (list: [number, number, number][]) => badge(awards({ weeks: list.map(([c, w, d]) => week(c, w, d)) }), 'streak').value;
    expect(at([[1, 11, 4], [1, 12, 4], [2, 1, 4]])).toBe(3);
    expect(at([[1, 1, 4], [1, 2, 4], [1, 4, 4]])).toBe(2);
    expect(at([[1, 1, 4], [1, 2, 3], [1, 3, 4]])).toBe(1);
  });

  it('Zyklus zaehlt ab 10 trainierten Wochen; Sprung, Korb und Basketball', () => {
    const cycle = (n: number) => Array.from({ length: n }, (_, i) => week(1, i + 1, 2));
    expect(badge(awards({ weeks: cycle(9) }), 'cycles').level).toBe(0);
    expect(badge(awards({ weeks: cycle(10) }), 'cycles').level).toBe(1);
    const jump = { cycle: 1, week: 1, mode: 'full' as const, date: '2026-12-22', done: {} };
    const a = awards({
      jumps: [{ ...jump, unit: 1, finished: true }, { ...jump, unit: 2, finished: false }],
      games: [{ date: '2026-12-20', planned: false }, { date: '2026-12-24', planned: true }],
      rim: [{ id: 'grab', cycle: 1, week: 1 }],
    });
    expect(a.points).toBe(30);
    expect(badge(a, 'jumps').value).toBe(1);
    expect(badge(a, 'games').value).toBe(1);
    expect(badge(a, 'rim')).toMatchObject({ level: 4, next: 5 });
  });

  it('Raenge steigen mit den Punkten, oben ist Schluss; naechste Ziele stehen vorn', () => {
    const weeks = (n: number) => Array.from({ length: n }, (_, i) => week(1 + Math.floor(i / 12), (i % 12) + 1));
    expect(awards({ weeks: weeks(8) })).toMatchObject({ points: 400, rank: 1, toNext: 1100, rankProgress: 0 });
    const top = awards({ weeks: weeks(500) });
    expect(top).toMatchObject({ rank: awardData.ranks.length - 1, toNext: null, rankProgress: 1 });
    const near = closest(awards({ weeks: weeks(11) }), 3);
    expect(near).toHaveLength(3);
    expect(near[0]?.def.id).toBe('weeks');
    expect(near.every((b, i) => i === 0 || b.progress <= (near[i - 1]?.progress ?? 0))).toBe(true);
  });

  it('Der Plan reicht fuer die Stufen: Eine Woche bringt mehr als den ersten Rang nicht', () => {
    // 28 Uebungen, 2 Sprungeinheiten, volle Woche: ohne Steigerung unter 400 Punkten, damit der zweite Rang verdient ist
    const p = awardData.points;
    const exercises = plans[4].dayPlans.reduce((n, d) => n + d.rows.length, 0);
    const perWeek = exercises * p.exercise + 2 * p.jump + p.week;
    expect(perWeek).toBe(370);
    expect(perWeek).toBeLessThan(awardData.ranks[1]?.points ?? 0);
  });
});
