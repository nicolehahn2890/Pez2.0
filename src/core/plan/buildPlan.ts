// Wochenvorlage + Zeilen -> Tage in Trainingsreihenfolge. Reine Funktion.
import type { DaysPerWeek, Plan, PlanData, PlanDay, PlanRow } from './types';

const DAY_LETTERS = 'ABCDE';

export function buildPlan(data: PlanData, days: DaysPerWeek): Plan {
  const slotById = new Map(data.slots.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const dayPlans = data.weeks[`${days}`].days.map((day, index): PlanDay => {
    const rows = day.slots.map((ref): PlanRow => {
      const { id, sets } = typeof ref === 'string' ? { id: ref, sets: undefined } : ref;
      const slot = slotById.get(id);
      if (!slot) throw new Error(`${days} Tage: unbekannte Zeile ${id}`);
      if (seen.has(id)) throw new Error(`${days} Tage: Zeile ${id} doppelt in der Woche`);
      seen.add(id);
      return {
        slotId: id,
        category: slot.cat,
        repRange: slot.range,
        sets: sets ?? slot.sets,
        exercise: slot.exercise,
        ...(slot.focus && { focus: slot.focus }),
      };
    });
    return { index, letter: DAY_LETTERS[index] ?? '', name: day.name, rows, short: day.short, ...(day.jump && { jump: day.jump }) };
  });
  return { days, dayPlans };
}
