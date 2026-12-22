import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PlanRow } from '../../core/plan/types';
import { fmt, text } from '../../i18n';
import type { AppModel, ExerciseInfo } from '../state/model';
import { store } from '../state/store';
import { Star } from './Star';

interface Props {
  id: string;
  label: string;
  model: AppModel;
  row: PlanRow;
  current: string;
  /** Leer = Auswahl entfernen. */
  onPick: (exerciseId: string) => void;
}

/**
 * Aufklappliste in der Uebungskarte, alle Uebungen der Muskelgruppe: passende zuerst (Empfehlungen oben, Fehlendes im
 * Studio unten), dann der Rest.
 */
export function ExercisePicker({ id, label, model, row, current, onPick }: Props) {
  const t = text.picker;
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  // Ganz zeigen, nicht halb unter der Reiterleiste oder dem Kopf
  useLayoutEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const usable = (e: ExerciseInfo) => e.equipment.every((q) => model.profile.equipment.includes(q));
  const groups = useMemo(() => {
    const has = (e: ExerciseInfo) => (e.equipment.every((q) => model.profile.equipment.includes(q)) ? 0 : 1);
    const list = [...model.exercises.values()].filter((e) => e.category === row.category).sort((a, b) => has(a) - has(b) || Number(b.star) - Number(a.star));
    const fits = (e: ExerciseInfo) => !row.focus || e.custom || e.focus.includes(row.focus);
    return [list.filter(fits), list.filter((e) => !fits(e))];
  }, [model, row]);

  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => (q ? g.filter((e) => e.name.toLowerCase().includes(q)) : g));

  const createCustom = () => {
    const name = customName.trim();
    if (!name) return;
    const exerciseId = `custom_${Date.now().toString(36)}`;
    void store.putCustom({ id: exerciseId, name, category: row.category });
    onPick(exerciseId);
  };

  return (
    <div className="picker" id={id} role="group" aria-label={label} ref={ref}>
      <div className="picker-search">
        <input className="input" type="search" placeholder={t.search} aria-label={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="picker-scroll">
        {shown.map((group, i) =>
          group.length ? (
            <div key={i}>
              {row.focus && <h6 className="picker-group">{i ? t.other : fmt(t.fits, { focus: text.focus[row.focus] })}</h6>}
              <ul>
                {group.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="picker-option" aria-pressed={e.id === current} onClick={() => onPick(e.id)}>
                      <span>
                        {e.name}
                        {!usable(e) && <span className="picker-missing">{t.missing}</span>}
                      </span>
                      {e.star && <Star />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null,
        )}
        {!shown.some((g) => g.length) && <p className="picker-empty">{t.none}</p>}
      </div>
      <div className="picker-foot">
        {current && (
          <button type="button" className="btn-mini" onClick={() => onPick('')}>
            {t.clear}
          </button>
        )}
        <details>
          <summary>{t.custom}</summary>
          <div className="row">
            <input className="input" placeholder={t.customName} aria-label={t.customName} value={customName} onChange={(e) => setCustomName(e.target.value)} />
            <button type="button" className="btn btn-small" disabled={!customName.trim()} onClick={createCustom}>
              {t.customSave}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
}
