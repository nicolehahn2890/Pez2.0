// Basketball eintragen und zaehlen. Es kommt zum Training dazu und kuerzt oder verschiebt nichts (docs/plan.md).
import type { Game } from './types';

/** Juengster angekuendigter Termin, der vorbei und noch nicht bestaetigt ist. */
export function unconfirmed(games: Game[], today: string): Game | undefined {
  return games.filter((g) => g.planned && g.date < today).sort((a, b) => b.date.localeCompare(a.date))[0];
}

/** Tag antippen: eintragen oder wieder entfernen. Ab morgen ist es ein Plan, sonst gespielt. */
export function toggleGame(games: Game[], date: string, today: string): Game | null {
  return games.some((g) => g.date === date) ? null : { date, planned: date > today };
}
