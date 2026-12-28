// Sprungteil, Basketball und "Am Korb": Formen der Daten (data/jump.json) und der gespeicherten Eintraege.
import type { JumpUnit } from '../plan/types';

export interface JumpExerciseDef {
  id: string;
  name: string;
  tip: string;
  /** false: zaehlt nicht als Sprung (leichte Kniebeugen). */
  jump: boolean;
  /** Wiederholungen gelten je Bein. */
  perLeg: boolean;
  restSeconds: number;
}

export interface JumpItemDef {
  exercise: string;
  reps: number;
  /** Saetze je Woche der Phase (4 Werte). */
  sets: number[];
}

export interface JumpPhase {
  name: string;
  text: string;
  /** Kurzer Satz ueber dem Sprungteil: worauf es in dieser Phase ankommt. */
  cue: string;
  /** Erste und letzte Woche im Zyklus. */
  weeks: [number, number];
  units: Record<`${JumpUnit}`, JumpItemDef[]>;
}

export interface JumpData {
  schema: 1;
  /** Erlaubte Spruenge je Einheit [min, max]; die letzte Woche darf darunter liegen. */
  jumpsPerUnit: [number, number];
  warmup: string[];
  stopRule: string;
  exercises: JumpExerciseDef[];
  phases: JumpPhase[];
  /** "Am Korb", leicht nach schwer. */
  rim: { id: string; label: string }[];
}

/** Eine Uebung im heutigen Sprungteil. */
export interface JumpItem {
  exercise: JumpExerciseDef;
  sets: number;
  reps: number;
}

/**
 * full = alles. half und replaced vergibt die App nicht mehr (frueher: wegen Basketball gekuerzt oder entfallen);
 * gespeicherte Einheiten behalten sie.
 */
export type JumpMode = 'full' | 'half' | 'replaced';

/** Sprungeinheit unter dem Schluessel cycle:week:unit. */
export interface JumpRecord {
  cycle: number;
  week: number;
  unit: JumpUnit;
  mode: JumpMode;
  /** ISO-Datum des letzten Eintrags. */
  date: string;
  /** Geschaffte Saetze je Uebung. */
  done: Record<string, number>;
  /** Vor dem letzten Satz beendet (Spruenge wurden langsamer) oder alles geschafft. */
  finished: boolean;
  /** Umfang von Hand gewaehlt. */
  chosen?: boolean;
}

/** Basketball an einem Tag. planned = angekuendigt, noch nicht bestaetigt. */
export interface Game {
  /** ISO-Datum (JJJJ-MM-TT). */
  date: string;
  planned: boolean;
}

export interface RimMark {
  id: string;
  cycle: number;
  week: number;
}
