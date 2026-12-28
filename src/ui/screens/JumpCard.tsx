import { useState } from 'react';
import { jumpData } from '../../core/plan/data';
import { phaseOf } from '../../core/jump/jump';
import type { Position } from '../../core/progression/position';
import { fmt, mmss, text } from '../../i18n';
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

/** Sprungteil am Anfang von Tag A und C: immer voller Umfang (frueher gespeicherte halbe oder ersetzte Einheiten bleiben), Saetze zum Antippen, eine Pause, Abbruchregel. */
export function JumpCard({ model, pos, jump, today, onRest }: Props) {
  const t = text.jump;
  const [tip, setTip] = useState<string | null>(null);
  const { mode, items, record } = jump;
  const { cue } = phaseOf(jumpData, pos.week).phase;
  const choose = (next: DayJump['mode']) => setJumpMode(model, pos, jump, next, today);

  return (
    <section className="card jump-card" aria-labelledby="jump-title">
      <h4 id="jump-title" className="card-title">
        {t.title}
      </h4>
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
        {!record?.finished && mode === 'half' && (
          <button type="button" className="btn-quiet" onClick={() => choose('full')}>
            {t.more}
          </button>
        )}
        {mode === 'replaced' && (
          <button type="button" className="btn btn-small" onClick={() => choose('half')}>
            {t.anyway}
          </button>
        )}
      </div>
    </section>
  );
}
