// Wie Basketball den Plan veraendert (Praxisregeln, docs/plan.md).
import type { JumpUnit, PlanDay } from '../plan/types';
import { addDays } from './dates';
import type { Game, JumpMode, JumpRecord } from './types';

/** Tage, die fuer "zweimal oder oefter gespielt" zaehlen (heute eingeschlossen). */
const WINDOW_DAYS = 7;
const REPLACE_FROM = 2;

export type AdviceReason = 'today' | 'yesterday' | 'often';

export interface JumpAdvice {
  mode: JumpMode;
  reason: AdviceReason | null;
  /** Spiele in den letzten 7 Tagen. */
  games: number;
}

const has = (games: Game[], date: string) => games.some((g) => g.date === date);

/**
 * Umfang des Sprungteils heute. Ein angekuendigter Termin zaehlt, bis er abgesagt wird: lieber einmal zu wenig springen.
 * week: Sprungeinheiten derselben Woche; ersetzt wird hoechstens eine davon, die zweite.
 */
export function jumpAdvice(games: Game[], today: string, unit: JumpUnit, week: Pick<JumpRecord, 'unit' | 'mode' | 'finished'>[]): JumpAdvice {
  const from = addDays(today, -(WINDOW_DAYS - 1));
  const count = games.filter((g) => g.date >= from && g.date <= today).length;
  const other = week.find((r) => r.unit !== unit);
  const isSecond = other?.finished ? true : other?.mode === 'replaced' ? false : unit === 2;
  if (count >= REPLACE_FROM && isSecond) return { mode: 'replaced', reason: 'often', games: count };
  if (has(games, today)) return { mode: 'half', reason: 'today', games: count };
  if (has(games, addDays(today, -1))) return { mode: 'half', reason: 'yesterday', games: count };
  return { mode: 'full', reason: null, games: count };
}

export interface DaySuggestion {
  index: number | null;
  /** Oberkoerper-Tag vorgezogen, weil Basketball ansteht. */
  because: 'today' | 'tomorrow' | null;
}

/** Naechster Trainingstag: der erste offene; steht heute oder morgen Basketball an, zuerst ein offener Tag ohne Spruenge. */
export function suggestDay(days: Pick<PlanDay, 'index' | 'jump'>[], open: (index: number) => boolean, games: Game[], today: string): DaySuggestion {
  const left = days.filter((d) => open(d.index));
  const first = left[0];
  if (!first) return { index: null, because: null };
  const because = has(games, addDays(today, 1)) ? 'tomorrow' : games.some((g) => g.date === today && g.planned) ? 'today' : null;
  const upper = left.find((d) => !d.jump);
  if (because && first.jump && upper) return { index: upper.index, because };
  return { index: first.index, because: null };
}

/** Juengster angekuendigter Termin, der vorbei und noch nicht bestaetigt ist. */
export function unconfirmed(games: Game[], today: string): Game | undefined {
  return games.filter((g) => g.planned && g.date < today).sort((a, b) => b.date.localeCompare(a.date))[0];
}

/** Tag antippen: eintragen oder wieder entfernen. Ab morgen ist es ein Plan, sonst gespielt. */
export function toggleGame(games: Game[], date: string, today: string): Game | null {
  return games.some((g) => g.date === date) ? null : { date, planned: date > today };
}
