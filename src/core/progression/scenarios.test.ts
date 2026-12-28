// Ablaeufe ueber mehrere Wochen und Zyklen auf den echten Plaenen.
import { describe, expect, it } from 'vitest';
import { jumpItems } from '../jump/jump';
import type { JumpRecord } from '../jump/types';
import { exerciseData, jumpData, planData } from '../plan/data';
import type { Entry } from '../plan/types';
import { carryOver } from './cycle';
import { indexEntries } from './entries';
import { findPrevious } from './history';
import { applyExercise, createEntry, exerciseChange } from './inherit';
import { dayProgress, followingWeek, latestWeek } from './position';
import { autoExtraSets, suggestWeight } from './rules';
import { rowState, weekStats } from './state';
import { categoryOf, context, entry, plans, rowOf } from './testing';
import { pausedSlotsWithValues, weekDays } from './week';

const at = (cycle: number, week: number) => ({ cycle, week });
const SQUAT = 'legs_4-6_a';
const BS = 'back_squat_barbell';
const prevOf = (entries: Entry[], cycle: number, week: number, slotId: string) => {
  const p = rowState(context(entries), rowOf(slotId), at(cycle, week)).previous;
  return p ? { w: p.entry.weight, cycle: p.entry.cycle, week: p.entry.week, day: p.entry.day, orientation: p.orientation } : null;
};

describe('Vorwert: Vorwoche statt anderer Tag derselben Woche', () => {
  const EX = 'cable_crunch';
  const A = 'abs_8-12_a';
  const B = 'abs_8-12_b';
  const base = [
    entry(1, 12, A, EX, '19', [12, 12]),
    entry(1, 12, B, EX, '16', [12, 12]),
    entry(2, 1, A, EX, '20', [12, 12]),
    entry(2, 1, B, EX, '17', [10, 10]),
    entry(2, 2, A, EX, '21', [12, 12]),
  ];

  it('jede Zeile vergleicht mit sich selbst, auch nach einer ausgefallenen Woche', () => {
    expect(prevOf(base, 2, 2, B)).toMatchObject({ w: '17', cycle: 2, week: 1, day: 2 });
    expect(prevOf(base, 2, 2, A)).toMatchObject({ w: '20', week: 1, day: 0 });
    expect(prevOf(base, 2, 3, B)).toMatchObject({ w: '17', week: 1 });
    expect(rowState(context([...base, entry(2, 2, B, EX, '17', [10, 10])]), rowOf(B), at(2, 2)).status).toBe('s');
  });

  it('Woche 1 im neuen Zyklus: eigene Zeile aus dem Zyklus davor, ohne Vergleich', () => {
    expect(prevOf(base, 2, 1, B)).toMatchObject({ w: '16', cycle: 1, week: 12 });
    const st = rowState(context(base), rowOf(A), at(2, 1));
    expect(st).toMatchObject({ noCompare: true, status: null, increaseDue: false });
  });

  it('neue Zeile mit der Uebung: juengster Wert aus frueherer Woche', () => {
    const data = [...base, entry(2, 4, 'abs_8-12_c', EX, '', []), entry(2, 4, A, EX, '25', [12, 12])];
    expect(prevOf(data, 2, 4, 'abs_8-12_c')).toMatchObject({ w: '21', week: 2, day: 0 });
  });

  it('3-Tage-Woche dazwischen: gleiche Slot-ID ist dieselbe Zeile', () => {
    const data = [...base, entry(2, 5, B, EX, '18', [12, 12, 12], { days: 3 }), entry(2, 5, A, EX, '26', [12, 12], { days: 3 })];
    expect(prevOf(data, 2, 6, B)).toMatchObject({ w: '18', week: 5 });
    expect(prevOf(data, 2, 6, A)).toMatchObject({ w: '26', week: 5 });
  });

  it('anderer Bereich nur zur Orientierung, ohne Bewertung', () => {
    const PU = 'lat_pulldown_wide';
    const data = [entry(1, 2, 'back_6-10_a', PU, '80', [8, 8]), entry(1, 3, 'back_8-12_c', PU, '70', [10, 10])];
    expect(prevOf(data, 1, 3, 'back_8-12_c')).toMatchObject({ w: '80', orientation: true });
    expect(rowState(context(data), rowOf('back_8-12_c'), at(1, 3)).status).toBeNull();
  });

  it('Woche mit nur eingetipptem Gewicht verdeckt nicht den echten Vorwert', () => {
    const data = [entry(1, 2, SQUAT, BS, '100', [6, 6]), entry(1, 3, SQUAT, BS, '102,5', [])];
    expect(prevOf(data, 1, 4, SQUAT)).toMatchObject({ week: 2 });
  });

  it('ohne Uebung kein Vorwert', () => {
    expect(findPrevious(indexEntries([]), { cycle: 1, week: 2, slotId: 'x', exerciseId: '', repRange: '8-12' })).toBeNull();
  });
});

describe('Vorschlaege und Uebungswechsel', () => {
  const HS = 'hack_squat';
  const row = rowOf(SQUAT);
  const w1 = [entry(3, 1, SQUAT, BS, '100', [6, 6, 5])];
  const state = (data: Entry[], week: number) => rowState(context(data), row, at(3, week));
  const swapped = (week: number, once: boolean): Entry => ({ ...applyExercise(createEntry(row, { cycle: 3, week, day: 0 }, BS, 0), HS, once, BS), weight: '90', reps: [6] });

  it('der Plan gibt keine Uebung vor: ohne eigene Wahl bleibt jede Zeile leer', () => {
    expect(state([], 1)).toMatchObject({ exerciseId: '', inheritedExerciseId: undefined, previous: null, totalSets: 4, started: false, done: false, increaseDue: false });
    for (const days of [3, 4, 5] as const) for (const d of plans[days].dayPlans) for (const r of d.rows) expect(rowState(context([]), r, at(1, 1)).exerciseId, r.slotId).toBe('');
  });

  it('eine Wahl ohne Werte gilt in den naechsten Wochen und im naechsten Zyklus, eine entfernte nicht', () => {
    const chosen = [entry(3, 1, SQUAT, BS, '', [])];
    expect(state(chosen, 2)).toMatchObject({ exerciseId: BS, inheritedExerciseId: BS });
    expect(carryOver(chosen, 4, plans[4], categoryOf)[SQUAT]).toBe(BS);
    expect(state([...chosen, entry(3, 2, SQUAT, '', '', [])], 3).exerciseId).toBe('');
  });

  it('Woche 2 erbt, eine andere Wahl fragt nach', () => {
    expect(state(w1, 2).exerciseId).toBe(BS);
    expect(exerciseChange(undefined, 2, BS, HS)).toBe('ask');
    expect(exerciseChange(undefined, 1, BS, HS)).toBe('set');
    expect(exerciseChange(undefined, 4, undefined, HS)).toBe('set');
    expect(exerciseChange(swapped(2, false), 2, BS, HS)).toBe('unchanged');
    expect(exerciseChange(swapped(2, true), 2, BS, HS)).toBe('ask');
  });

  it('"nur diese Woche": danach wieder die feste Uebung mit ihrem Vorwert', () => {
    const st = state([...w1, swapped(2, true)], 3);
    expect(st.exerciseId).toBe(BS);
    expect(st.previous?.entry.week).toBe(1);
  });

  it('"ab jetzt": bleibt auch ueber ausgelassene Wochen', () => {
    expect(state([...w1, swapped(2, false)], 5).exerciseId).toBe(HS);
  });

  it('Leeren loescht die Werte, ein Wechsel behaelt sie', () => {
    const logged = entry(3, 2, SQUAT, BS, '110', [5]);
    expect(applyExercise(logged, '', false, BS)).toMatchObject({ exerciseId: '', weight: '', reps: [] });
    expect(applyExercise(logged, HS, false, BS)).toMatchObject({ weight: '110', reps: [5] });
  });

  it('naechster Zyklus uebernimmt die feste Uebung je Zeile, pro Tag nichts doppelt', () => {
    const data = [entry(1, 11, SQUAT, HS, '120', [6]), entry(1, 12, SQUAT, 'belt_squat', '90', [6], { once: true, baseExerciseId: HS }), entry(1, 12, 'back_8-12_c', 'pull_up', '', [8])];
    const carried = carryOver(data, 2, plans[4], categoryOf);
    expect(carried[SQUAT]).toBe(HS);
    expect(carried['back_8-12_c']).toBe('pull_up');
    for (const d of plans[4].dayPlans) {
      const used = d.rows.map((r) => carried[r.slotId]).filter(Boolean);
      expect(new Set(used).size).toBe(used.length);
    }
    expect(carryOver(data, 1, plans[4], categoryOf)).toEqual({});
  });
});

describe('Gewicht steigern', () => {
  const w1 = [entry(1, 1, SQUAT, BS, '100', [6, 6, 5, 5]), entry(1, 1, 'back_6-10_a', 'pull_up', '', [10, 9, 8, 8]), entry(1, 1, 'hams_8-12_a', 'leg_curl_lying', '45', [11, 12, 12])];
  const due = (data: Entry[], week: number, slot: string) => rowState(context(data), rowOf(slot), at(1, week)).increaseDue;

  it('Obergrenze im 1. Satz erreicht: Hinweis ab der naechsten Woche', () => {
    expect(due(w1, 2, SQUAT)).toBe(true);
    expect(due(w1, 2, 'hams_8-12_a')).toBe(false);
    expect(due(w1, 1, SQUAT)).toBe(false);
    expect(due(w1, 3, SQUAT)).toBe(false);
  });

  it('weg, sobald mehr Gewicht eingetragen oder die Uebung fertig ist', () => {
    expect(due([...w1, entry(1, 2, SQUAT, BS, '100', [])], 2, SQUAT)).toBe(true);
    expect(due([...w1, entry(1, 2, SQUAT, BS, '102,5', [])], 2, SQUAT)).toBe(false);
    expect(due([...w1, entry(1, 2, SQUAT, BS, '100', [6, 6, 6, 6])], 2, SQUAT)).toBe(false);
  });

  it('Klimmzug ohne Zusatzgewicht: Vorschlag Zusatzgewicht', () => {
    expect(due(w1, 2, 'back_6-10_a')).toBe(true);
    expect(suggestWeight('', 2.5, 'body')).toBe(2.5);
    expect(due([...w1, entry(1, 2, 'back_6-10_a', 'pull_up', '2,5', [])], 2, 'back_6-10_a')).toBe(false);
  });

  it('Halte-Uebungen und Uebungen ohne Gewicht bekommen keinen Hinweis', () => {
    expect(due([entry(1, 1, 'abs_8-12_a', 'plank', '', [60, 60])], 2, 'abs_8-12_a')).toBe(false);
    expect(due([entry(1, 1, 'shoulders_12-15_c', 'band_pull_apart', '', [15, 15])], 2, 'shoulders_12-15_c')).toBe(false);
  });

  it('assistiert ohne Hilfe: nichts mehr zu senken', () => {
    expect(due([entry(1, 1, 'back_6-10_a', 'assisted_pull_up_wide', '10', [10])], 2, 'back_6-10_a')).toBe(true);
    expect(due([entry(1, 1, 'back_6-10_a', 'assisted_pull_up_wide', '0', [10])], 2, 'back_6-10_a')).toBe(false);
  });

  it('Vorschlag mit Schrittweite je Ausstattung', () => {
    const inc = exerciseData.increments;
    expect(suggestWeight('100', inc.barbell ?? null)).toBe(102.5);
    expect(suggestWeight('20-22', inc.dumbbell ?? null)).toBe(23);
    expect(suggestWeight('60', inc.machine ?? null)).toBeNull();
    expect(suggestWeight('25', 2.5, 'assisted')).toBe(22.5);
    expect(suggestWeight('', 2.5)).toBeNull();
  });
});

describe('Zusatzsatz nach Stillstand', () => {
  const S = 'shoulders_12-15_b';
  const EX = 'lateral_raise_dumbbell';
  const flat = (weeks: number) => Array.from({ length: weeks }, (_, i) => entry(1, i + 1, S, EX, '12', [13, 13]));
  const auto = (data: Entry[], week: number) => autoExtraSets(indexEntries(data), planData.progression, () => 'normal', { cycle: 1, week, slotId: S });

  it('nach 3 Vergleichen ohne Steigerung, fruehestens Woche 5', () => {
    expect(auto(flat(3), 4)).toBe(0);
    expect(auto(flat(4), 5)).toBe(1);
  });

  it('eine Steigerung oder ein Uebungswechsel bricht die Serie', () => {
    expect(auto(flat(4).map((e) => (e.week === 3 ? { ...e, weight: '14' } : e)), 5)).toBe(0);
    expect(auto(flat(4).map((e) => (e.week === 2 ? { ...e, exerciseId: 'lateral_raise_cable' } : e)), 5)).toBe(0);
  });

  it('hoechstens 5 Saetze je Uebung; von Hand entfernbar', () => {
    const more = rowState(context([...flat(4), entry(1, 5, S, EX, '12', [], { extraSets: 3 })]), rowOf(S), at(1, 5));
    expect(more).toMatchObject({ autoExtra: 1, totalSets: 5 });
    const less = rowState(context([...flat(4), entry(1, 5, S, EX, '12', [], { extraSets: -1 })]), rowOf(S), at(1, 5));
    expect(less.totalSets).toBe(4);
  });

  it('Zusatzsaetze erben nur von der direkten Vorwoche', () => {
    const data = [entry(1, 1, S, EX, '12', [13, 13], { extraSets: 1 })];
    expect(rowState(context(data), rowOf(S), at(1, 2)).extraSets).toBe(1);
    expect(rowState(context(data), rowOf(S), at(1, 3)).extraSets).toBe(0);
  });

  it('ein abgewaehlter Satz gilt nur fuer diese Woche; einer bleibt immer', () => {
    const data = [entry(1, 1, S, EX, '12', [13, 13], { extraSets: -1 })];
    expect(rowState(context(data), rowOf(S), at(1, 1)).totalSets).toBe(rowOf(S).sets - 1);
    expect(rowState(context(data), rowOf(S), at(1, 2))).toMatchObject({ extraSets: 0, totalSets: rowOf(S).sets });
    expect(rowState(context([entry(1, 1, S, EX, '12', [], { extraSets: -9 })]), rowOf(S), at(1, 1)).totalSets).toBe(1);
  });
});

describe('Woche und Tag', () => {
  it('Wochenart: letzte festgelegte Woche davor, sonst Standard', () => {
    const weeks = [{ cycle: 1, week: 2, days: 3 as const }, { cycle: 1, week: 4, days: 5 as const }];
    expect([1, 2, 3, 4, 9].map((w) => weekDays(weeks, 1, w, 4))).toEqual([4, 3, 3, 5, 5]);
    expect(weekDays(weeks, 2, 1, 4)).toBe(4);
  });

  it('Rueckfrage nur, wenn Zeilen mit Werten wegfallen', () => {
    const data = [entry(1, 3, 'triceps_8-12_a', 'triceps_pushdown', '30', [10]), entry(1, 3, SQUAT, BS, '100', [6])];
    expect(pausedSlotsWithValues(data, 1, 3, plans[3])).toEqual(['triceps_8-12_a']);
    expect(pausedSlotsWithValues(data, 1, 3, plans[5])).toEqual([]);
  });

  it('Tagesstand zaehlt nur Kraft, fertig ist der Tag erst mit dem Sprungteil; Kurzfassung ohne die ausgelassenen Uebungen', () => {
    const day = plans[4].dayPlans[0];
    if (!day) throw new Error('Tag fehlt');
    const items = jumpItems(jumpData, 3, 1, 'full');
    const rec = (extra: Partial<JumpRecord>): JumpRecord => ({ cycle: 1, week: 3, unit: 1, mode: 'full', date: '2026-12-22', done: {}, finished: false, ...extra });
    const data = [entry(1, 3, SQUAT, BS, '100', [6, 6, 6, 6])];
    expect(dayProgress(context([]), day, at(1, 3), { items, record: undefined })).toEqual({ done: 0, total: 7, jump: true, complete: false, started: false });
    expect(dayProgress(context(data), day, at(1, 3), { items, record: rec({ done: { box_jump: 4 } }) })).toEqual({ done: 1, total: 7, jump: true, complete: false, started: true });
    expect(dayProgress(context([]), day, at(1, 3), { items, record: rec({ done: { box_jump: 4 } }) })).toMatchObject({ done: 0, started: true });
    const skipped = day.rows.filter((r) => !day.short.includes(r.slotId)).map((r) => r.slotId);
    expect(dayProgress(context(data, {}, skipped), day, at(1, 3), { items, record: undefined })).toEqual({ done: 1, total: 2, jump: true, complete: false, started: true });
    // Sprungteil vorzeitig beendet zaehlt als fertig, ohne Sprungteil (Basketball) zaehlt nur die Kraft
    const both = [...data, entry(1, 3, 'shoulders_12-15_a', 'lateral_raise_cable', '10', [15, 15, 15, 15])];
    const complete = (jump: { items: typeof items; record: JumpRecord | undefined }) => dayProgress(context(both, {}, skipped), day, at(1, 3), jump).complete;
    expect(complete({ items, record: rec({ done: { box_jump: 1 } }) })).toBe(false);
    expect(complete({ items, record: rec({ done: { box_jump: 1 }, finished: true }) })).toBe(true);
    expect(complete({ items: [], record: undefined })).toBe(true);
  });

  it('7 Kraftuebungen an jedem Tag, der Sprungteil kommt dazu', () => {
    for (const days of [3, 4, 5] as const) {
      const totals = plans[days].dayPlans.map((d) => dayProgress(context([]), d, at(1, 1), { items: d.jump ? jumpItems(jumpData, 1, d.jump, 'full') : [], record: undefined }).total);
      expect(totals).toEqual(Array(days).fill(7));
    }
  });

  it('nach Woche 12 beginnt der naechste Zyklus; Startwoche ist die juengste mit Werten oder Spruengen', () => {
    expect(followingWeek(planData.progression, at(1, 3))).toEqual(at(1, 4));
    expect(followingWeek(planData.progression, at(1, 12))).toEqual(at(2, 1));
    const index = indexEntries([entry(1, 5, SQUAT, BS, '100', [6]), entry(2, 1, SQUAT, BS, '', [])]);
    expect(latestWeek(index, [])).toEqual(at(1, 5));
    expect(latestWeek(index, [{ cycle: 1, week: 6, unit: 1, mode: 'full', date: '2026-12-22', done: { box_jump: 1 }, finished: false }])).toEqual(at(1, 6));
    expect(latestWeek(indexEntries([]), [])).toEqual(at(1, 1));
  });

  it('Wochenbilanz zaehlt nur Uebungen mit Vergleich', () => {
    const data = [entry(1, 1, SQUAT, BS, '100', [6]), entry(1, 1, 'hams_8-12_a', 'leg_curl_lying', '45', [12]), entry(1, 2, SQUAT, BS, '102,5', [5]), entry(1, 2, 'hams_8-12_a', 'leg_curl_lying', '45', [11])];
    expect(weekStats(context(data), plans[4].dayPlans, at(1, 2))).toEqual({ total: 2, improved: 1 });
    expect(weekStats(context(data), plans[4].dayPlans, at(1, 1))).toEqual({ total: 0, improved: 0 });
  });
});
