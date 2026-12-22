import { text } from '../../i18n';

/** Empfohlene Uebung: Ink-Stern auf goldener Scheibe. */
export function Star() {
  return (
    <span className="star" role="img" aria-label={text.picker.starred}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="9" fill="var(--gold)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M10 5.3l1.23 3.3 3.53.15-2.76 2.2.94 3.4L10 12.4l-2.94 1.95.94-3.4-2.76-2.2 3.53-.15z" fill="var(--ink)" />
      </svg>
    </span>
  );
}
