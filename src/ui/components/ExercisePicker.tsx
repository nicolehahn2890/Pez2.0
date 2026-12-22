import { useMemo, useState } from 'react';
import type { PlanRow } from '../../core/plan/types';
import { fmt, text } from '../../i18n';
import { categoryLabel, type AppModel, type ExerciseInfo } from '../state/model';
import { store } from '../state/store';
import { Sheet } from './Sheet';
import { Star } from './Star';

interface Props {
  model: AppModel;
  row: PlanRow;
  current: string;
  /** Leer = Auswahl entfernen. */
  onPick: (exerciseId: string) => void;
  onClose: () => void;
}

/** Auswahl fuer eine Zeile, alle Uebungen ihrer Muskelgruppe: passende Uebungen zuerst (Empfehlungen oben, Fehlendes im Studio unten), dann der Rest. */
export function ExercisePicker({ model, row, current, onPick, onClose }: Props) {
  const t = text.picker;
  const [query, setQuery] = useState('');
  const [customName, setCustomName] = useState('');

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
    const id = `custom_${Date.now().toString(36)}`;
    void store.putCustom({ id, name, category: row.category });
    onPick(id);
  };

  return (
    <Sheet title={categoryLabel(row.category)} onClose={onClose}>
      <input className="input" type="search" placeholder={t.search} aria-label={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
      {shown.map((group, i) =>
        group.length ? (
          <div key={i}>
            {row.focus && <h3 className={`field-label picker-group${i ? ' picker-other' : ''}`}>{i ? t.other : fmt(t.fits, { focus: text.focus[row.focus] })}</h3>}
            <ul className="picker-list">
              {group.map((e) => (
                <li key={e.id}>
                  <button type="button" className="picker-option" aria-pressed={e.id === current} onClick={() => onPick(e.id)}>
                    <span>
                      {e.name}
                      {!usable(e) && <span className="muted picker-missing">{t.missing}</span>}
                    </span>
                    {e.star && <Star />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      {!shown.some((g) => g.length) && <p className="muted picker-empty">{t.none}</p>}
      {current && (
        <button type="button" className="btn-quiet btn-block picker-clear" onClick={() => onPick('')}>
          {t.clear}
        </button>
      )}
      <div className="picker-custom">
        <label className="field-label" htmlFor="custom-name">
          {t.custom}
        </label>
        <div className="row">
          <input id="custom-name" className="input" placeholder={t.customName} value={customName} onChange={(e) => setCustomName(e.target.value)} />
          <button type="button" className="btn btn-small" disabled={!customName.trim()} onClick={createCustom}>
            {t.customSave}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
