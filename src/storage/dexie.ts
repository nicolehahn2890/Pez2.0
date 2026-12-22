// IndexedDB-Speicher ueber Dexie. Eintraege, Wochen und Sprungeinheiten liegen unter einem Schluessel "key".
import Dexie, { type Table } from 'dexie';
import { jumpKey } from '../core/jump/jump';
import type { Game, JumpRecord, RimMark } from '../core/jump/types';
import type { CustomExercise, Entry, ExerciseNote, Profile, Week } from '../core/plan/types';
import { entryKey } from '../core/progression/entries';
import { SCHEMA_VERSION, type Storage, type StoredData } from './interface';
import { migrate } from './migrations';

type Keyed<T> = T & { key: string };
interface MetaRow {
  id: 'schema' | 'safety';
  version?: number;
  date?: string;
  data?: StoredData;
}

class PezDb extends Dexie {
  profile!: Table<Profile & { id: 'me' }, 'me'>;
  entries!: Table<Keyed<Entry>, string>;
  weeks!: Table<Keyed<Week>, string>;
  notes!: Table<ExerciseNote, string>;
  custom!: Table<CustomExercise, string>;
  jumps!: Table<Keyed<JumpRecord>, string>;
  games!: Table<Game, string>;
  rim!: Table<RimMark, string>;
  meta!: Table<MetaRow, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      profile: 'id',
      entries: 'key',
      weeks: 'key',
      notes: 'exerciseId',
      custom: 'id',
      jumps: 'key',
      games: 'date',
      rim: 'id',
      meta: 'id',
    });
  }
}

const keyedEntry = (e: Entry) => ({ ...e, key: entryKey(e.cycle, e.week, e.slotId) });
const keyedWeek = (w: Week) => ({ ...w, key: `${w.cycle}:${w.week}` });
const keyedJump = (r: JumpRecord) => ({ ...r, key: jumpKey(r) });
/** Zeile ohne den Schluessel, der nur fuer die Datenbank dazukam. */
const without = <T extends object>(row: T, field: 'key' | 'id'): T => Object.fromEntries(Object.entries(row).filter(([name]) => name !== field)) as T;

export class DexieStorage implements Storage {
  private db: PezDb;

  constructor(name = 'pez') {
    this.db = new PezDb(name);
  }

  async loadAll(): Promise<StoredData> {
    const db = this.db;
    const [profile, entries, weeks, notes, custom, jumps, games, rim, schema] = await Promise.all([
      db.profile.get('me'),
      db.entries.toArray(),
      db.weeks.toArray(),
      db.notes.toArray(),
      db.custom.toArray(),
      db.jumps.toArray(),
      db.games.toArray(),
      db.rim.toArray(),
      db.meta.get('schema'),
    ]);
    const data: StoredData = {
      profile: profile ? without<Profile>(profile, 'id') : null,
      entries: entries.map((e) => without<Entry>(e, 'key')),
      weeks: weeks.map((w) => without<Week>(w, 'key')),
      notes,
      custom,
      jumps: jumps.map((r) => without<JumpRecord>(r, 'key')),
      games,
      rim,
    };
    const version = schema?.version ?? SCHEMA_VERSION;
    if (version === SCHEMA_VERSION) {
      if (!schema) await db.meta.put({ id: 'schema', version: SCHEMA_VERSION });
      return data;
    }
    const migrated = migrate(data, version);
    await this.writeAll(migrated, data);
    return migrated;
  }

  async saveProfile(profile: Profile): Promise<void> {
    await this.db.profile.put({ ...profile, id: 'me' });
  }

  async putEntry(entry: Entry): Promise<void> {
    await this.db.entries.put(keyedEntry(entry));
  }

  async putWeek(week: Week): Promise<void> {
    await this.db.weeks.put(keyedWeek(week));
  }

  async putNote(note: ExerciseNote): Promise<void> {
    await this.db.notes.put(note);
  }

  async deleteNote(exerciseId: string): Promise<void> {
    await this.db.notes.delete(exerciseId);
  }

  async putCustom(exercise: CustomExercise): Promise<void> {
    await this.db.custom.put(exercise);
  }

  async deleteCustom(id: string): Promise<void> {
    await this.db.custom.delete(id);
  }

  async putJump(record: JumpRecord): Promise<void> {
    await this.db.jumps.put(keyedJump(record));
  }

  async putGame(game: Game): Promise<void> {
    await this.db.games.put(game);
  }

  async deleteGame(date: string): Promise<void> {
    await this.db.games.delete(date);
  }

  async putRim(mark: RimMark): Promise<void> {
    await this.db.rim.put(mark);
  }

  async deleteRim(id: string): Promise<void> {
    await this.db.rim.delete(id);
  }

  async replaceAll(data: StoredData): Promise<void> {
    await this.writeAll(data, await this.loadAll());
  }

  async lastSafetyCopy(): Promise<{ date: string; data: StoredData } | null> {
    const row = await this.db.meta.get('safety');
    return row?.date && row.data ? { date: row.date, data: row.data } : null;
  }

  /** Schreibt alles in einer Transaktion; der alte Stand wird vorher als Sicherheitskopie abgelegt. */
  private async writeAll(data: StoredData, previous: StoredData): Promise<void> {
    const db = this.db;
    await db.transaction('rw', db.tables, async () => {
      await db.meta.put({ id: 'safety', date: new Date().toISOString(), data: previous });
      await Promise.all(db.tables.filter((t) => t.name !== 'meta').map((t) => t.clear()));
      if (data.profile) await db.profile.put({ ...data.profile, id: 'me' });
      await db.entries.bulkPut(data.entries.map(keyedEntry));
      await db.weeks.bulkPut(data.weeks.map(keyedWeek));
      await db.notes.bulkPut(data.notes);
      await db.custom.bulkPut(data.custom);
      await db.jumps.bulkPut(data.jumps.map(keyedJump));
      await db.games.bulkPut(data.games);
      await db.rim.bulkPut(data.rim);
      await db.meta.put({ id: 'schema', version: SCHEMA_VERSION });
    });
  }

  /** Nur fuer Tests: Datenbank schliessen und loeschen. */
  async destroy(): Promise<void> {
    this.db.close();
    await Dexie.delete(this.db.name);
  }
}
