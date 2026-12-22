import type { ReactNode } from 'react';
import type { Tab } from '../state/ui';

/** Zeichen der Reiter auf 24 x 24, Linien wie bei den Abzeichen. */
const ICONS: Record<Tab, ReactNode> = {
  plan: <path d="M3 9.5v5M6.5 7v10M17.5 7v10M21 9.5v5M6.5 12h11" />,
  jump: <path d="M5 20.5h14M12 16V4.5M6.5 9.8L12 4.3l5.5 5.5" />,
  progress: <path d="M5 20v-6M12 20V9M19 20V4" />,
  more: <path d="M4 7.5h9M19 7.5h1M4 16.5h1M11 16.5h9M16 4.8v5.4M8 13.8v5.4" />,
};

export function TabIcon({ tab }: { tab: Tab }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[tab]}
    </svg>
  );
}
