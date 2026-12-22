// Speicher-Schnittstelle; umgesetzt mit IndexedDB (dexie.ts). UI-Kleinkram (offene Ansicht) liegt in localStorage.
import type { Game, JumpRecord, RimMark } from '../core/jump/types';
import type { CustomExercise, Entry, ExerciseNote, Profile, Week } from '../core/plan/types';

/** Version der gespeicherten Daten; steigt nur mit einer Migration (migrations.ts). */
export const SCHEMA_VERSION = 1;

export interface StoredData {
  profile: Profile | null;
  entries: Entry[];
  weeks: Week[];
  notes: ExerciseNote[];
  custom: CustomExercise[];
  jumps: JumpRecord[];
  games: Game[];
  rim: RimMark[];
}

export function emptyData(): StoredData {
  return { profile: null, entries: [], weeks: [], notes: [], custom: [], jumps: [], games: [], rim: [] };
}

export interface Storage {
  loadAll(): Promise<StoredData>;
  saveProfile(profile: Profile): Promise<void>;
  putEntry(entry: Entry): Promise<void>;
  putWeek(week: Week): Promise<void>;
  putNote(note: ExerciseNote): Promise<void>;
  deleteNote(exerciseId: string): Promise<void>;
  putCustom(exercise: CustomExercise): Promise<void>;
  deleteCustom(id: string): Promise<void>;
  putJump(record: JumpRecord): Promise<void>;
  putGame(game: Game): Promise<void>;
  deleteGame(date: string): Promise<void>;
  putRim(mark: RimMark): Promise<void>;
  deleteRim(id: string): Promise<void>;
  /** Ersetzt alles (Backup-Import). Vorher wird eine Sicherheitskopie des alten Stands abgelegt. */
  replaceAll(data: StoredData): Promise<void>;
  /** Letzte Sicherheitskopie vor einem Import oder einer Migration, falls vorhanden. */
  lastSafetyCopy(): Promise<{ date: string; data: StoredData } | null>;
}
