import { planData } from '../../core/plan/data';
import type { PlanDay, PlanRow } from '../../core/plan/types';
import type { Position } from '../../core/progression/position';
import { rowState, weekStats } from '../../core/progression/state';
import { fmt, text } from '../../i18n';
import { AppHeader } from '../components/AppHeader';
import { Arrow } from '../components/Arrow';
import { FishMoment } from '../components/FishMoment';
import { RestTimer } from '../components/RestTimer';
import { setShort } from '../state/actions';
import { dayMinutes, isShortDay, jumpOfDay, progressOf, rowContext, type AppModel } from '../state/model';
import { ExerciseCard } from './ExerciseCard';
import { JumpCard } from './JumpCard';
import './Workout.css';

interface Props {
  model: AppModel;
  pos: Position;
  day: PlanDay;
  today: string;
  restEndsAt: number | null;
  onRest: (endsAt: number | null) => void;
  onBack: () => void;
}

/** Ende einer Pause als Zeitstempel (ausserhalb der Komponente, damit das Rendern rein bleibt). */
const until = (seconds: number) => Date.now() + seconds * 1000;

/** Trainingstag: erst der Sprungteil, dann alle Kraftuebungen untereinander. */
export function DayView({ model, pos, day, today, restEndsAt, onRest, onBack }: Props) {
  const t = text.workout;
  const ctx = rowContext(model, pos);
  const jump = jumpOfDay(model, pos, day, today);
  const progress = progressOf(model, ctx, day, pos, today);
  const short = isShortDay(model, pos, day);
  const done = progress.total > 0 && progress.done === progress.total;
  const stats = weekStats(ctx, [day], pos);
  // In der Kurzfassung stehen ausgelassene Uebungen unten, bis doch etwas eingetragen ist
  const optional = (row: PlanRow) => {
    const st = rowState(ctx, row, pos);
    return st.skipped && !st.started;
  };
  const rest = day.rows.filter(optional);

  const card = (row: PlanRow) => <ExerciseCard key={row.slotId} model={model} ctx={ctx} pos={pos} day={day.index} row={row} today={today} onRest={(seconds) => onRest(until(seconds))} />;

  return (
    <main className="screen workout">
      <AppHeader context={fmt(t.context, { letter: day.letter, week: pos.week })} />
      <div className="row-between day-top">
        <button type="button" className="btn-quiet" onClick={onBack}>
          <Arrow dir="left" />
          {text.common.back}
        </button>
        <span className="count-pill" style={{ color: `var(--day-${day.letter.toLowerCase()})` }}>
          {progress.done}/{progress.total}
        </span>
      </div>
      <h1 className="screen-title">{day.name}</h1>

      <section className="day-time" aria-labelledby="day-time-label">
        <p className="row-between">
          <span id="day-time-label" className="field-label">
            {t.time}
          </span>
          <span className="muted">{fmt(t.timeEstimate, { min: dayMinutes(model, ctx, day, pos, today) })}</span>
        </p>
        <div className="segmented" role="group" aria-labelledby="day-time-label">
          <button type="button" className="btn btn-small" aria-pressed={!short} onClick={() => short && setShort(model, pos, day, false)}>
            {t.timeNormal}
          </button>
          <button type="button" className="btn btn-small" aria-pressed={short} onClick={() => !short && setShort(model, pos, day, true)}>
            {fmt(t.timeShort, { max: planData.shortMaxMinutes })}
          </button>
        </div>
      </section>

      {jump ? (
        <JumpCard model={model} pos={pos} jump={jump} today={today} onRest={(seconds) => onRest(until(seconds))} />
      ) : (
        <details className="details">
          <summary>{fmt(t.shoulderWarmup, { min: planData.timing.shoulderMinutes })}</summary>
          <ul>
            {planData.shoulderWarmup.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}

      <h2 className="section-title">{t.strength}</h2>
      <ol className="exercise-list">{day.rows.filter((r) => !rest.includes(r)).map(card)}</ol>

      {done && (
        <FishMoment title={t.dayDone}>
          {stats.total > 0 ? fmt(t.dayDoneImproved, { improved: stats.improved, total: stats.total }) : fmt(t.dayDoneText, { done: progress.done, total: progress.total })}
        </FishMoment>
      )}

      {rest.length > 0 && (
        <>
          <h2 className="section-title">{t.skippedTitle}</h2>
          <ol className="exercise-list">{rest.map(card)}</ol>
        </>
      )}
      {restEndsAt !== null && <RestTimer endsAt={restEndsAt} onChange={onRest} />}
    </main>
  );
}
