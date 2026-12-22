// Kalendertage als "JJJJ-MM-TT" in Ortszeit (toISOString waere UTC und abends der falsche Tag).

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Mittags gerechnet, damit die Zeitumstellung keinen Tag verschiebt. */
export const fromIso = (iso: string) => new Date(`${iso}T12:00:00`);

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}
