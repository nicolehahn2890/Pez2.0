import { useState } from 'react';
import type { DaysPerWeek } from '../../core/plan/types';
import { text } from '../../i18n';
import fish from '../brand/pez.webp';
import { DaysChoice } from '../components/DaysChoice';
import { isStandalone } from '../state/standalone';

/** Erster Start: Trainingstage waehlen, los. Studio und alles andere steht unter "Mehr". */
export function Welcome({ onDone }: { onDone: (days: DaysPerWeek) => void }) {
  const t = text.welcome;
  const [days, setDays] = useState<DaysPerWeek>(4);
  return (
    <main className="screen welcome">
      <p className="welcome-mark">
        <span className="wordmark">{text.app.name}</span>
      </p>
      <img src={fish} alt="" width={260} height={284} />
      <h1 className="screen-title">{t.title}</h1>
      <p>{t.text}</p>
      {!isStandalone() && <p className="note welcome-install">{text.install.first}</p>}
      <h2 className="field-label">{t.days}</h2>
      <DaysChoice value={days} label={t.days} onChange={setDays} />
      <p className="muted">{t.daysHint}</p>
      <button type="button" className="btn btn-primary btn-large btn-block" onClick={() => onDone(days)}>
        {t.start}
      </button>
    </main>
  );
}
