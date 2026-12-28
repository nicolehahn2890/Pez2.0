import { useRef, useState } from 'react';
import { planData } from '../../core/plan/data';
import type { Entry, PlanRow } from '../../core/plan/types';
import { filledReps, repZone } from '../../core/progression/compare';
import { getEntry } from '../../core/progression/entries';
import { applyExercise, exerciseChange } from '../../core/progression/inherit';
import type { Position } from '../../core/progression/position';
import { suggestWeight } from '../../core/progression/rules';
import { rowState, type RowContext, type RowState } from '../../core/progression/state';
import { parseWeight } from '../../core/progression/weight';
import { fmt, mmss, num, range, text } from '../../i18n';
import { Check } from '../components/Check';
import { Chevron } from '../components/Chevron';
import { ExercisePicker } from '../components/ExercisePicker';
import { PlusMinus } from '../components/PlusMinus';
import { Sheet } from '../components/Sheet';
import { StatusPill } from '../components/StatusPill';
import { entryForEdit, saveEntry, withExtraSets, withReps } from '../state/actions';
import { exerciseName, incrementFor, muscleLabel, type AppModel } from '../state/model';
import { store } from '../state/store';

interface Props {
  model: AppModel;
  ctx: RowContext;
  pos: Position;
  day: number;
  row: PlanRow;
  today: string;
  /** Uebungsauswahl dieser Zeile ist aufgeklappt. */
  picking: boolean;
  onPicking: (open: boolean) => void;
  onRest: (seconds: number) => void;
}

const LETTERS = 'ABCDE';
const t = text.workout;

/**
 * Eine Zeile im Kraftteil: Der Plan gibt Muskelgruppe, Saetze und Wiederholungen vor, die Uebung waehlt man selbst.
 * Danach: ein Gewicht, je Satz die Wiederholungen, darunter Pause und alles Weitere zum Aufklappen.
 */
export function ExerciseCard({ model, ctx, pos, day, row, today, picking, onPicking, onRest }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const pickButton = useRef<HTMLButtonElement>(null);
  const removed = useRef<{ key: string; reps: (number | null)[] }>({ key: '', reps: [] });

  const st = rowState(ctx, row, pos);
  const ex = model.exercises.get(st.exerciseId);
  const chosen = !!st.exerciseId;
  const muscle = muscleLabel(row);
  const name = exerciseName(model, st.exerciseId);
  const prev = st.previous?.entry;
  const note = model.data.notes.find((n) => n.exerciseId === st.exerciseId);
  const panelId = `panel-${row.slotId}`;
  const pickerId = `picker-${row.slotId}`;
  const restSeconds = planData.timing.restSeconds[st.repRange] ?? 0;
  const suggested = st.increaseDue && prev ? suggestWeight(prev.weight, incrementFor(model, st.exerciseId), st.load) : null;

  const edit = (change: (e: Entry) => Entry) => saveEntry(model, change(entryForEdit(model, row, pos, day, st)), today);

  const changeSets = (delta: number) => {
    // Vom sichtbaren Stand aus: Auch ein Plan-Satz laesst sich abwaehlen, einer bleibt immer
    const total = Math.max(1, Math.min(planData.limits.maxSetsPerSlot, st.totalSets + delta));
    if (total === st.totalSets) return;
    // Der Wert eines abgewaehlten Satzes kommt mit Plus zurueck, solange die Karte offen ist (Schutz vor Vertippen)
    const key = `${pos.cycle}:${pos.week}:${st.exerciseId}`;
    if (removed.current.key !== key) removed.current = { key, reps: [] };
    const kept = removed.current.reps;
    edit((e) => {
      const next = withExtraSets(e, total - st.baseSets - st.autoExtra, total);
      if (delta < 0) {
        kept[total] = e.reps[total] ?? null;
        return next;
      }
      const back = kept[total - 1] ?? null;
      kept.length = Math.min(kept.length, total - 1);
      return back === null ? next : withReps(next, total - 1, back);
    });
  };

  const closePicker = () => {
    onPicking(false);
    pickButton.current?.focus({ preventScroll: true });
  };
  const pick = (next: string) => {
    closePicker();
    const decision = exerciseChange(getEntry(model.index, pos.cycle, pos.week, row.slotId), pos.week, st.inheritedExerciseId, next);
    if (decision === 'ask') setPending(next);
    else if (decision === 'set') edit((e) => applyExercise(e, next, false, st.inheritedExerciseId));
  };
  const confirm = (once: boolean) => {
    if (pending !== null) edit((e) => applyExercise(e, pending, once, st.inheritedExerciseId));
    setPending(null);
  };

  const saveNote = (patch: { note?: string; setting?: string }) => void store.putNote({ exerciseId: st.exerciseId, note: note?.note ?? '', setting: note?.setting ?? '', ...patch });

  const weightLabel = st.load === 'assisted' ? t.weightAssisted : st.load === 'body' ? t.weightAdded : t.weight;
  const placeholder = suggested !== null ? num(suggested) : prev?.weight.trim() || (st.load === 'assisted' ? t.kgAssisted : st.load === 'body' ? t.kgAdded : t.kg);
  // Einheit im Feld, solange sie neben der Zahl Platz hat (nicht bei Spannen wie 105-107 oder ab 5 Saetzen)
  const tight = st.totalSets > 4;
  const unit = !tight && /^[\d.,]{1,5}$/.test(st.weight.trim() || placeholder);

  return (
    <li className={`exercise-card${st.skipped && !st.started ? ' optional' : ''}`}>
      <div className="exercise-head">
        <h5 className="exercise-group">{muscle}</h5>
        <span className="exercise-badges">
          {st.once && <span className="pill pill-dashed">{t.once}</span>}
          {st.status ? (
            <StatusPill status={st.status} load={st.load} timed={st.timed} />
          ) : (
            st.increaseDue && <span className="pill status-s">{st.load === 'assisted' ? t.increaseAssisted : t.increase}</span>
          )}
          {st.done && (
            <span className="done-dot">
              <Check />
            </span>
          )}
        </span>
      </div>
      <div onKeyDown={(e) => picking && e.key === 'Escape' && closePicker()}>
        <button
          type="button"
          ref={pickButton}
          className={`exercise-pick${chosen ? '' : ' empty'}`}
          aria-expanded={picking}
          aria-controls={picking ? pickerId : undefined}
          aria-label={chosen ? fmt(t.swapAria, { name }) : fmt(t.chooseAria, { group: muscle })}
          onClick={() => onPicking(!picking)}
        >
          {chosen ? name : t.choose}
          <Chevron open={picking} />
        </button>
        {picking && <ExercisePicker id={pickerId} label={fmt(t.chooseAria, { group: muscle })} model={model} row={row} current={st.exerciseId} onPick={pick} />}
      </div>
      <p className="exercise-meta">
        {[st.totalSets === 1 ? t.set : fmt(t.sets, { sets: st.totalSets }), st.timed ? t.hold : fmt(t.reps, { range: range(st.repRange) }), lastText(st)].filter(Boolean).join(', ')}
        {st.increaseDue && <strong className="exercise-suggest">{suggestText(st, suggested)}</strong>}
      </p>

      {chosen && (
        <>
          <div className="exercise-fields" role="group" aria-label={name}>
            {!st.timed && (
              <div className={`weight-box${unit ? ' unit' : ''}${tight ? ' tight' : ''}`}>
                <input
                  className="input field-weight"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={weightLabel}
                  placeholder={placeholder}
                  value={st.weight}
                  onChange={(e) => edit((x) => ({ ...x, weight: e.target.value }))}
                />
                {unit && (
                  <span className="weight-unit" aria-hidden="true">
                    {t.kg}
                  </span>
                )}
              </div>
            )}
            {Array.from({ length: st.totalSets }, (_, i) => {
              const value = st.reps[i] ?? null;
              const zone = st.timed ? null : repZone(value, st.repRange);
              return (
                <input
                  key={i}
                  className={`input field-reps${zone ? ` rep-${zone}` : ''}`}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  aria-label={fmt(st.timed ? t.secondsField : t.repsField, { n: i + 1 })}
                  placeholder={st.previous?.orientation ? '' : `${prev?.reps[i] ?? ''}`}
                  value={value ?? ''}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    edit((x) => withReps(x, i, Number.isNaN(n) ? null : n));
                  }}
                />
              );
            })}
          </div>

          <div className="exercise-foot">
            <button type="button" className="btn btn-small" onClick={() => onRest(restSeconds)}>
              {fmt(t.restStart, { time: mmss(restSeconds) })}
            </button>
            <button type="button" className="exercise-more" aria-expanded={open} aria-controls={panelId} aria-label={fmt(t.detailsAria, { name })} onClick={() => setOpen(!open)}>
              {t.details}
              <Chevron open={open} />
            </button>
          </div>

          {open && (
            <div className="exercise-panel" id={panelId}>
              {ex?.tip && <p className="tip-text">{ex.tip}</p>}
              {st.load !== 'normal' && <p className="muted">{st.load === 'assisted' ? t.assistedHint : t.bodyHint}</p>}
              {st.autoExtra > 0 && <p className="muted">{fmt(t.autoSet, { weeks: planData.progression.stagnationComparisons })}</p>}
              {prev && (
                <p className="muted">
                  {fmt(t.source, { cycle: prev.cycle, week: prev.week, day: LETTERS[prev.day] ?? '', value: entryText(prev) })}
                  {st.previous?.orientation && ` ${fmt(t.orientation, { range: range(prev.repRange) })}`}
                </p>
              )}
              <div className="row sets-stepper">
                <button type="button" className="btn btn-icon" aria-label={t.removeSet} disabled={st.totalSets <= 1} onClick={() => changeSets(-1)}>
                  <PlusMinus sign="minus" />
                </button>
                <span className="field-label">{t.setsLabel}</span>
                <button type="button" className="btn btn-icon btn-add" aria-label={t.addSet} disabled={st.totalSets >= planData.limits.maxSetsPerSlot} onClick={() => changeSets(1)}>
                  <PlusMinus sign="plus" />
                </button>
              </div>
              <label className="field-label">
                {t.setting}
                <input className="input" placeholder={t.settingPlaceholder} value={note?.setting ?? ''} onChange={(e) => saveNote({ setting: e.target.value })} />
              </label>
              <label className="field-label">
                {t.note}
                <textarea className="textarea" rows={2} value={note?.note ?? ''} onChange={(e) => saveNote({ note: e.target.value })} />
              </label>
            </div>
          )}
        </>
      )}

      {pending !== null && (
        <Sheet title={text.change.title} onClose={() => setPending(null)}>
          <p className="sheet-text">{fmt(text.change.text, { next: exerciseName(model, pending), current: exerciseName(model, st.inheritedExerciseId ?? '') })}</p>
          <div className="stack">
            <button type="button" className="btn btn-block" onClick={() => confirm(true)}>
              {text.change.once}
            </button>
            <button type="button" className="btn btn-primary btn-block" onClick={() => confirm(false)}>
              {text.change.always}
            </button>
            <button type="button" className="btn-quiet" onClick={() => setPending(null)}>
              {text.common.cancel}
            </button>
          </div>
        </Sheet>
      )}
    </li>
  );
}

/** "zuletzt 100 kg", bei Koerpergewicht "zuletzt +5 kg", ohne Gewicht die Wiederholungen. */
function lastText(st: RowState): string {
  const prev = st.previous?.entry;
  if (!prev) return '';
  const weight = prev.weight.trim();
  if (weight && parseWeight(weight) !== null) return fmt(st.load === 'assisted' ? t.lastAssisted : st.load === 'body' ? t.lastAdded : t.last, { weight });
  if (st.load === 'body' && !st.timed) return t.lastFree;
  const reps = filledReps(prev.reps);
  return reps.length ? fmt(t.lastReps, { reps: reps.join('/') }) : '';
}

function suggestText(st: RowState, weight: number | null): string {
  if (weight === null) return st.load === 'assisted' ? t.suggestAssistedStep : t.suggestStep;
  return fmt(st.load === 'assisted' ? t.suggestAssisted : st.load === 'body' ? t.suggestAdded : t.suggest, { weight: num(weight) });
}

/** Vorwert wie eingetippt: "100 kg, 6/6/5/5". */
function entryText(e: Entry): string {
  const weight = e.weight.trim();
  return [weight && `${weight} ${t.kg}`, filledReps(e.reps).join('/')].filter(Boolean).join(', ');
}
