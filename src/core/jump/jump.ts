// Sprungteil: Phase und Uebungen einer Woche, halber Umfang, Fortschritt der Phase.
import type { JumpUnit } from '../plan/types';
import type { JumpData, JumpItem, JumpMode, JumpPhase, JumpRecord } from './types';

export const jumpKey = (r: { cycle: number; week: number; unit: JumpUnit }) => `${r.cycle}:${r.week}:${r.unit}`;

export function phaseOf(data: JumpData, week: number): { index: number; phase: JumpPhase } {
  const index = data.phases.findIndex((p) => week >= p.weeks[0] && week <= p.weeks[1]);
  const phase = data.phases[index];
  if (!phase) throw new Error(`Keine Sprungphase fuer Woche ${week}`);
  return { index, phase };
}

/** Uebungen einer Sprungeinheit. "half" halbiert die Saetze so, dass die Summe stimmt (Rest wandert weiter), mindestens 1. */
export function jumpItems(data: JumpData, week: number, unit: JumpUnit, mode: JumpMode): JumpItem[] {
  if (mode === 'replaced') return [];
  const { phase } = phaseOf(data, week);
  let rest = 0;
  return phase.units[`${unit}`].map((item) => {
    const exercise = data.exercises.find((e) => e.id === item.exercise);
    const planned = item.sets[week - phase.weeks[0]];
    if (!exercise || !planned) throw new Error(`Sprungdaten unvollstaendig: ${item.exercise}, Woche ${week}`);
    let sets = planned;
    if (mode === 'half') {
      const exact = planned / 2 + rest;
      sets = Math.max(1, Math.floor(exact));
      rest = exact - sets;
    }
    return { exercise, sets, reps: item.reps };
  });
}

/** Spruenge gesamt; "je Bein" zaehlt beide Beine. */
export const countJumps = (items: JumpItem[]) => items.reduce((sum, i) => sum + (i.exercise.jump ? i.sets * i.reps * (i.exercise.perLeg ? 2 : 1) : 0), 0);

/** Satz antippen: setzt den Stand auf diesen Satz, nochmal antippen nimmt ihn zurueck. */
export function tapSet(record: JumpRecord, items: JumpItem[], exerciseId: string, index: number): JumpRecord {
  const current = record.done[exerciseId] ?? 0;
  const done = { ...record.done, [exerciseId]: current === index + 1 ? index : index + 1 };
  return { ...record, done, finished: items.every((i) => (done[i.exercise.id] ?? 0) >= i.sets) };
}

export const jumpStarted = (r: JumpRecord | undefined) => !!r && (r.finished || Object.values(r.done).some((n) => n > 0));

export interface PhaseUnit {
  week: number;
  unit: JumpUnit;
  state: 'done' | 'replaced' | 'started' | 'open';
}

/** Alle Sprungeinheiten der Phase (2 je Woche) mit ihrem Stand. */
export function phaseUnits(data: JumpData, records: JumpRecord[], cycle: number, week: number): PhaseUnit[] {
  const [from, to] = phaseOf(data, week).phase.weeks;
  const out: PhaseUnit[] = [];
  for (let w = from; w <= to; w++) {
    for (const unit of [1, 2] as const) {
      const r = records.find((x) => x.cycle === cycle && x.week === w && x.unit === unit);
      out.push({ week: w, unit, state: !r ? 'open' : r.finished ? 'done' : r.mode === 'replaced' ? 'replaced' : jumpStarted(r) ? 'started' : 'open' });
    }
  }
  return out;
}

/** Prueft data/jump.json: Wochen lueckenlos, Uebungen vorhanden, Spruenge je Einheit im Rahmen, letzte Woche halb. */
export function validateJump(data: JumpData, cycleWeeks: number): string[] {
  const issues: string[] = [];
  const [min, max] = data.jumpsPerUnit;
  let next = 1;
  for (const p of data.phases) {
    if (p.weeks[0] !== next) issues.push(`${p.name}: beginnt in Woche ${p.weeks[0]} statt ${next}`);
    next = p.weeks[1] + 1;
  }
  if (next !== cycleWeeks + 1) issues.push(`Phasen enden in Woche ${next - 1} statt ${cycleWeeks}`);
  if (issues.length) return issues;
  for (const unit of [1, 2] as const) {
    for (let week = 1; week <= cycleWeeks; week++) {
      const n = countJumps(jumpItems(data, week, unit, 'full'));
      const at = `Woche ${week}, Einheit ${unit}: ${n} Spruenge`;
      if (week === cycleWeeks) {
        const before = countJumps(jumpItems(data, week - 1, unit, 'full'));
        if (n !== before / 2) issues.push(`${at}, nicht die Haelfte von ${before}`);
      } else if (n < min || n > max) issues.push(`${at} (${min}-${max})`);
    }
  }
  return issues;
}
