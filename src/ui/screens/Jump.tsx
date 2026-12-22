import { phaseOf, phaseUnits } from '../../core/jump/jump';
import { jumpData, planData } from '../../core/plan/data';
import type { Position } from '../../core/progression/position';
import { rowState } from '../../core/progression/state';
import { slotTrend } from '../../core/progression/trend';
import { fmt, num, text } from '../../i18n';
import { AppHeader } from '../components/AppHeader';
import { Ball } from '../components/Ball';
import { Check } from '../components/Check';
import { tapRim } from '../state/actions';
import { categoryLabel, exerciseName, planFor, rowContext, type AppModel } from '../state/model';
import './Jump.css';

/** Schwere Beinuebung von Tag A, am besten eine Kniebeuge: Die Kraft dort ist die Grundlage fuer den Sprung. */
const STRENGTH_SLOT = 'legs_4-6_a';

/** Sprungkraft ohne Zentimeter: Phase, was am Korb klappt, Kraftzuwachs in der Beinuebung von Tag A. */
export function Jump({ model, pos }: { model: AppModel; pos: Position }) {
  const t = text.jump;
  const { index, phase } = phaseOf(jumpData, pos.week);
  const units = phaseUnits(jumpData, model.data.jumps, pos.cycle, pos.week);
  const count = (state: string) => units.filter((u) => u.state === state).length;
  const current = units.findIndex((u) => u.week >= pos.week && (u.state === 'open' || u.state === 'started'));

  const rim = model.data.rim;
  // "neu" steht nur bei der juengsten Marke, wenn sie nach der ersten Woche dazukam
  const newest = rim.reduce<(typeof rim)[number] | null>((a, m) => (!a || m.cycle > a.cycle || (m.cycle === a.cycle && m.week > a.week) ? m : a), null);
  const isNew = (m: (typeof rim)[number]) => !!newest && m.cycle === pos.cycle && m.week === newest.week && m.cycle === newest.cycle && (m.week > 1 || m.cycle > 1);

  const trend = slotTrend(model.index, planData.progression.cycleWeeks, { cycle: pos.cycle, slotId: STRENGTH_SLOT }, (id) => model.exercises.get(id)?.load ?? 'normal');
  const row = planFor(model, pos).dayPlans.flatMap((d) => d.rows).find((r) => r.slotId === STRENGTH_SLOT);
  // Ohne Zusatz in Klammern, damit der Zuwachs daneben passt: "Kniebeuge (Langhantel)" -> "Kniebeuge"
  const strengthId = trend ? trend.latest.exerciseId : row ? rowState(rowContext(model, pos), row, pos).exerciseId : '';
  const strengthName = exerciseName(model, strengthId).replace(/ \(.*\)$/, '');
  const gain = trend?.unit === 'kg' ? trend.gain : null;

  return (
    <main className="screen jump">
      <AppHeader context={t.context} />

      <section className="card phase-card" aria-labelledby="phase-title">
        <p className="next-label">{fmt(t.phase, { n: index + 1, total: jumpData.phases.length, week: pos.week })}</p>
        <h1 id="phase-title" className="phase-title">
          {phase.name}
        </h1>
        <p>{phase.text}</p>
        <ol className="phase-units">
          {units.map((u, i) => (
            <li key={i} className={`phase-unit ${u.state}${i === current ? ' current' : ''}`} aria-label={fmt(t.unitAria, { week: u.week, unit: u.unit, state: t.states[u.state] })}>
              {u.state === 'done' ? <Check size={13} /> : u.state === 'replaced' ? <Ball size={18} /> : i + 1}
            </li>
          ))}
        </ol>
        <p className="phase-count">
          {fmt(t.unitsDone, { done: count('done'), total: units.length })}
          {count('replaced') > 0 && fmt(t.unitsReplaced, { n: count('replaced') })}
        </p>
      </section>

      <section className="card rim-card" aria-labelledby="rim-title">
        <div className="row-between">
          <h2 id="rim-title" className="card-title">
            {t.rimTitle}
          </h2>
          <span className="rim-hint">{t.rimHint}</span>
        </div>
        <ul>
          {jumpData.rim.map(({ id, label }) => {
            const mark = rim.find((m) => m.id === id);
            return (
              <li key={id}>
                <button type="button" className="rim-row" aria-pressed={!!mark} onClick={() => tapRim(model, pos, id)}>
                  <span className="rim-dot">{mark && <Check />}</span>
                  {label}
                  {mark && isNew(mark) && <span className="rim-new">{fmt(t.rimNew, { week: mark.week })}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card strength-card" aria-labelledby="strength-title">
        <p className="next-label">{t.strength}</p>
        <div className="row-between">
          <h2 id="strength-title" className="card-title">
            {strengthName || categoryLabel(row?.category ?? '')}
          </h2>
          {gain !== null && trend?.since && (
            <span className={`pill pill-big ${gain > 0 ? 'status-w' : ''}`}>
              {gain > 0 ? fmt(t.strengthGain, { kg: num(gain), week: trend.since }) : gain === 0 ? fmt(t.strengthSame, { week: trend.since }) : `${num(gain).replace('-', '\u2212')} kg`}
            </span>
          )}
        </div>
        {gain === null && <p className="muted-ink">{strengthId ? t.strengthEmpty : t.strengthChoose}</p>}
      </section>
    </main>
  );
}
