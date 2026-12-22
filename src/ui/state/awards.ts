// Punkte, Rang und Abzeichen zum aktuellen Datenstand; je Datenstand nur einmal berechnet.
import { computeAwards, type Awards, type AwardWeek } from '../../core/awards/awards';
import { jumpStarted } from '../../core/jump/jump';
import { awardData, jumpData } from '../../core/plan/data';
import { hasValues } from '../../core/progression/entries';
import { isBefore, progressOfRows, type Position } from '../../core/progression/position';
import { rowState } from '../../core/progression/state';
import { jumpOfDay, planFor, rowContext, type AppModel } from './model';

const cache = new WeakMap<AppModel, { today: string; awards: Awards }>();

export function awardsOf(model: AppModel, today: string): Awards {
  const known = cache.get(model);
  if (known?.today === today) return known.awards;
  const { entries, jumps, games, rim } = model.data;
  const filled = entries.filter((e) => e.exerciseId && hasValues(e));
  const positions = new Map<string, Position>();
  for (const { cycle, week } of [...filled, ...jumps.filter(jumpStarted)]) positions.set(`${cycle}:${week}`, { cycle, week });

  const weeks = [...positions.values()]
    .sort((a, b) => (isBefore(a, b) ? -1 : 1))
    .map((pos): AwardWeek => {
      const plan = planFor(model, pos);
      const ctx = rowContext(model, pos);
      const days = plan.dayPlans.map((day) => {
        const jump = jumpOfDay(model, pos, day, today);
        const rows = day.rows.map((row) => ({ category: row.category, state: rowState(ctx, row, pos) }));
        return { rows, complete: progressOfRows(rows.map((r) => r.state), { items: jump?.items ?? [], record: jump?.record }).complete };
      });
      // Werte aus Zeilen, die in dieser Woche nicht (mehr) im Plan stehen, sind trotzdem trainiert
      const inPlan = new Set(plan.dayPlans.flatMap((d) => d.rows.map((r) => r.slotId)));
      const other = filled
        .filter((e) => e.cycle === pos.cycle && e.week === pos.week && !inPlan.has(e.slotId))
        .map((e) => ({ category: e.category, state: rowState(ctx, { slotId: e.slotId, category: e.category, repRange: e.repRange, sets: e.baseSets }, pos) }));
      return { ...pos, rows: [...days.flatMap((d) => d.rows), ...other], daysDone: days.filter((d) => d.complete).length, days: days.length };
    });

  const awards = computeAwards(awardData, { weeks, jumps, games, rim, rimOrder: jumpData.rim.map((r) => r.id) });
  cache.set(model, { today, awards });
  return awards;
}
