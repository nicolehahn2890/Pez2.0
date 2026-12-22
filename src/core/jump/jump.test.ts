import { describe, expect, it } from 'vitest';
import { jumpData, planData } from '../plan/data';
import { jumpAdvice, suggestDay, toggleGame, unconfirmed } from './basketball';
import { addDays, isoDate } from './dates';
import { countJumps, jumpItems, phaseOf, phaseUnits, tapSet, validateJump } from './jump';
import type { Game, JumpRecord } from './types';

const played = (...dates: string[]): Game[] => dates.map((date) => ({ date, planned: false }));
const planned = (...dates: string[]): Game[] => dates.map((date) => ({ date, planned: true }));
const record = (week: number, unit: 1 | 2, extra: Partial<JumpRecord> = {}): JumpRecord => ({ cycle: 1, week, unit, mode: 'full', date: '2026-12-01', done: {}, finished: false, ...extra });
const TODAY = '2026-12-22';

describe('Sprungdaten', () => {
  it('Phasen lueckenlos, 24 bis 40 Spruenge je Einheit, Woche 12 die Haelfte', () => {
    expect(validateJump(jumpData, planData.progression.cycleWeeks)).toEqual([]);
  });

  it('Phase 1, 2 und 3 in Woche 1-4, 5-8, 9-12', () => {
    expect([1, 4, 5, 8, 9, 12].map((w) => phaseOf(jumpData, w).index)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('Sprungteil', () => {
  it('halber Umfang: 16 statt 32 Spruenge', () => {
    const full = jumpItems(jumpData, 3, 1, 'full');
    const half = jumpItems(jumpData, 3, 1, 'half');
    expect([countJumps(full), countJumps(half)]).toEqual([32, 16]);
    expect(half.map((i) => i.sets)).toEqual([2, 2]);
  });

  it('halb ist in jeder Woche weniger als voll und nie leer', () => {
    for (let w = 1; w <= 12; w++) {
      for (const unit of [1, 2] as const) {
        const [full, half] = (['full', 'half'] as const).map((m) => jumpItems(jumpData, w, unit, m));
        if (!full || !half) throw new Error('fehlt');
        expect(half.every((i) => i.sets >= 1)).toBe(true);
        const ratio = countJumps(half) / countJumps(full);
        expect(ratio, `Woche ${w}, Einheit ${unit}`).toBeGreaterThanOrEqual(0.35);
        expect(ratio, `Woche ${w}, Einheit ${unit}`).toBeLessThanOrEqual(0.65);
      }
    }
  });

  it('ersetzt: keine Uebungen', () => {
    expect(jumpItems(jumpData, 3, 2, 'replaced')).toEqual([]);
  });

  it('einbeinig zaehlt beide Beine, leichte Kniebeugen zaehlen nicht als Spruenge', () => {
    // Woche 5, Einheit 2: Kniebeugen 3 x 4 (0), Anlauf 3 x 4 (12), einbeinig 2 x 3 je Bein (12)
    expect(countJumps(jumpItems(jumpData, 5, 2, 'full'))).toBe(24);
  });

  it('Saetze antippen, zuruecknehmen, alles geschafft', () => {
    const items = jumpItems(jumpData, 3, 1, 'half');
    let r = tapSet(record(3, 1), items, 'box_jump', 1);
    expect(r.done).toEqual({ box_jump: 2 });
    r = tapSet(r, items, 'box_jump', 1);
    expect(r.done).toEqual({ box_jump: 1 });
    r = tapSet(tapSet(r, items, 'box_jump', 1), items, 'standing_jump', 1);
    expect(r.finished).toBe(true);
    expect(tapSet(r, items, 'standing_jump', 1).finished).toBe(false);
  });

  it('Stand der Phase: 8 Einheiten in 4 Wochen', () => {
    const units = phaseUnits(jumpData, [record(5, 1, { finished: true }), record(5, 2, { mode: 'replaced' }), record(6, 1, { done: { broad_jump: 1 } }), record(4, 1, { finished: true })], 1, 7);
    expect(units.map((u) => u.state)).toEqual(['done', 'replaced', 'started', 'open', 'open', 'open', 'open', 'open']);
    expect(units[0]).toMatchObject({ week: 5, unit: 1 });
  });
});

describe('Basketball', () => {
  it('nicht gespielt: voll', () => {
    expect(jumpAdvice([], TODAY, 1, [])).toEqual({ mode: 'full', reason: null, games: 0 });
    expect(jumpAdvice(played('2026-12-20'), TODAY, 1, []).mode).toBe('full');
  });

  it('heute oder gestern gespielt: halb', () => {
    expect(jumpAdvice(played(TODAY), TODAY, 1, [])).toMatchObject({ mode: 'half', reason: 'today' });
    expect(jumpAdvice(played('2026-12-21'), TODAY, 1, [])).toMatchObject({ mode: 'half', reason: 'yesterday' });
    expect(jumpAdvice(planned(TODAY), TODAY, 1, [])).toMatchObject({ mode: 'half', reason: 'today' });
  });

  it('zweimal in den letzten 7 Tagen: der zweite Sprungteil der Woche entfaellt, der erste nicht', () => {
    const games = played('2026-12-16', '2026-12-19');
    expect(jumpAdvice(games, TODAY, 1, []).mode).toBe('full');
    expect(jumpAdvice(games, TODAY, 2, [record(3, 1, { finished: true })])).toEqual({ mode: 'replaced', reason: 'often', games: 2 });
    // acht Tage her zaehlt nicht mehr
    expect(jumpAdvice(played('2026-12-14', '2026-12-19'), TODAY, 2, []).mode).toBe('full');
  });

  it('Reihenfolge der Tage egal: hoechstens eine Einheit der Woche entfaellt', () => {
    const games = played('2026-12-16', '2026-12-19');
    // Tag C zuerst gemacht: dann ist Tag A der zweite Sprungteil
    expect(jumpAdvice(games, TODAY, 1, [record(3, 2, { finished: true })]).mode).toBe('replaced');
    // Tag C ist schon entfallen: Tag A bleibt
    expect(jumpAdvice(games, TODAY, 1, [record(3, 2, { mode: 'replaced' })]).mode).toBe('full');
  });

  it('kuenftige Termine zaehlen nicht fuer den Umfang', () => {
    expect(jumpAdvice(planned('2026-12-23', '2026-12-24'), TODAY, 2, []).mode).toBe('full');
  });

  it('morgen geplant: Oberkoerper-Tag vorschlagen, solange einer offen ist', () => {
    const days = [{ index: 0, jump: 1 as const }, { index: 1 }, { index: 2, jump: 2 as const }, { index: 3 }];
    const all = () => true;
    expect(suggestDay(days, all, [], TODAY)).toEqual({ index: 0, because: null });
    expect(suggestDay(days, all, planned('2026-12-23'), TODAY)).toEqual({ index: 1, because: 'tomorrow' });
    expect(suggestDay(days, (i) => i !== 1, planned('2026-12-23'), TODAY)).toEqual({ index: 3, because: 'tomorrow' });
    expect(suggestDay(days, (i) => i === 2, planned('2026-12-23'), TODAY)).toEqual({ index: 2, because: null });
    expect(suggestDay(days, all, planned(TODAY), TODAY)).toEqual({ index: 1, because: 'today' });
    // heute schon gespielt: kein Umstellen, der Sprungteil wird halb
    expect(suggestDay(days, all, played(TODAY), TODAY)).toEqual({ index: 0, because: null });
    expect(suggestDay(days, () => false, [], TODAY)).toEqual({ index: null, because: null });
  });

  it('eintragen, planen, zuruecknehmen, nachfragen', () => {
    expect(toggleGame([], TODAY, TODAY)).toEqual({ date: TODAY, planned: false });
    expect(toggleGame([], '2026-12-23', TODAY)).toEqual({ date: '2026-12-23', planned: true });
    expect(toggleGame(played(TODAY), TODAY, TODAY)).toBeNull();
    expect(unconfirmed(planned('2026-12-19', '2026-12-21', TODAY), TODAY)?.date).toBe('2026-12-21');
    expect(unconfirmed(played('2026-12-21'), TODAY)).toBeUndefined();
  });
});

describe('Kalendertage', () => {
  it('Ortszeit, Monats- und Sommerzeitwechsel', () => {
    expect(isoDate(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});
