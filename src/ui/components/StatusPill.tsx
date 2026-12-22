import type { LoadMode } from '../../core/plan/types';
import type { ProgressStatus } from '../../core/progression/compare';
import { text } from '../../i18n';

/** Fortschritt als Text und Farbe (nie nur Farbe). */
export function StatusPill({ status, load, timed }: { status: ProgressStatus; load: LoadMode; timed: boolean }) {
  const t = text.workout.status;
  const assisted = load === 'assisted';
  const label = assisted && status === 'w' ? t.wAssisted : assisted && status === 'd' ? t.dAssisted : timed && status === 'r' ? t.rTimed : t[status];
  return <span className={`pill status-${status}`}>{label}</span>;
}
