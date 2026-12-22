import { useState } from 'react';
import { jumpData } from '../../core/plan/data';
import { phaseOf } from '../../core/jump/jump';
import type { Position } from '../../core/progression/position';
import { fmt, mmss, text } from '../../i18n';
import { Ball } from '../components/Ball';
import { Check } from '../components/Check';
import { Chevron } from '../components/Chevron';
import { finishJump, setJumpMode, tapJump } from '../state/actions';
import type { AppModel, DayJump } from '../state/model';

interface Props {
  model: AppModel;
  pos: Position;
  jump: DayJump;
  today: string;
  onRest: (seconds: number) => void;
}

/** Sprungteil am Anfang von Tag A und C: Umfang nach Basketball, Saetze zum Antippen, eine Pause, Abbruchregel. */
export function JumpCard({ model, pos, jump, today, onRest }: Props) {
  const t = text.jump;
  const [tip, setTip] = useState<string | null>(null);
  const { mode, items, advice, record } = jump;
  const { cue } = phaseOf(jumpData, pos.week).phase;
  const badge = advice.reason === 'today' ? t.badgeToday : advice.reason === 'yesterday' ? t.badgeYesterday : advice.reason === 'often' ? fmt(t.badgeOften, { n: advice.games }) : null;
  const choose = (next: DayJump['mode']) => setJumpMode(model, pos, jump, next, today);
  // Zurueck zum Rat der App, wenn von Hand mehr gewaehlt wurde
  const undo = record?.chosen && advice.mode !== mode ? advice.mode : null;

  return (
    <section className="card jump-card" aria-labelledby="jump-title">
      <div className="row-between">
        <h4 id="jump-title" className="card-title">
          {t.title}
        </h4>
        {badge && (
          <span className="pill pill-ball">
            <Ball size={14} />
            {badge}
          </span>
        )}
      </div>
      <p className="jump-line">{mode === 'replaced' ? t.replaced : `${fmt(jump.jumps < jump.fullJumps ? t.half : t.full, { n: jump.jumps, full: jump.fullJumps })} ${cue}`}</p>

      {items.length > 0 && (
        <details className="details jump-warmup">
          <summary>{t.warmup}</summary>
          <ul>
            {jumpData.warmup.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}

      {items.map(({ exercise, sets, reps }) => {
        const done = record?.done[exercise.id] ?? 0;
        const open = tip === exercise.id;
        return (
          <article key={exercise.id} className="jump-item">
            <button type="button" className="jump-name" aria-expanded={open} onClick={() => setTip(open ? null : exercise.id)}>
              <h5>{exercise.name}</h5>
              <span className="jump-sets">{fmt(exercise.perLeg ? t.perLeg : t.sets, { sets, reps })}</span>
              <Chevron open={open} />
            </button>
            {open && <p className="tip-text">{exercise.tip}</p>}
            <div className="jump-circles">
              {Array.from({ length: sets }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className="jump-circle"
                  aria-pressed={i < done}
                  aria-label={fmt(t.setAria, { name: exercise.name, n: i + 1 })}
                  onClick={() => tapJump(model, pos, jump, exercise.id, i, today)}
                >
                  {i < done ? <Check size={16} /> : i + 1}
                </button>
              ))}
            </div>
          </article>
        );
      })}

      {items.length > 0 && !record?.finished && <p className="jump-stop">{jumpData.stopRule}</p>}
      <div className="row jump-actions">
        {items.length > 0 &&
          (record?.finished ? (
            <>
              <span className="done-dot">
                <Check />
              </span>
              <strong>{t.finished}</strong>
              <button type="button" className="btn-quiet" onClick={() => finishJump(model, pos, jump, false, today)}>
                {t.reopen}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-small" onClick={() => onRest(Math.max(...items.map((i) => i.exercise.restSeconds)))}>
                {fmt(text.workout.restStart, { time: mmss(Math.max(...items.map((i) => i.exercise.restSeconds))) })}
              </button>
              <button type="button" className="btn btn-small" onClick={() => finishJump(model, pos, jump, true, today)}>
                {t.finish}
              </button>
            </>
          ))}
        {!record?.finished && mode === 'half' && !undo && (
          <button type="button" className="btn-quiet" onClick={() => choose('full')}>
            {t.more}
          </button>
        )}
        {mode === 'replaced' && (
          <button type="button" className="btn btn-small" onClick={() => choose('half')}>
            {t.anyway}
          </button>
        )}
        {!record?.finished && undo && (
          <button type="button" className="btn-quiet" onClick={() => choose(undo)}>
            {undo === 'replaced' ? t.skip : undo === 'half' ? t.less : t.more}
          </button>
        )}
      </div>
    </section>
  );
}
