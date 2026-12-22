import { useEffect, useState } from 'react';
import { isoDate } from '../../core/jump/dates';
import { exerciseData } from '../../core/plan/data';
import type { DaysPerWeek, Profile } from '../../core/plan/types';
import type { Position } from '../../core/progression/position';
import { dateShort, fmt, num, text } from '../../i18n';
import { createBackup, parseBackup, serializeBackup } from '../../storage/backup';
import type { StoredData } from '../../storage/interface';
import { AppHeader } from '../components/AppHeader';
import { Check } from '../components/Check';
import { DaysChoice } from '../components/DaysChoice';
import { Sheet } from '../components/Sheet';
import { saveDefaultDays } from '../state/actions';
import { categoryLabel, type AppModel } from '../state/model';
import { store } from '../state/store';
import './More.css';

type Equipment = keyof typeof text.equipment;
/** Ausstattung mit Schrittweite in kg (Maschinen gehen in Stufen). */
const WEIGHTED: Equipment[] = ['barbell', 'dumbbell', 'cable', 'smith', 'pullup_bar', 'dip_station'];
/** Ohne Geraet geht immer. */
const CHOICES = exerciseData.equipment.filter((id) => id !== 'bodyweight') as Equipment[];

/** Gewichtsschritt. Speichert beim Tippen; bis man das Feld verlaesst, bleibt die Eingabe stehen ("2," vor "2,5"). */
function IncrementInput({ value, placeholder, onSave }: { value: number | null | undefined; placeholder: string; onSave: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="input"
      inputMode="decimal"
      placeholder={placeholder}
      value={draft ?? (value != null ? num(value) : '')}
      onChange={(e) => {
        setDraft(e.target.value);
        onSave(e.target.value);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export function More({ model, pos }: { model: AppModel; pos: Position }) {
  const t = text.more;
  const { profile, data } = model;
  const [daysLater, setDaysLater] = useState(false);
  const save = (patch: Partial<Profile>) => void store.saveProfile({ ...profile, ...patch });

  const setIncrement = (eq: string, value: string) => {
    const n = parseFloat(value.replace(',', '.'));
    const rest = Object.fromEntries(Object.entries(profile.increments).filter(([key]) => key !== eq));
    save({ increments: Number.isNaN(n) || n <= 0 ? rest : { ...rest, [eq]: n } });
  };

  const used = new Set(data.entries.flatMap((e) => [e.exerciseId, e.baseExerciseId ?? '']));

  return (
    <main className="screen more">
      <AppHeader context={t.context} />
      <h1 className="screen-title">{text.tabs.more}</h1>

      <details className="details more-how">
        <summary>{t.how}</summary>
        <ul>
          {t.howItems.map((item) => {
            const [, term, rest] = /^\*\*(.+?)\*\* (.+)$/.exec(item) ?? [];
            return (
              <li key={item}>
                <strong>{term}</strong> {rest}
              </li>
            );
          })}
        </ul>
      </details>

      <h2 className="section-title">{t.days}</h2>
      <DaysChoice value={profile.days} label={t.days} onChange={(d: DaysPerWeek) => setDaysLater(saveDefaultDays(model, pos, d))} />
      {daysLater && (
        <p className="muted more-hint" role="status">
          {t.daysNextWeek}
        </p>
      )}

      <h2 className="section-title">{t.gym}</h2>
      <p className="muted more-hint">{t.gymHint}</p>
      <div className="chip-list" role="group" aria-label={t.gym}>
        {CHOICES.map((id) => {
          const on = profile.equipment.includes(id);
          return (
            <button
              key={id}
              type="button"
              className="chip"
              role="checkbox"
              aria-checked={on}
              onClick={() => save({ equipment: on ? profile.equipment.filter((e) => e !== id) : [...profile.equipment, id] })}
            >
              {on && <Check size={12} />}
              {text.equipment[id]}
            </button>
          );
        })}
      </div>

      <h2 className="section-title">{t.increments}</h2>
      <p className="muted more-hint">{t.incrementsHint}</p>
      <div className="increments">
        {WEIGHTED.map((eq) => (
          <label key={eq} className="field-label">
            {text.equipment[eq]}
            <IncrementInput value={profile.increments[eq]} placeholder={num(exerciseData.increments[eq] ?? 0)} onSave={(value) => setIncrement(eq, value)} />
          </label>
        ))}
      </div>

      <h2 className="section-title">{t.custom}</h2>
      {data.custom.length === 0 ? (
        <p className="muted">{t.customEmpty}</p>
      ) : (
        <ul className="custom-list">
          {data.custom.map((c) => (
            <li key={c.id} className="row-between">
              <span>
                {c.name} <span className="muted">{categoryLabel(c.category)}</span>
              </span>
              {!used.has(c.id) && (
                <button type="button" className="btn btn-small" onClick={() => void store.deleteCustom(c.id)}>
                  {t.delete}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2 className="section-title">{t.backup}</h2>
      <Backup data={data} />

      <p className="version-line">{fmt(t.version, { version: __APP_VERSION__, build: __APP_BUILD__ })}</p>
    </main>
  );
}

function Backup({ data }: { data: StoredData }) {
  const t = text.more;
  const [status, setStatus] = useState('');
  const [importText, setImportText] = useState('');
  const [safety, setSafety] = useState<{ date: string; data: StoredData } | null>(null);
  /** Daten, die nach der Rueckfrage alles ersetzen: Backup oder der Stand vor dem letzten Einspielen. */
  const [pending, setPending] = useState<{ kind: 'import' | 'restore'; data: StoredData; date: string } | null>(null);

  useEffect(() => {
    void store.lastSafetyCopy().then(setSafety);
  }, []);

  const today = isoDate(new Date());
  const backupText = () => serializeBackup(createBackup(data, today));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(backupText());
      setStatus(fmt(t.copied, { n: data.entries.length }));
    } catch {
      setImportText(backupText());
      setStatus(t.copyFailed);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `pez-backup-${today}.json`;
    a.click();
    // Safari bricht den Download ab, wenn die Adresse sofort freigegeben wird
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const startImport = () => {
    const parsed = parseBackup(importText);
    if (parsed.ok) setPending({ kind: 'import', data: parsed.data, date: parsed.date });
    else setStatus(t.errors[parsed.error]);
  };

  const replace = () => {
    if (!pending) return;
    void store
      .replaceAll(pending.data)
      .then(() => store.lastSafetyCopy())
      .then(setSafety);
    if (pending.kind === 'import') {
      setImportText('');
      setStatus(t.importDone);
    }
    setPending(null);
  };

  const day = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? dateShort(iso.slice(0, 10)) : '?');
  const restore = pending?.kind === 'restore';

  return (
    <div className="card stack">
      <p>{t.backupText}</p>
      <div className="row backup-actions">
        <button type="button" className="btn btn-primary" onClick={() => void copy()}>
          {t.copy}
        </button>
        <button type="button" className="btn" onClick={download}>
          {t.download}
        </button>
      </div>
      <p className="backup-status" role="status">
        {status}
      </p>
      <label className="field-label">
        {t.importLabel}
        <textarea className="textarea" rows={3} value={importText} onChange={(e) => setImportText(e.target.value)} />
      </label>
      <button type="button" className="btn" disabled={!importText.trim()} onClick={startImport}>
        {t.import}
      </button>
      {safety && (
        <div className="row-between safety">
          <span className="muted">{fmt(t.safety, { date: day(safety.date) })}</span>
          <button type="button" className="btn btn-small" onClick={() => setPending({ kind: 'restore', ...safety })}>
            {t.restore}
          </button>
        </div>
      )}
      {pending && (
        <Sheet title={restore ? t.restoreTitle : t.importTitle} onClose={() => setPending(null)}>
          <p className="sheet-text">{fmt(restore ? t.restoreText : t.importText, { date: day(pending.date) })}</p>
          <div className="stack">
            <button type="button" className="btn btn-primary btn-block" onClick={replace}>
              {restore ? t.restore : t.import}
            </button>
            <button type="button" className="btn-quiet" onClick={() => setPending(null)}>
              {text.common.cancel}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
