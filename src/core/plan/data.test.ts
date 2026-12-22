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
      sets: 106,
      minutes: [92, 85, 89, 85],
      muscles: { side: 14, rear: 12, lats: 15, upperBack: 16, abs: 14, quads: 11, chest: 10, biceps: 14, triceps: 13, front: 9, hams: 8, calves: 8 },
    });
    expect(week(3)).toMatchObject({ sets: 78, minutes: [92, 88, 89], muscles: { side: 13, rear: 11, lats: 12, upperBack: 15.5, abs: 11, quads: 8, chest: 8, hams: 4, calves: 3 } });
    expect(week(5)).toMatchObject({ sets: 123, minutes: [92, 85, 89, 78, 64], muscles: { side: 19.5, rear: 13, lats: 18, upperBack: 19, abs: 16, quads: 11, chest: 10, hams: 8, calves: 8 } });
  });

  it('meldet Verstoesse', () => {
    const plan = buildPlan(planData, 4);
    const [first, ...rest] = plan.dayPlans;
    if (!first) throw new Error('Tag fehlt');
    const broken = { ...plan, dayPlans: [{ ...first, rows: first.rows.map((r) => ({ ...r, sets: 6 })) }, ...rest] };
    const issues = validatePlan(planData, broken).join('\n');
    expect(issues).toContain('Saetze > 5');
    expect(issues).toContain('Min. (60-90)');
    const few = { ...plan, dayPlans: plan.dayPlans.map((d) => ({ ...d, rows: d.rows.map((r) => (r.focus === 'rear' ? { ...r, focus: 'lateral' as const } : r)) })) };
    expect(validatePlan(planData, few)).toEqual(expect.arrayContaining(['4 Tage: rear: 4 anteilige Saetze pro Woche (12-20)', '4 Tage: rear nur 0x pro Woche direkt trainiert']));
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
