import { useState } from 'react';
import { jumpStarted } from '../../core/jump/jump';
import { planData } from '../../core/plan/data';
import { hasValues } from '../../core/progression/entries';
import type { Position } from '../../core/progression/position';
import { fmt, text } from '../../i18n';
import type { AppModel } from '../state/model';
import { Arrow } from './Arrow';
import { Sheet } from './Sheet';

/** Wochenwahl: Raster des Zyklus, Pfeile blaettern durch die Zyklen (bis einen ueber den juengsten hinaus). */
export function WeekSheet({ model, pos, onPick, onClose }: { model: AppModel; pos: Position; onPick: (pos: Position) => void; onClose: () => void }) {
  const t = text.week;
  const [cycle, setCycle] = useState(pos.cycle);
  const last = Math.max(model.latest.cycle + 1, pos.cycle);
  const inCycle = (e: { cycle: number }) => e.cycle === cycle;
  const used = new Set([...model.data.entries.filter((e) => inCycle(e) && hasValues(e)), ...model.data.jumps.filter((r) => inCycle(r) && jumpStarted(r))].map((e) => e.week));

  return (
    <Sheet title={t.pick} onClose={onClose}>
      <div className="row-between cycle-nav">
        <button type="button" className="btn btn-icon" aria-label={t.prevCycle} disabled={cycle <= 1} onClick={() => setCycle(cycle - 1)}>
          <Arrow dir="left" />
        </button>
        <strong aria-live="polite">{fmt(t.cycle, { cycle })}</strong>
        <button type="button" className="btn btn-icon" aria-label={t.nextCycle} disabled={cycle >= last} onClick={() => setCycle(cycle + 1)}>
          <Arrow dir="right" />
        </button>
      </div>
      <div className="week-grid">
        {Array.from({ length: planData.progression.cycleWeeks }, (_, i) => i + 1).map((week) => (
          <button
            key={week}
            type="button"
            className={`week-cell${used.has(week) ? ' has' : ''}`}
            aria-current={cycle === pos.cycle && week === pos.week ? 'true' : undefined}
            aria-label={`${fmt(t.weekN, { week })}${used.has(week) ? `, ${t.hasEntries}` : ''}`}
            onClick={() => onPick({ cycle, week })}
          >
            {week}
          </button>
        ))}
      </div>
      <p className="muted week-legend">
        <span className="week-dot" aria-hidden="true" /> {t.hasEntries}
      </p>
    </Sheet>
  );
}
