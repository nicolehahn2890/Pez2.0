/** Basketball aus dem Entwurf; Farben ueber Tokens. */
export function Ball({ size = 40 }: { size?: number }) {
  return (
    <svg className="ball" width={size} height={size} viewBox="0 0 40 40" fill="var(--orange-soft)" stroke="var(--ink)" strokeWidth="2.5" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="17" />
      <path d="M20 3v34M3 20h34M8 8c7 6 7 18 0 24M32 8c-7 6-7 18 0 24" fill="none" />
    </svg>
  );
}
