// App-Zustand: gespeicherte Daten im Speicher halten, Aenderungen sofort anzeigen und im Hintergrund
// speichern. Schlaegt das Speichern fehl, zeigt die Oberflaeche einen Hinweis (saveError).
import { useSyncExternalStore } from 'react';
import { jumpKey } from '../../core/jump/jump';
import type { Game, JumpRecord, RimMark } from '../../core/jump/types';
import type { CustomExercise, Entry, ExerciseNote, Profile, Week } from '../../core/plan/types';
import { entryKey } from '../../core/progression/entries';
import { DexieStorage } from '../../storage/dexie';
import { emptyData, type Storage, type StoredData } from '../../storage/interface';
import { buildModel, type AppModel } from './model';

export interface AppState {
  status: 'loading' | 'ready' | 'error';
  data: StoredData;
  model: AppModel | null;
  saveError: boolean;
}

/** Ersetzt das Element mit demselben Schluessel oder haengt es an. */
const upsert = <T>(list: T[], item: T, key: (x: T) => string): T[] => [...list.filter((x) => key(x) !== key(item)), item];

export class AppStore {
  private state: AppState = { status: 'loading', data: emptyData(), model: null, saveError: false };
  private listeners = new Set<() => void>();

  constructor(private storage: Storage) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getState = () => this.state;

  async init(): Promise<void> {
    try {
      this.set(await this.storage.loadAll());
    } catch {
      this.update({ status: 'error' });
    }
  }

  saveProfile(profile: Profile) {
    return this.change({ profile }, () => this.storage.saveProfile(profile));
  }

  putEntry(entry: Entry) {
    const entries = upsert(this.state.data.entries, entry, (e) => entryKey(e.cycle, e.week, e.slotId));
    return this.change({ entries }, () => this.storage.putEntry(entry));
  }

  putWeek(week: Week) {
    const weeks = upsert(this.state.data.weeks, week, (w) => `${w.cycle}:${w.week}`);
    return this.change({ weeks }, () => this.storage.putWeek(week));
  }

  putNote(note: ExerciseNote) {
    const empty = !note.note.trim() && !note.setting.trim();
    const notes = [...this.state.data.notes.filter((n) => n.exerciseId !== note.exerciseId), ...(empty ? [] : [note])];
    return this.change({ notes }, () => (empty ? this.storage.deleteNote(note.exerciseId) : this.storage.putNote(note)));
  }

  putCustom(exercise: CustomExercise) {
    return this.change({ custom: upsert(this.state.data.custom, exercise, (c) => c.id) }, () => this.storage.putCustom(exercise));
  }

  deleteCustom(id: string) {
    return this.change({ custom: this.state.data.custom.filter((c) => c.id !== id) }, () => this.storage.deleteCustom(id));
  }

  putJump(record: JumpRecord) {
    return this.change({ jumps: upsert(this.state.data.jumps, record, jumpKey) }, () => this.storage.putJump(record));
  }

  putGame(game: Game) {
    return this.change({ games: upsert(this.state.data.games, game, (g) => g.date) }, () => this.storage.putGame(game));
  }

  deleteGame(date: string) {
    return this.change({ games: this.state.data.games.filter((g) => g.date !== date) }, () => this.storage.deleteGame(date));
  }

  putRim(mark: RimMark) {
    return this.change({ rim: upsert(this.state.data.rim, mark, (m) => m.id) }, () => this.storage.putRim(mark));
  }

  deleteRim(id: string) {
    return this.change({ rim: this.state.data.rim.filter((m) => m.id !== id) }, () => this.storage.deleteRim(id));
  }

  replaceAll(data: StoredData) {
    return this.change(data, () => this.storage.replaceAll(data));
  }

  lastSafetyCopy() {
    return this.storage.lastSafetyCopy();
  }

  private async change(patch: Partial<StoredData>, persist: () => Promise<void>): Promise<void> {
    this.set({ ...this.state.data, ...patch });
    try {
      await persist();
      if (this.state.saveError) this.update({ saveError: false });
    } catch {
      this.update({ saveError: true });
    }
  }

  private set(data: StoredData) {
    this.update({ status: 'ready', data, model: data.profile ? buildModel(data, data.profile) : null });
  }

  private update(patch: Partial<AppState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }
}

export const store = new AppStore(new DexieStorage());

export function useAppState(): AppState {
  return useSyncExternalStore(store.subscribe, store.getState);
}
