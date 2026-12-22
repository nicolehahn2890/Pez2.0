/** Fisch fuer die Raenge: waechst mit jedem Rang. state: erreicht, aktuell oder noch offen. */
export function RankFish({ width, state }: { width: number; state: 'past' | 'current' | 'open' }) {
  const fill = state === 'current' ? 'var(--pink)' : state === 'past' ? 'var(--lime)' : 'none';
  return (
    <svg className={`rank-fish ${state}`} width={width} height={Math.round(width * 0.65)} viewBox="0 0 40 26" aria-hidden="true" focusable="false">
      <g fill={fill} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke">
        <path d="M16 6.5C17 2.5 20 1.5 24.5 1.5 24 4 24.5 5.5 25.5 7" />
        <path d="M38 14.5C33 6.5 21 4 12 12L2.5 5.5C4.5 11.5 4.5 18 2.5 24l9.5-6.5C21 25 33 22.5 38 14.5z" />
        <path d="M27 9.5c-1.8 3-1.8 7 0 10" fill="none" />
      </g>
      <circle cx="32" cy="12.5" r="1.7" fill="var(--ink)" />
    </svg>
  );
}
