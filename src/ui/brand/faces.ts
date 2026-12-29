import bruellen from './gesichter/bruellen.webp';
import cool from './gesichter/cool.webp';
import frech from './gesichter/frech.webp';
import genervt from './gesichter/genervt.webp';
import gruebeln from './gesichter/gruebeln.webp';
import kuss from './gesichter/kuss.webp';
import lachen from './gesichter/lachen.webp';
import staunen from './gesichter/staunen.webp';
import verliebt from './gesichter/verliebt.webp';
import zwinkern from './gesichter/zwinkern.webp';

/** Gesichter des Fischs fuer gute Nachrichten. „weinen“ und „wuetend“ liegen als Bild bereit, passen aber zu keinem Erfolg. */
export const faces = { bruellen, cool, frech, genervt, gruebeln, kuss, lachen, staunen, verliebt, zwinkern };
export type Face = keyof typeof faces;

/** Welche Gesichter zu welchem Ergebnis passen; innerhalb einer Gruppe wird abgewechselt. */
export const moods: Record<'plain' | 'all' | 'most' | 'some' | 'none', Face[]> = {
  plain: ['zwinkern', 'frech', 'cool'],
  all: ['verliebt', 'bruellen', 'staunen', 'lachen'],
  most: ['cool', 'lachen', 'zwinkern'],
  some: ['zwinkern', 'kuss', 'frech'],
  none: ['gruebeln', 'genervt'],
};

/**
 * Gesicht zum Ergebnis: `improved` von `total` verglichenen Übungen gesteigert (`total` 0 = noch kein Vergleich).
 * `seed` (etwa aus Zyklus, Woche und Tag) wechselt innerhalb der Gruppe ab und bleibt für denselben Tag gleich.
 */
export function faceFor(improved: number, total: number, seed: number): Face {
  const mood = total <= 0 ? 'plain' : improved >= total ? 'all' : improved <= 0 ? 'none' : improved * 2 >= total ? 'most' : 'some';
  const pool = moods[mood];
  return pool[Math.abs(Math.trunc(seed)) % pool.length] ?? pool[0] ?? 'zwinkern';
}
