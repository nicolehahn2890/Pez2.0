// Alle Oberflaechen-Texte und Formatierung.
import { fromIso } from '../core/jump/dates';
import de from './de.json';

export const text = de;

/** Ersetzt {name}-Platzhalter: fmt('Woche {week}', { week: 3 }) -> 'Woche 3'. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/** Zahl deutsch: 27.5 -> "27,5". */
export const num = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Ganze Zahl mit Tausenderpunkt: 1500 -> "1.500". */
export const whole = (n: number) => Math.floor(n).toLocaleString('de-DE');

/** Wdh.-Bereich mit Halbgeviertstrich: "8-12" -> "8\u201312". */
export const range = (r: string) => r.replace('-', '\u2013');

/** Sekunden als Minuten:Sekunden: 90 -> "1:30". */
export const mmss = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const formatDate = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('de-DE', options);
  return (iso: string) => f.format(fromIso(iso));
};
/** "Mo" */
export const weekdayShort = formatDate({ weekday: 'short' });
/** "Montag" */
export const weekdayLong = formatDate({ weekday: 'long' });
/** "Montag, 21. Dezember" */
export const dayLong = formatDate({ weekday: 'long', day: 'numeric', month: 'long' });
/** "21.12.2026" */
export const dateShort = formatDate({ day: '2-digit', month: '2-digit', year: 'numeric' });
