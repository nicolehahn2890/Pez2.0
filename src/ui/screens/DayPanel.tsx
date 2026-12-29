import { useState } from 'react';
import { rowPoints } from '../../core/awards/awards';
import { awardData, planData } from '../../core/plan/data';
import type { PlanDay, PlanRow } from '../../core/plan/types';
import type { Position } from '../../core/progression/position';
import { rowState, weekStats } from '../../core/progression/state';
import { fmt, text } from '../../i18n';
import { Chevron } from '../components/Chevron';
import { faceFor } from '../brand/faces';
import { FishMoment } from '../components/FishMoment';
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
  onRest: (endsAt: number) => void;
  onClose: () => void;
}

/** Ende einer Pause als Zeitstempel (ausserhalb der Komponente, damit das Rendern rein bleibt). */
const until = (seconds: number) => Date.now() + seconds * 1000;

/** Inhalt eines aufgeklappten Tages: erst der Sprungteil, dann je Zeile eine Muskelgruppe, die Uebung waehlt man selbst. */
export function DayPanel({ model, pos, day, today, onRest, onClose }: Props) {
  const t = text.workout;
  /** Zeile mit aufgeklappter Uebungsauswahl; hoechstens eine. */
  const [picking, setPicking] = useState<string | null>(null);
  const ctx = rowContext(model, pos);
  const jump = jumpOfDay(model, pos, day, today);
  const progress = progressOf(model, ctx, day, pos, today);
  const short = isShortDay(model, pos, day);
  const stats = weekStats(ctx, [day], pos);
  // In der Kurzfassung stehen ausgelassene Uebungen unten, bis doch etwas eingetragen ist
  const optional = (row: PlanRow) => {
    const st = rowState(ctx, row, pos);
    return st.skipped && !st.started;
  };
  const rest = day.rows.filter(optional);

  const points = rowPoints(awardData, day.rows.map((row) => rowState(ctx, row, pos))) + (jump?.record?.finished ? awardData.points.jump : 0);

  const card = (row: PlanRow) => (
    <ExerciseCard
      key={row.slotId}
      model={model}
      ctx={ctx}
      pos={pos}
      day={day.index}
      row={row}
      today={today}
      picking={picking === row.slotId}
      onPicking={(open) => setPicking(open ? row.slotId : null)}
      onRest={(seconds) => onRest(until(seconds))}
    />
  );

  return (
    <div className="day-panel" id={`day-panel-${day.index}`}>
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

      <h4 className="section-title">{t.strength}</h4>
      <ol className="exercise-list">{day.rows.filter((r) => !rest.includes(r)).map(card)}</ol>

      {progress.complete && (
        <FishMoment title={t.dayDone} level="h4" face={faceFor(stats.improved, stats.total, pos.cycle * 100 + pos.week * 10 + day.index)}>
          {stats.total > 0 ? fmt(t.dayDoneImproved, { improved: stats.improved, total: stats.total }) : fmt(t.dayDoneText, { done: progress.done, total: progress.total })} {fmt(text.awards.dayPoints, { n: points })}
        </FishMoment>
      )}

      {rest.length > 0 && (
        <>
          <h4 className="section-title">{t.skippedTitle}</h4>
          <ol className="exercise-list">{rest.map(card)}</ol>
        </>
      )}
      <button type="button" className="btn-quiet btn-block day-close" onClick={onClose}>
        {fmt(t.close, { letter: day.letter })}
        <Chevron open />
      </button>
    </div>
  );
}
