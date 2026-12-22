import { useContext } from 'react';
import { fmt, text } from '../../i18n';
import { HomeContext } from '../state/home';
import { Chevron } from './Chevron';

/** Kopf mit Wortmarke und Kontextzeile, klebt oben. Mit `onPick` oeffnet die Kontextzeile die Wochenwahl. */
export function AppHeader({ context, onPick }: { context?: string; onPick?: () => void }) {
  const goHome = useContext(HomeContext);
  return (
    <header className="app-head">
      <button type="button" className="app-home" aria-label={fmt(text.app.home, { name: text.app.name })} onClick={goHome}>
        <span className="wordmark">{text.app.name}</span>
      </button>
      {context &&
        (onPick ? (
          <button type="button" className="app-context app-context-pick" onClick={onPick}>
            {context}
            <Chevron open={false} />
          </button>
        ) : (
          <span className="app-context">{context}</span>
        ))}
    </header>
  );
}
