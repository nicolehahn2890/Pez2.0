import type { ReactNode } from 'react';
import type { BadgeId } from '../../core/awards/types';

/** Zeichen der Abzeichen auf 24 x 24, nur Linien. */
const ICONS: Record<BadgeId, ReactNode> = {
  sessions: <path d="M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11" />,
  weeks: <path d="M4 6h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4M8.5 15l2.5 2.3 4.5-4.3" />,
  streak: <path d="M12.5 3c.6 4 5 5.7 5 10.8A5.5 5.5 0 0 1 12 19.5a5.5 5.5 0 0 1-5.5-5.7c0-2.6 1.6-3.7 2.2-5.6 1.3.8 2 1.9 2.2 3.2 1.5-1.9 2.2-4.8 1.6-8.4z" />,
  cycles: <path d="M5 11.5A7 7 0 0 1 17.5 7.5L19 9M19 4.5V9h-4.5M19 12.5A7 7 0 0 1 6.5 16.5L5 15M5 19.5V15h4.5" />,
  improved: <path d="M3.5 17l6-6 4 4 7-8.5M15 6h5.8v5.8" />,
  plates: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.3" />
    </>
  ),
  pullup: (
    <>
      <path d="M3 4.5h18M7 4.5v4.8c0 2.2 1.7 3.2 2 5.2l.6 5h4.8l.6-5c.3-2 2-3 2-5.2V4.5" />
      <circle cx="12" cy="9" r="2" />
    </>
  ),
  tons: <path d="M7.2 9.5h9.6L20 20H4zM9.3 9.5a2.9 2.9 0 1 1 5.4 0M9 15h6" />,
  shoulders: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <path d="M3.5 14c0-3.3 2.6-4.5 8.5-4.5s8.5 1.2 8.5 4.5M7.5 13l2 7h5l2-7" />
    </>
  ),
  back: <path d="M4 5l8 15 8-15M8.5 5L12 12l3.5-7" />,
  abs: <path d="M6.5 4h4.5v4.2H6.5zM13 4h4.5v4.2H13zM6.5 10h4.5v4.2H6.5zM13 10h4.5v4.2H13zM7 16h4v4H8.5zM13 16h4l-1.5 4H13z" />,
  jumps: <path d="M5.5 20h13M12 16V4.5M6.8 9.5L12 4.3l5.2 5.2" />,
  rim: <path d="M5 3.5h14v8.5H5zM7.5 14.5h9M8.5 14.5l1.3 6M15.5 14.5l-1.3 6M9.2 17.5h5.6" />,
  games: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 3.2v17.6M3.2 12h17.6M6 5.5c3.4 3.5 3.4 9.5 0 13M18 5.5c-3.4 3.5-3.4 9.5 0 13" />
    </>
  ),
};

const COLORS = ['cyan', 'lime', 'yellow', 'orange', 'pink'];

/** Wappen in V-Form: grau ohne Stufe, je Stufe eine Farbe, Gold bei der letzten. */
export function Medal({ id, level, levels, size = 56 }: { id: BadgeId; level: number; levels: number; size?: number }) {
  const color = level === 0 ? 'bar-empty' : level >= levels ? 'gold' : (COLORS[(level - 1) % COLORS.length] ?? 'cyan');
  const shield = 'M3 3h40v19c0 14-9 22-20 29C12 44 3 36 3 22z';
  return (
    <svg className={`medal${level ? '' : ' locked'}`} width={size} height={Math.round((size * 56) / 48)} viewBox="0 0 48 56" aria-hidden="true" focusable="false">
      {level > 0 && <path d={shield} transform="translate(3 3)" fill="var(--ink)" />}
      <path d={shield} fill={`var(--${color})`} stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <g transform="translate(9.5 8) scale(1.125)" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[id]}
      </g>
    </svg>
  );
}
