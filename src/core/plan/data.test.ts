import { describe, expect, it } from 'vitest';
import { buildPlan } from './buildPlan';
import { exerciseData, planData } from './data';
import { DAY_COUNTS } from './types';
import { exercisesForSlot, sessionMinutes, startMinutes, totalSets, validateLibrary, validatePlan, weeklyMuscles } from './validate';

describe('Trainingsplan (docs/plan.md)', () => {
  it.each(DAY_COUNTS)('%i Tage: haelt alle Regeln ein', (days) => {
    expect(validatePlan(planData, buildPlan(planData, days))).toEqual([]);
  });

  it('hat die freigegebenen Umfaenge', () => {
    const week = (days: 3 | 4 | 5) => {
      const plan = buildPlan(planData, days);
      return {
        sets: totalSets(plan),
        minutes: plan.dayPlans.map((d) => Math.round(sessionMinutes(d.rows, planData.timing, startMinutes(d, planData.timing)))),
        muscles: weeklyMuscles(planData, plan),
      };
    };
    expect(week(4)).toEqual({
      sets: 85,
      minutes: [87, 84, 84, 77],
      muscles: { shoulders: 22.5, back: 19, abs: 13, biceps: 12, triceps: 9, quads: 7, chest: 7, calves: 6, hams: 6 },
    });
    expect(week(3)).toMatchObject({ sets: 64, minutes: [88, 82, 87], muscles: { shoulders: 19, back: 14, abs: 10 } });
    expect(week(5)).toMatchObject({ sets: 102, minutes: [87, 81, 82, 77, 69], muscles: { shoulders: 29, back: 23, abs: 16 } });
  });

  it('meldet Verstoesse', () => {
    const plan = buildPlan(planData, 4);
    const [first, ...rest] = plan.dayPlans;
    if (!first) throw new Error('Tag fehlt');
    const broken = { ...plan, dayPlans: [{ ...first, rows: first.rows.map((r) => ({ ...r, sets: 6 })) }, ...rest] };
    const issues = validatePlan(planData, broken).join('\n');
    expect(issues).toContain('Saetze > 5');
    expect(issues).toContain('Min. (60-90)');
    const short = { ...plan, dayPlans: [{ ...first, rows: first.rows.slice(0, 6) }, ...rest] };
    expect(validatePlan(planData, short).join('\n')).toContain('6 Kraftuebungen (7-8)');
  });

  it('Zeilen, die es in mehreren Wochenarten gibt, sind dieselbe Zeile', () => {
    const ids = (days: 3 | 4 | 5) => buildPlan(planData, days).dayPlans.flatMap((d) => d.rows.map((r) => r.slotId));
    expect(ids(5)).toEqual(expect.arrayContaining(ids(4)));
    expect(ids(4)).toEqual(expect.arrayContaining(ids(3)));
  });
});

describe('Uebungsbibliothek', () => {
  it('passt zu Kategorien und Zeilen, ohne Hersteller und ohne die ausgeschlossenen Uebungen', () => {
    expect(validateLibrary(planData, exerciseData)).toEqual([]);
  });

  it('meldet Fehler', () => {
    const base = exerciseData.exercises[0];
    if (!base) throw new Error('leer');
    const issues = validateLibrary(planData, {
      ...exerciseData,
      exercises: [...exerciseData.exercises, { ...base, name: 'Hip Thrust (Technogym)' }, { ...base, id: 'neu', name: 'Neu', tip: 'Einfach machen.' }],
    }).join('\n');
    expect(issues).toContain('ID doppelt');
    expect(issues).toContain('hip.?thrust');
    expect(issues).toContain('technogym');
    expect(issues).toContain('Tipp nicht im Format');
  });

  it('klassisches Kreuzheben und Beinpresse werden nicht empfohlen', () => {
    for (const id of ['deadlift_barbell', 'leg_press_45', 'leg_press']) expect(exerciseData.exercises.find((e) => e.id === id)?.star, id).toBe(false);
  });

  it('Klimmzug zaehlt Zusatzgewicht, assistierte Klimmzuege Gegengewicht', () => {
    const load = (id: string) => exerciseData.exercises.find((e) => e.id === id)?.load;
    expect([load('pull_up'), load('assisted_pull_up_wide'), load('back_squat_barbell')]).toEqual(['body', 'assisted', 'normal']);
    expect(exercisesForSlot(exerciseData, { cat: 'back', focus: 'vertical' }).map((e) => e.id)).not.toContain('cable_row_close');
  });
});
