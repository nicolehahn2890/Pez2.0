// Prueft Plan und Uebungsbibliothek gegen data/plan.json: Dauer jeder Einheit, Saetze je Muskel und Einheit,
// Zeilen je Tag und je Kategorie, Haeufigkeit und Mindestvolumen der Prio-3-Muskeln, Wochenziele, Kurzfassung.
import type { CategoryDef, ExercisesData, Plan, PlanData, PlanDay, PlanRow, SlotDef, Timing } from './types';

type Counted = Pick<PlanRow, 'category' | 'focus' | 'sets'>;

/** Anteile je Muskel fuer eine Zeile (mit Schwerpunkt-Abweichung). */
export function musclesOf(categories: Record<string, CategoryDef>, row: Pick<PlanRow, 'category' | 'focus'>): Record<string, number> {
  const cat = categories[row.category];
  if (!cat) return {};
  return (row.focus && cat.focusMuscles?.[row.focus]) || cat.muscles;
}

function countMuscles(categories: Record<string, CategoryDef>, rows: readonly Counted[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of rows) for (const [muscle, share] of Object.entries(musclesOf(categories, row))) out[muscle] = (out[muscle] ?? 0) + row.sets * share;
  return out;
}

export const weeklyMuscles = (data: PlanData, plan: Plan) => countMuscles(data.categories, plan.dayPlans.flatMap((d) => d.rows));

export const totalSets = (plan: Plan) => plan.dayPlans.reduce((sum, d) => sum + d.rows.reduce((s, r) => s + r.sets, 0), 0);

/**
 * Dauer in Minuten (ungerundet): je Satz Satzdauer und Pause des Bereichs, je Uebung Aufwaermsaetze und Wechsel,
 * dazu der feste Anfangsteil (Sprung oder Schultern). Zeilen mit 0 Saetzen (Kurzfassung) zaehlen nicht.
 */
export function sessionMinutes(rows: readonly Pick<PlanRow, 'sets' | 'repRange'>[], timing: Timing, startMinutes: number): number {
  const seconds = rows.reduce(
    (sum, r) => (r.sets > 0 ? sum + r.sets * (timing.setSeconds + (timing.restSeconds[r.repRange] ?? 0)) + (timing.exerciseSeconds[r.repRange] ?? 0) : sum),
    0,
  );
  return startMinutes + seconds / 60;
}

export const startMinutes = (day: Pick<PlanDay, 'jump'>, timing: Timing) => (day.jump ? timing.jumpMinutes : timing.shoulderMinutes);

/** Fuer die Anzeige auf 5 Minuten gerundet: Genauer ist die Schaetzung nicht. */
export const roundMinutes = (minutes: number) => Math.max(5, Math.round(minutes / 5) * 5);

export function validatePlan(data: PlanData, plan: Plan): string[] {
  const { limits, categories, ranges, timing, targets } = data;
  const issues: string[] = [];
  const error = (message: string) => issues.push(`${plan.days} Tage: ${message}`);
  const frequency = new Map<string, Set<number>>();
  const names = new Set<string>();

  for (const day of plan.dayPlans) {
    const at = `Tag ${day.letter}`;
    if (names.has(day.name)) error(`${at}: Name doppelt`);
    names.add(day.name);

    const minutes = sessionMinutes(day.rows, timing, startMinutes(day, timing));
    const [min, max] = limits.sessionMinutes;
    if (minutes < min || minutes > max) error(`${at}: ${minutes.toFixed(1)} Min. (${min}-${max})`);
    const [fewest, most] = limits.exercisesPerSession;
    if (day.rows.length < fewest || day.rows.length > most) error(`${at}: ${day.rows.length} Kraftuebungen (${fewest}-${most})`);

    const perCategory = new Map<string, number>();
    for (const row of day.rows) {
      if (!categories[row.category]) error(`${at}: Kategorie ${row.category} fehlt`);
      if (!ranges.includes(row.repRange)) error(`${at}: Bereich ${row.repRange} unbekannt`);
      if (row.sets > limits.maxSetsPerSlot) error(`${row.slotId}: ${row.sets} Saetze > ${limits.maxSetsPerSlot}`);
      perCategory.set(row.category, (perCategory.get(row.category) ?? 0) + 1);
      frequency.set(row.category, (frequency.get(row.category) ?? new Set()).add(day.index));
    }
    for (const [cat, n] of perCategory) {
      const max = categories[cat]?.maxPerDay ?? 1;
      if (n > max) error(`${at}: ${cat} ${n}x > ${max}`);
    }
    for (const [muscle, value] of Object.entries(countMuscles(categories, day.rows))) {
      if (value > limits.maxFractionalSetsPerMusclePerSession) error(`${at}: ${muscle} ${value} anteilige Saetze je Einheit`);
    }

    const kept = day.rows.filter((r) => day.short.includes(r.slotId));
    if (kept.length !== day.short.length || !kept.length || kept.length >= day.rows.length) error(`${at}: Kurzfassung passt nicht zum Tag`);
    const short = sessionMinutes(kept, timing, startMinutes(day, timing));
    if (roundMinutes(short) > data.shortMaxMinutes) error(`${at}: Kurzfassung ${short.toFixed(1)} Min. > ${data.shortMaxMinutes}`);
  }

  const jumps = plan.dayPlans.flatMap((d) => (d.jump ? [d.jump] : []));
  if (jumps.join() !== '1,2') error(`Sprungeinheiten ${jumps.join() || 'fehlen'}`);

  const weekly = weeklyMuscles(data, plan);
  for (const muscle of Object.keys(weekly)) if (!targets[muscle]) error(`${muscle}: kein Wochenziel`);
  for (const [muscle, [min, max]] of Object.entries(targets)) {
    const value = weekly[muscle] ?? 0;
    if (value < min || value > max) error(`${muscle}: ${value} anteilige Saetze pro Woche (${min}-${max})`);
  }
  for (const [id, cat] of Object.entries(categories)) {
    if (cat.priority !== 3) continue;
    const times = frequency.get(id)?.size ?? 0;
    if (times < limits.minFrequencyPrio3) error(`Prio 3 ${id} nur ${times}x pro Woche`);
    for (const [muscle, share] of Object.entries(cat.muscles)) {
      const value = weekly[muscle] ?? 0;
      if (share === 1 && value < limits.minWeeklySetsPrio3) error(`Prio 3 ${id}: ${muscle} ${value} < ${limits.minWeeklySetsPrio3}`);
    }
  }
  return issues;
}

/** Hersteller, Fremdnamen, Sonderzeichen und Uebungen, die ausdruecklich nicht in die App sollen. */
const FORBIDDEN = [
  /panatta|precor|technogym|hammer strength|life ?fitness|eleiko|rogue/i,
  /peach|rexy/i,
  /hip.?thrust|glute|kickback|frog|abdu[ck]tion|addu[ck]tion|curtsy|b-stance|pull-through|mehr po\b|\bpo (fest )?anspannen|den po\b|gesäß/i,
  /°/,
  /\p{Extended_Pictographic}/u,
];

/** Uebungen, die eine Zeile fuellen koennen (Kategorie und, falls gesetzt, Schwerpunkt). */
export const exercisesForSlot = (data: ExercisesData, slot: Pick<SlotDef, 'cat' | 'focus'>) =>
  data.exercises.filter((e) => e.category === slot.cat && (!slot.focus || e.focus.includes(slot.focus)));

export function validateLibrary(plan: PlanData, data: ExercisesData): string[] {
  const issues: string[] = [];
  for (const e of data.equipment) if (!(e in data.increments)) issues.push(`Schrittweite fuer ${e} fehlt`);
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const ex of data.exercises) {
    const at = `Uebung ${ex.id}`;
    if (!/^[a-z][a-z0-9_]*$/.test(ex.id)) issues.push(`${at}: ID nur a-z, 0-9, _`);
    if (ids.has(ex.id)) issues.push(`${at}: ID doppelt`);
    if (names.has(ex.name)) issues.push(`${at}: Name doppelt (${ex.name})`);
    ids.add(ex.id);
    names.add(ex.name);
    if (!plan.categories[ex.category]) issues.push(`${at}: Kategorie ${ex.category} unbekannt`);
    if (!ex.equipment.length || ex.equipment.some((q) => !data.equipment.includes(q))) issues.push(`${at}: Ausstattung ${ex.equipment.join()}`);
    if (!/^Einstellung: [^\n]+\nAusführung: [^\n]+$/.test(ex.tip)) issues.push(`${at}: Tipp nicht im Format "Einstellung: ...\\nAusführung: ..."`);
    for (const bad of FORBIDDEN) if (bad.test(ex.name) || bad.test(ex.tip) || bad.test(ex.id)) issues.push(`${at}: enthaelt ${String(bad)}`);
  }
  const slotIds = new Set<string>();
  for (const s of plan.slots) {
    if (slotIds.has(s.id)) issues.push(`Zeile ${s.id} doppelt`);
    slotIds.add(s.id);
    if (!new RegExp(`^${s.cat}_${s.range}_[a-z]$`).test(s.id)) issues.push(`Zeile ${s.id} passt nicht zu ${s.cat}/${s.range}`);
    const pool = exercisesForSlot(data, s);
    if (pool.length < 3) issues.push(`Zeile ${s.id}: nur ${pool.length} Uebungen zur Auswahl`);
    if (!pool.some((e) => e.star)) issues.push(`Zeile ${s.id}: keine empfohlene Uebung zur Auswahl`);
  }
  return issues;
}
