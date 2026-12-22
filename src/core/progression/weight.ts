// Gewichtsangaben lesen und vergleichen. Eingaben sind Text: "40", "27,5" (Komma), Spanne "40-45".
// Eine Spanne zaehlt mit ihrem Mittelwert: "105-107" ist 106.
import type { LoadMode } from '../plan/types';

/** Zahlenwert einer Angabe; leer oder unlesbar -> null. */
export function parseWeight(w: string): number | null {
  const parts = w
    .trim()
    .replace(/,/g, '.')
    .split(/[-\u2013]/)
    .map((x) => parseFloat(x))
    .filter((n) => !Number.isNaN(n));
  if (!parts.length) return null;
  return (Math.min(...parts) + Math.max(...parts)) / 2;
}

/**
 * 1 = mehr Leistung, -1 = weniger, 0 = gleich oder unbekannt.
 * normal: leer oder 0 kg ist unbekannt. assisted: Gegengewicht, weniger ist mehr; 0 kg ist die Bestleistung.
 * body: Zusatzgewicht; ein leerer Vorwert heisst ohne Zusatzgewicht. Ein leeres Feld heute gilt nie als Abstieg.
 */
export function cmpWeight(current: string, previous: string, load: LoadMode = 'normal'): -1 | 0 | 1 {
  const c = parseWeight(current);
  const p = parseWeight(previous) ?? (load === 'body' ? 0 : null);
  if (c === null || p === null) return 0;
  if (load === 'normal' && (c <= 0 || p <= 0)) return 0;
  const diff = load === 'assisted' ? p - c : c - p;
  return Math.abs(diff) < 1e-9 ? 0 : diff > 0 ? 1 : -1;
}
