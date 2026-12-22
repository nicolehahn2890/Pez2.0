import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { Entry, Profile } from '../core/plan/types';
import { createBackup, parseBackup, serializeBackup } from './backup';
import { DexieStorage } from './dexie';
import { emptyData, SCHEMA_VERSION, type StoredData } from './interface';
import { migrate, type Migration } from './migrations';

const profile: Profile = { days: 4, equipment: ['barbell', 'machine', 'bodyweight'], increments: { barbell: 5 }, createdAt: '2026-12-01' };

const entry = (week: number, slotId = 'legs_4-6_a', weight = '100'): Entry => ({
  cycle: 1,
  week,
  slotId,
  day: 0,
  exerciseId: 'back_squat_barbell',
  weight,
  reps: [6, null, 5],
  extraSets: 0,
  category: 'legs',
  repRange: '4-6',
  baseSets: 4,
});

const sample = (): StoredData => ({
  profile,
  entries: [entry(1), entry(2, 'legs_4-6_a', '102,5'), { ...entry(2, 'legs_6-10_a'), once: true, baseExerciseId: 'bulgarian_split_squat' }],
  weeks: [{ cycle: 1, week: 2, days: 3, short: ['A'] }],
  notes: [{ exerciseId: 'back_squat_barbell', note: 'Schuhe', setting: 'Stufe 4' }],
  custom: [{ id: 'custom_1', name: 'Schlitten', category: 'legs' }],
  jumps: [{ cycle: 1, week: 2, unit: 1, mode: 'half', date: '2026-12-10', done: { box_jump: 2 }, finished: false, chosen: true }],
  games: [
    { date: '2026-12-09', planned: false },
    { date: '2026-12-15', planned: true },
  ],
  rim: [{ id: 'net', cycle: 1, week: 2 }],
});

let store: DexieStorage | undefined;
const open = () => (store = new DexieStorage(`t${Math.random()}`));

afterEach(async () => {
  await store?.destroy();
  store = undefined;
});

describe('DexieStorage', () => {
  it('startet leer', async () => {
    expect(await open().loadAll()).toEqual(emptyData());
  });

  it('speichert und laedt alles; ein Datensatz je Schluessel', async () => {
    const s = open();
    const data = sample();
    await s.saveProfile(profile);
    for (const e of data.entries) await s.putEntry(e);
    await s.putEntry(entry(1, 'legs_4-6_a', '105'));
    for (const w of data.weeks) await s.putWeek(w);
    await s.putWeek({ cycle: 1, week: 2, days: 5 });
    for (const n of data.notes) await s.putNote(n);
    for (const c of data.custom) await s.putCustom(c);
    for (const j of data.jumps) await s.putJump({ ...j, finished: true });
    for (const j of data.jumps) await s.putJump(j);
    for (const g of data.games) await s.putGame({ ...g, planned: true });
    for (const g of data.games) await s.putGame(g);
    for (const r of data.rim) await s.putRim(r);
    const loaded = await s.loadAll();
    expect(loaded.entries.find((e) => e.week === 1)?.weight).toBe('105');
    expect(loaded.entries).toHaveLength(3);
    expect(loaded).toEqual({ ...data, entries: loaded.entries, weeks: [{ cycle: 1, week: 2, days: 5 }] });
  });

  it('loescht Notiz, eigene Uebung, Basketball-Tag und Korbmarke', async () => {
    const s = open();
    await s.replaceAll(sample());
    await s.deleteNote('back_squat_barbell');
    await s.deleteCustom('custom_1');
    await s.deleteGame('2026-12-15');
    await s.deleteRim('net');
    expect(await s.loadAll()).toMatchObject({ notes: [], custom: [], games: [{ date: '2026-12-09', planned: false }], rim: [] });
  });

  it('replaceAll legt vorher eine Sicherheitskopie ab', async () => {
    const s = open();
    expect(await s.lastSafetyCopy()).toBeNull();
    await s.replaceAll(sample());
    await s.replaceAll({ ...emptyData(), profile: { ...profile, days: 5 } });
    expect((await s.loadAll()).profile?.days).toBe(5);
    const copy = await s.lastSafetyCopy();
    expect(copy?.data.entries).toHaveLength(3);
    expect(copy?.data.jumps).toEqual(sample().jumps);
    expect(copy?.data.profile?.days).toBe(4);
  });
});

describe('Backup', () => {
  it('Rundreise: Export -> Import ergibt dieselben Daten, auch mit Leerraum um den Text', () => {
    const text = serializeBackup(createBackup(sample(), '2026-12-20'));
    expect(parseBackup(text)).toEqual({ ok: true, data: sample(), date: '2026-12-20' });
    expect(parseBackup(`\n  ${text}  \n`).ok).toBe(true);
  });

  it('erkennt kaputten Text, fremde Daten und neuere Versionen', () => {
    expect(parseBackup('kein json')).toEqual({ ok: false, error: 'json' });
    expect(parseBackup(JSON.stringify({ app: 'andere', v: 1, data: {} }))).toEqual({ ok: false, error: 'app' });
    expect(parseBackup(JSON.stringify({ ...createBackup(sample(), ''), schema: SCHEMA_VERSION + 1 }))).toEqual({ ok: false, error: 'newer' });
  });

  it.each([
    ['Eintrag unvollstaendig', { entries: [{ cycle: 1 }] }],
    ['Woche 0', { entries: [{ ...entry(1), week: 0 }] }],
    ['Wiederholungen als Text', { entries: [{ ...entry(1), reps: ['6'] }] }],
    ['6 Tage', { profile: { ...profile, days: 6 } }],
    ['Schrittweite als Text', { profile: { ...profile, increments: { barbell: '2.5' } } }],
    ['fremde Uebungs-ID', { custom: [{ id: 'x', name: 'a', category: 'legs' }] }],
    ['Kurzfassung falsch', { weeks: [{ cycle: 1, week: 2, days: 3, short: { A: 1 } }] }],
    ['Sprungeinheit 3', { jumps: [{ ...sample().jumps[0], unit: 3 }] }],
    ['Basketball ohne Datum', { games: [{ date: 'gestern', planned: false }] }],
    ['Korbmarken fehlen', { rim: undefined }],
  ])('lehnt falsche Form ab: %s', (_, patch) => {
    expect(parseBackup(JSON.stringify({ ...createBackup(sample(), '2026-12-20'), ...patch }))).toEqual({ ok: false, error: 'shape' });
  });
});

describe('Migrationen', () => {
  it('fuehrt Schritte der Reihe nach aus und lehnt neuere Daten ab', () => {
    const steps: Migration[] = [
      { from: 1, to: 2, run: (d) => ({ ...d, notes: [...d.notes, { exerciseId: 'a', note: 'v2', setting: '' }] }) },
      { from: 2, to: 3, run: (d) => ({ ...d, notes: d.notes.map((n) => ({ ...n, setting: 'v3' })) }) },
    ];
    expect(migrate(emptyData(), 1, steps, 3).notes).toEqual([{ exerciseId: 'a', note: 'v2', setting: 'v3' }]);
    expect(() => migrate(emptyData(), 4, steps, 3)).toThrow();
    expect(() => migrate(emptyData(), 1, [], 2)).toThrow();
    expect(migrate(sample(), SCHEMA_VERSION)).toEqual(sample());
  });
});
