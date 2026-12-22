import { DAY_COUNTS, type DaysPerWeek } from '../../core/plan/types';
import { fmt, text } from '../../i18n';

/** 3, 4 oder 5 Trainingstage. */
export function DaysChoice({ value, label, onChange }: { value: DaysPerWeek; label: string; onChange: (days: DaysPerWeek) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {DAY_COUNTS.map((d) => (
        <button key={d} type="button" className="btn btn-small" aria-pressed={d === value} onClick={() => onChange(d)}>
          {fmt(text.common.days, { n: d })}
        </button>
      ))}
    </div>
  );
}
