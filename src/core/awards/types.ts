// Punkte, Raenge und Abzeichen: Formen der Daten (data/awards.json).
import type { CategoryId } from '../plan/types';

export const BADGE_IDS = ['sessions', 'weeks', 'streak', 'cycles', 'improved', 'plates', 'pullup', 'tons', 'shoulders', 'back', 'abs', 'jumps', 'rim', 'games'] as const;
export type BadgeId = (typeof BADGE_IDS)[number];

export interface BadgeDef {
  id: BadgeId;
  group: string;
  name: string;
  /** Ziel einer Stufe mit {n}. */
  goal: string;
  /** Text, wenn das Ziel 1 ist. */
  first?: string;
  /** Ziele der Stufen, aufsteigend. */
  levels: number[];
  /** Eigene Namen der Stufen. */
  labels?: string[];
  /** Nur diese Uebungen zaehlen (hoechstes Gewicht). */
  exercises?: string[];
  /** Nur diese Muskelgruppen zaehlen (Saetze). */
  categories?: CategoryId[];
}

export interface AwardData {
  points: { exercise: number; improved: number; jump: number; game: number; week: number };
  ranks: { name: string; points: number }[];
  groups: Record<string, string>;
  badges: BadgeDef[];
}
