// Punkte, Rang und Abzeichen, komplett aus den Eintraegen berechnet: Es gibt keinen eigenen Speicherstand, der von den
// Trainingswerten abweichen koennte. Korrigierte Werte zaehlen sofort richtig.
import type { Game, JumpRecord, RimMark } from '../jump/types';
import type { CategoryId } from '../plan/types';
import { filledReps } from '../progression/compare';
import type { RowState } from '../progression/state';
import { parseWeight } from '../progression/weight';
import type { AwardData, BadgeDef, BadgeId } from './types';

/** Ein Zyklus gilt als durchgezogen, wenn in so vielen seiner Wochen trainiert wurde (Urlaub und Krankheit passieren). */
const CYCLE_WEEKS_NEEDED = 10;

export interface AwardRow {
  category: CategoryId;
  state: RowState;
}

/** Eine Woche mit Eintraegen. */
export interface AwardWeek {
  cycle: number;
  week: number;
  rows: AwardRow[];
  /** Fertige Trainingstage und Tage der Woche laut Plan. */
  daysDone: number;
  days: number;
}

export interface AwardInput {
  /** Aufsteigend nach Zyklus und Woche. */
  weeks: AwardWeek[];
  jumps: JumpRecord[];
  games: Game[];
  rim: RimMark[];
  /** "Am Korb", leicht nach schwer. */
  rimOrder: string[];
}

export interface Badge {
  def: BadgeDef;
  value: number;
  /** Erreichte Stufen (0 = noch keine). */
  level: number;
  /** Naechstes Ziel; null, wenn alle Stufen geschafft sind. */
  next: number | null;
  /** Weg von 0 zum naechsten Ziel, 0 bis 1. */
  progress: number;
}

export interface Awards {
  points: number;
  rank: number;
  /** Punkte bis zum naechsten Rang; null auf dem hoechsten. */
  toNext: number | null;
  /** Weg vom jetzigen zum naechsten Rang, 0 bis 1. */
  rankProgress: number;
  badges: Badge[];
  /** Alles Erreichte als feste Kennung ("weeks:2", "rank:3"); der erste Rang ist geschenkt und fehlt. */
  earned: string[];
}

const improved = (st: RowState) => st.status === 'w' || st.status === 'r';

/** Punkte fuer Kraftuebungen: fertig eingetragen, und dazu, wenn gesteigert. */
export const rowPoints = (data: AwardData, states: RowState[]) =>
  states.reduce((sum, st) => sum + (st.done ? data.points.exercise + (improved(st) ? data.points.improved : 0) : 0), 0);

function values(data: AwardData, { weeks, jumps, games, rim, rimOrder }: AwardInput): Record<BadgeId, number> {
  const v = Object.fromEntries(data.badges.map((b) => [b.id, 0])) as Record<BadgeId, number>;
  const byId = new Map(data.badges.map((b) => [b.id, b]));
  const heaviest = [byId.get('plates'), byId.get('pullup')].filter((b) => !!b);
  const sets = data.badges.filter((b) => b.categories);
  const trained = new Map<number, number>();
  let run = 0;
  let last: AwardWeek | undefined;
  for (const week of weeks) {
    trained.set(week.cycle, (trained.get(week.cycle) ?? 0) + 1);
    v.sessions += week.daysDone;
    const full = week.days > 0 && week.daysDone >= week.days;
    const follows = !!last && (week.cycle === last.cycle ? week.week === last.week + 1 : week.cycle === last.cycle + 1 && week.week === 1);
    run = full ? (follows ? run : 0) + 1 : 0;
    if (full) v.weeks++;
    v.streak = Math.max(v.streak, run);
    last = week;
    for (const { category, state } of week.rows) {
      const reps = filledReps(state.reps);
      for (const b of sets) if (b.categories?.includes(category)) v[b.id] += reps.length;
      if (state.done && improved(state)) v.improved++;
      const kg = parseWeight(state.weight) ?? 0;
      // Hilfe an der Maschine ist kein bewegtes Gewicht, bei Zeit gibt es keine Wiederholungen
      if (state.load !== 'assisted' && !state.timed) v.tons += (kg * reps.reduce((a, r) => a + r, 0)) / 1000;
      // Hoechstgewicht nur aus fertigen Uebungen: Beim Tippen steht sonst kurz Falsches im Feld
      if (state.done) for (const b of heaviest) if (b.exercises?.includes(state.exerciseId)) v[b.id] = Math.max(v[b.id], kg);
    }
  }
  v.tons = Math.floor(v.tons);
  v.cycles = [...trained.values()].filter((n) => n >= CYCLE_WEEKS_NEEDED).length;
  v.jumps = jumps.filter((j) => j.finished).length;
  v.games = games.filter((g) => !g.planned).length;
  // Wer dunkt, erreicht auch den Ring: Es zaehlt die schwerste Marke
  v.rim = Math.max(0, ...rim.map((m) => rimOrder.indexOf(m.id) + 1));
  return v;
}

export function computeAwards(data: AwardData, input: AwardInput): Awards {
  const v = values(data, input);
  const p = data.points;
  const points = input.weeks.reduce((sum, w) => sum + rowPoints(data, w.rows.map((r) => r.state)), 0) + v.jumps * p.jump + v.games * p.game + v.weeks * p.week;
  const rank = data.ranks.reduce((best, r, i) => (points >= r.points ? i : best), 0);
  const from = data.ranks[rank]?.points ?? 0;
  const to = data.ranks[rank + 1]?.points ?? null;
  const badges = data.badges.map((def): Badge => {
    const value = v[def.id];
    const level = def.levels.filter((goal) => value >= goal).length;
    const next = def.levels[level] ?? null;
    return { def, value, level, next, progress: next === null ? 1 : value / next };
  });
  return {
    points,
    rank,
    toNext: to === null ? null : to - points,
    rankProgress: to === null ? 1 : (points - from) / (to - from),
    badges,
    earned: [...Array.from({ length: rank }, (_, i) => `rank:${i + 1}`), ...badges.flatMap((b) => Array.from({ length: b.level }, (_, i) => `${b.def.id}:${i + 1}`))],
  };
}

/** Die Abzeichen, deren naechste Stufe am naechsten ist. */
export const closest = (awards: Awards, count: number): Badge[] =>
  awards.badges
    .filter((b) => b.next !== null)
    .sort((a, b) => b.progress - a.progress)
    .slice(0, count);

/** Text zu einer Stufe (1-basiert): eigener Name, sonst das Ziel. */
export function levelText(def: BadgeDef, level: number, format: (n: number) => string = String): string {
  const goal = def.levels[level - 1] ?? 0;
  return def.labels?.[level - 1] ?? (goal === 1 && def.first ? def.first : def.goal.replace('{n}', format(goal)));
}

/** Prueft data/awards.json. */
export function validateAwards(data: AwardData, exerciseIds: ReadonlySet<string>, rimLabels: string[]): string[] {
  const issues: string[] = [];
  const rising = (list: number[]) => list.every((n, i) => i === 0 || n > (list[i - 1] ?? 0));
  if (data.ranks[0]?.points !== 0 || !rising(data.ranks.map((r) => r.points))) issues.push('Raenge muessen bei 0 beginnen und steigen');
  if (new Set(data.badges.map((b) => b.id)).size !== data.badges.length) issues.push('Abzeichen doppelt');
  for (const b of data.badges) {
    if (!b.levels.length || !rising(b.levels) || (b.levels[0] ?? 0) <= 0) issues.push(`${b.id}: Stufen muessen steigen`);
    if (!data.groups[b.group]) issues.push(`${b.id}: Gruppe ${b.group} fehlt`);
    if (b.labels && b.labels.length !== b.levels.length) issues.push(`${b.id}: Namen und Stufen passen nicht zusammen`);
    if (b.levels[0] === 1 && !b.first && !b.labels) issues.push(`${b.id}: Text fuer das Ziel 1 fehlt`);
    for (const id of b.exercises ?? []) if (!exerciseIds.has(id)) issues.push(`${b.id}: Uebung ${id} fehlt`);
  }
  const rim = data.badges.find((b) => b.id === 'rim');
  if (JSON.stringify(rim?.labels) !== JSON.stringify(rimLabels)) issues.push('rim: Stufen passen nicht zu "Am Korb" in data/jump.json');
  return issues;
}
