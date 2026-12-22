// UI-Position (Reiter, Woche, offener Tag, Pausentimer) in localStorage, damit die App nach dem Wechsel in eine
// andere App dort weitermacht. Keine Trainingsdaten, die liegen in IndexedDB.
import { useCallback, useState } from 'react';

export const TABS = ['plan', 'jump', 'progress', 'more'] as const;
export type Tab = (typeof TABS)[number];

export interface UiState {
  tab: Tab;
  /** Angezeigte Woche; null = juengste Woche mit Eintraegen. */
  cycle: number | null;
  week: number | null;
  /** Geoeffneter Trainingstag (Index). */
  day: number | null;
  /** Ende der Pause als Zeitstempel (ms); laeuft auch weiter, wenn die App im Hintergrund war. */
  restEndsAt: number | null;
  /** Ansicht im Reiter Verlauf. */
  progressView: 'lifts' | 'awards';
  /** Schon gefeierte Erfolge (Kennungen aus core/awards), damit jeder nur einmal erscheint. */
  celebrated: string[];
}

const KEY = 'pez_ui';
/** Eine Pause, die laenger als das vorbei ist, wird beim Start nicht mehr angezeigt (App war zu). */
const STALE_REST_MS = 10 * 60 * 1000;
const initial: UiState = { tab: 'plan', cycle: null, week: null, day: null, restEndsAt: null, progressView: 'lifts', celebrated: [] };

function load(): UiState {
  try {
    const raw = localStorage.getItem(KEY);
    const state: UiState = { ...initial, ...(raw ? (JSON.parse(raw) as Partial<UiState>) : {}) };
    if (!TABS.includes(state.tab)) state.tab = 'plan';
    return state.restEndsAt !== null && state.restEndsAt < Date.now() - STALE_REST_MS ? { ...state, restEndsAt: null } : state;
  } catch {
    return initial;
  }
}

export function useUiState(): [UiState, (patch: Partial<UiState>) => void] {
  const [state, setState] = useState<UiState>(load);
  const update = useCallback((patch: Partial<UiState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // privater Modus o. Ae.: Position wird dann nicht gemerkt
      }
      return next;
    });
  }, []);
  return [state, update];
}
