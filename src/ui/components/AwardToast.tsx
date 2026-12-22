import { useEffect, useEffectEvent } from 'react';
import { levelText } from '../../core/awards/awards';
import type { BadgeId } from '../../core/awards/types';
import { awardData } from '../../core/plan/data';
import { fmt, text, whole } from '../../i18n';
import { Medal } from './Medal';
import { RankFish } from './RankFish';
import './AwardToast.css';

const SHOW_MS = 6000;
/** Splitter wie im Fischbild: Richtung (Grad), Groesse (und damit Weite), Farbe. */
const SHARDS = Array.from({ length: 18 }, (_, i) => ({ angle: 8 + i * 9.6, size: 0.7 + ((i * 7) % 11) / 12, color: ['pink', 'cyan', 'yellow', 'ink'][i % 4] ?? 'pink' }));

/** Neu Erreichtes feiern: Banner ueber dem Kopf der Seite, damit keine Eingabefelder verdeckt werden. */
export function AwardToast({ earned, onOpen, onClose }: { earned: string[]; onOpen: () => void; onClose: () => void }) {
  const t = text.awards;
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(() => close(), SHOW_MS);
    return () => clearTimeout(timer);
  }, [earned]);

  // Von jedem Abzeichen und beim Rang nur die hoechste neue Stufe nennen
  const top = new Map<string, number>();
  for (const id of earned) {
    const [name = '', level] = id.split(':');
    top.set(name, Math.max(top.get(name) ?? 0, Number(level)));
  }
  const items = [...top].flatMap(([id, level]) => {
    if (id === 'rank') return [{ id, level, levels: 0, label: awardData.ranks[level]?.name ?? '' }];
    const def = awardData.badges.find((b) => b.id === id);
    return def ? [{ id, level, levels: def.levels.length, label: def.id === 'rim' ? `${def.name}: ${levelText(def, level)}` : levelText(def, level, whole) }] : [];
  });
  const first = items[0];
  if (!first) return null;
  const title = items.length > 1 ? fmt(t.toastMany, { n: items.length }) : first.id === 'rank' ? t.toastRank : t.toastOne;

  return (
    <div className="award-toast" role="status">
      <div className="award-shards" aria-hidden="true">
        {SHARDS.map((s, i) => (
          <span key={i} style={{ rotate: `${s.angle}deg`, scale: `${s.size}`, background: `var(--${s.color})` }} />
        ))}
      </div>
      <button type="button" className="award-toast-main" onClick={onOpen}>
        {first.id === 'rank' ? <RankFish width={52} state="current" /> : <Medal id={first.id as BadgeId} level={first.level} levels={first.levels} size={40} />}
        <span>
          <strong>{title}</strong>
          <span className="award-toast-text">{items.map((i) => i.label).join(', ')}</span>
        </span>
      </button>
      <button type="button" className="award-toast-close" aria-label={text.common.close} onClick={onClose}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
