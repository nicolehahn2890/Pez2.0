// Backup als Text (Kopieren/Datei). Import prueft Form und Version, bevor etwas ueberschrieben wird.
import type { Game, JumpRecord, RimMark } from '../core/jump/types';
import { DAY_COUNTS, type CustomExercise, type Entry, type ExerciseNote, type Profile, type Week } from '../core/plan/types';
import { SCHEMA_VERSION, type StoredData } from './interface';
import { migrate } from './migrations';

export interface Backup extends StoredData {
  app: 'pez';
  schema: number;
  /** ISO-Datum des Exports. */
  date: string;
}

export function createBackup(data: StoredData, date: string): Backup {
  return { app: 'pez', schema: SCHEMA_VERSION, date, ...data };
}

export const serializeBackup = (backup: Backup): string => JSON.stringify(backup);

/** Fehlergruende fuer den Import; die Texte dazu stehen in src/i18n. */
export type BackupError = 'json' | 'app' | 'newer' | 'shape';
export type ParseResult = { ok: true; data: StoredData; date: string } | { ok: false; error: BackupError };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isInt = (v: unknown): v is number => Number.isInteger(v);
const isCount = (v: unknown) => isInt(v) && v >= 0;
const isBool = (v: unknown) => typeof v === 'boolean';
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isListOf = <T>(v: unknown, check: (x: unknown) => boolean): v is T[] => Array.isArray(v) && v.every(check);
/** Zyklus und Woche ab 1. */
const inWeek = (v: Obj) => isInt(v.cycle) && v.cycle >= 1 && isInt(v.week) && v.week >= 1;

const isProfile = (v: unknown) =>
  isObj(v) &&
  DAY_COUNTS.includes(v.days as never) &&
  isListOf(v.equipment, isStr) &&
  isObj(v.increments) &&
  Object.values(v.increments).every((n) => n === null || (typeof n === 'number' && n > 0)) &&
  isStr(v.createdAt);

const isEntry = (v: unknown) =>
  isObj(v) &&
  inWeek(v) &&
  isCount(v.day) &&
  isStr(v.slotId) &&
  isStr(v.exerciseId) &&
  isStr(v.weight) &&
  isListOf(v.reps, (r) => r === null || isCount(r)) &&
  isInt(v.extraSets) &&
  isStr(v.category) &&
  isStr(v.repRange) &&
  isCount(v.baseSets) &&
  (v.once === undefined || isBool(v.once)) &&
  (v.baseExerciseId === undefined || isStr(v.baseExerciseId));

const isWeek = (v: unknown) => isObj(v) && inWeek(v) && DAY_COUNTS.includes(v.days as never) && (v.short === undefined || isListOf(v.short, isStr));
const isNote = (v: unknown) => isObj(v) && isStr(v.exerciseId) && isStr(v.note) && isStr(v.setting);
const isCustom = (v: unknown) => isObj(v) && isStr(v.id) && v.id.startsWith('custom_') && isStr(v.name) && isStr(v.category);
const isJump = (v: unknown) =>
  isObj(v) &&
  inWeek(v) &&
  (v.unit === 1 || v.unit === 2) &&
  ['full', 'half', 'replaced'].includes(v.mode as string) &&
  isDate(v.date) &&
  isObj(v.done) &&
  Object.values(v.done).every(isCount) &&
  isBool(v.finished) &&
  (v.chosen === undefined || isBool(v.chosen));
const isGame = (v: unknown) => isObj(v) && isDate(v.date) && isBool(v.planned);
const isRim = (v: unknown) => isObj(v) && inWeek(v) && isStr(v.id);

export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text.trim());
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObj(raw) || raw.app !== 'pez') return { ok: false, error: 'app' };
  if (!isInt(raw.schema) || raw.schema < 1) return { ok: false, error: 'shape' };
  if (raw.schema > SCHEMA_VERSION) return { ok: false, error: 'newer' };
  const { profile, entries, weeks, notes, custom, jumps, games, rim } = raw;
  if (
    !(profile === null || isProfile(profile)) ||
    !isListOf<Entry>(entries, isEntry) ||
    !isListOf<Week>(weeks, isWeek) ||
    !isListOf<ExerciseNote>(notes, isNote) ||
    !isListOf<CustomExercise>(custom, isCustom) ||
    !isListOf<JumpRecord>(jumps, isJump) ||
    !isListOf<Game>(games, isGame) ||
    !isListOf<RimMark>(rim, isRim)
  ) {
    return { ok: false, error: 'shape' };
  }
  const data = migrate({ profile: profile as Profile | null, entries, weeks, notes, custom, jumps, games, rim }, raw.schema);
  return { ok: true, data, date: isStr(raw.date) ? raw.date : '' };
}
