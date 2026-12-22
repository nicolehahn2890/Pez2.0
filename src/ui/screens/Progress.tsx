import { useState } from 'react';
import { planData } from '../../core/plan/data';
import type { Awards as AwardsData } from '../../core/awards/awards';
import type { Position } from '../../core/progression/position';
import { weekStats } from '../../core/progression/state';
import { slotTrend, type Trend } from '../../core/progression/trend';
import { fmt, num, range, text } from '../../i18n';
import { AppHeader } from '../components/AppHeader';
import { FishMoment } from '../components/FishMoment';
import { WeekSheet } from '../components/WeekSheet';
import { exerciseName, planFor, rowContext, type AppModel } from '../state/model';
import type { UiState } from '../state/ui';
import { Awards } from './Awards';
import './Progress.css';

interface Props {
  model: AppModel;
  pos: Position;
  awards: AwardsData;
  view: UiState['progressView'];
  onView: (view: UiState['progressView']) => void;
  onGoToWeek: (pos: Position) => void;
}

/** Verlauf je Plan-Zeile im gewaehlten Zyklus mit der zuletzt trainierten Uebung, oder die Erfolge. */
export function Progress({ model, pos, awards, view, onView, onGoToWeek }: Props) {
  const [picker, setPicker] = useState(false);
  return (
    <main className="screen">
      <AppHeader context={fmt(text.week.line, { ...pos, weeks: planData.progression.cycleWeeks })} onPick={() => setPicker(true)} />
      <h1 className="screen-title">{text.tabs.progress}</h1>
      <div className="segmented progress-view" role="group" aria-label={text.tabs.progress}>
        {(['lifts', 'awards'] as const).map((v) => (
          <button key={v} type="button" className="btn btn-small" aria-pressed={view === v} onClick={() => onView(v)}>
            {v === 'awards' ? text.awards.title : text.awards.lifts}
          </button>
        ))}
      </div>
      {view === 'awards' ? <Awards awards={awards} /> : <Lifts model={model} pos={pos} />}

      {picker && (
        <WeekSheet
          model={model}
          pos={pos}
          onClose={() => setPicker(false)}
          onPick={(p) => {
            setPicker(false);
            onGoToWeek(p);
          }}
        />
      )}
    </main>
  );
}

function Lifts({ model, pos }: { model: AppModel; pos: Position }) {
  const t = text.progress;
  const plan = planFor(model, pos);
  const ctx = rowContext(model, pos);
  const stats = weekStats(ctx, plan.dayPlans, pos);
  const days = plan.dayPlans
    .map((day) => ({ day, trends: day.rows.map((row) => slotTrend(model.index, planData.progression.cycleWeeks, { cycle: pos.cycle, slotId: row.slotId }, ctx.loadOf)).filter((x) => x !== null) }))
    .filter((d) => d.trends.length);

  return (
    <>
      {stats.total > 0 && <p className="note progress-balance">{fmt(t.week, { week: pos.week, improved: stats.improved, total: stats.total })}</p>}
      {days.length ? <p className="muted">{t.legend}</p> : <FishMoment title={fmt(t.context, { cycle: pos.cycle })}>{t.empty}</FishMoment>}

      {days.map(({ day, trends }) => (
        <section key={day.index} className="progress-day">
          <h2 className="progress-day-label" style={{ background: `var(--day-${day.letter.toLowerCase()})` }}>
            {day.letter}: {day.name}
          </h2>
          {trends.map((trend) => (
            <TrendCard key={trend.latest.slotId} model={model} trend={trend} week={pos.week} />
          ))}
        </section>
      ))}
    </>
  );
}

function TrendCard({ model, trend, week }: { model: AppModel; trend: Trend; week: number }) {
  const t = text.progress;
  const { latest, unit, points, gain } = trend;
  const ex = model.exercises.get(latest.exerciseId);
  const assisted = ex?.load === 'assisted' && unit === 'kg';
  const name = exerciseName(model, latest.exerciseId);
  const known = points.flatMap((p) => (p.value === null ? [] : [p.value]));
  const max = Math.max(...known, 1);
  const min = Math.min(...known, max);
  // Gegengewicht: weniger Hilfe = hoeherer Balken
  const height = (value: number) => Math.max(8, Math.round(((assisted ? max + min - value : value) / max) * 100));
  const gainText = assisted ? t.gainAssisted : unit === 'kg' ? t.gainKg : ex?.timed ? t.gainSeconds : t.gainReps;
  const label = unit === 'kg' ? text.workout.kg : ex?.timed ? 'Sek.' : 'Wdh.';

  return (
    <article className="card progress-card">
      <div className="row-between">
        <h3 className="progress-name">{name}</h3>
        {gain !== null && gain > 0 && <span className="pill status-w">{fmt(gainText, { n: num(Math.round(gain * 10) / 10) })}</span>}
      </div>
      {!ex?.timed && <p className="muted">{fmt(text.workout.reps, { range: range(latest.repRange) })}</p>}
      <div
        className="bars"
        role="img"
        aria-label={fmt(t.chart, {
          name,
          values: points.flatMap((p) => (p.value === null ? [] : [fmt(t.chartValue, { week: p.week, value: `${num(Math.round(p.value * 10) / 10)} ${label}` })])).join(', '),
        })}
      >
        {points.map((p) => (
          <span key={p.week} className="bar">
            {p.value !== null && <span className={`bar-fill${!p.same ? ' other' : p.week === week ? ' current' : ''}`} style={{ height: `${height(p.value)}%` }} />}
          </span>
        ))}
      </div>
    </article>
  );
}
