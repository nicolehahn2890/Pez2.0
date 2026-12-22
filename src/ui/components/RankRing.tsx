import type { Awards } from '../../core/awards/awards';
import { awardData } from '../../core/plan/data';
import { fmt, text, whole } from '../../i18n';
import { RankFish } from './RankFish';

const R = 20;
const LENGTH = 2 * Math.PI * R;

/** Rang im Kopf der Startseite: Der Ring fuellt sich bis zum naechsten Rang, ein Tipp fuehrt zu den Erfolgen. */
export function RankRing({ awards, onOpen }: { awards: Awards; onOpen: () => void }) {
  const rank = awardData.ranks[awards.rank]?.name ?? '';
  return (
    <button type="button" className="rank-ring" aria-label={fmt(text.awards.stripAria, { rank, points: whole(awards.points) })} onClick={onOpen}>
      <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true" focusable="false">
        <circle cx="25" cy="25" r={R} fill="var(--field-bg)" stroke="var(--ink)" strokeWidth="9.5" />
        <circle cx="25" cy="25" r={R} fill="none" stroke="var(--field-bg)" strokeWidth="4.5" />
        <circle cx="25" cy="25" r={R} fill="none" stroke="var(--pink)" strokeWidth="4.5" strokeDasharray={`${awards.rankProgress * LENGTH} ${LENGTH}`} transform="rotate(-90 25 25)" />
      </svg>
      <RankFish width={24} state="current" />
    </button>
  );
}
