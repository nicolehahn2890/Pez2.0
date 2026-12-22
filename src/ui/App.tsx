import { useDeferredValue, useEffect, useEffectEvent, useState } from 'react';
import { isoDate } from '../core/jump/dates';
import type { Position } from '../core/progression/position';
import { text } from '../i18n';
import { AwardToast } from './components/AwardToast';
import { TabBar } from './components/TabBar';
import { Jump } from './screens/Jump';
import { More } from './screens/More';
import { Progress } from './screens/Progress';
import { Today } from './screens/Today';
import { Welcome } from './screens/Welcome';
import { newProfile } from './state/actions';
import { awardsOf } from './state/awards';
import { HomeContext } from './state/home';
import type { AppModel } from './state/model';
import { store, useAppState } from './state/store';
import { useToday } from './state/today';
import { useUiState, type UiState } from './state/ui';

export function App() {
  const state = useAppState();
  useEffect(() => {
    void store.init();
  }, []);

  if (state.status !== 'ready') {
    return <main className="screen">{state.status === 'loading' ? <p className="muted">{text.app.loading}</p> : <p className="note">{text.app.loadError}</p>}</main>;
  }
  if (!state.model) {
    return (
      <Welcome
        onDone={(days) => {
          void store.saveProfile(newProfile(days, isoDate(new Date())));
          // Browser bitten, die Daten nicht bei Platzmangel zu loeschen
          void navigator.storage?.persist?.();
        }}
      />
    );
  }
  return <Shell model={state.model} saveError={state.saveError} />;
}

const CELEBRATE_AFTER_MS = 1200;

function Shell({ model, saveError }: { model: AppModel; saveError: boolean }) {
  const [ui, setUi] = useUiState();
  const today = useToday();
  const pos: Position = ui.cycle !== null && ui.week !== null ? { cycle: ui.cycle, week: ui.week } : model.latest;

  /** Andere Seite: von oben zeigen. Ein aufgeklappter Tag holt sich danach selbst ins Bild (Today). */
  const go = (patch: Partial<UiState>) => {
    window.scrollTo(0, 0);
    setUi(patch);
  };
  // Rechnet ueber alle Wochen: erst die Eingabe anzeigen, dann die Erfolge nachziehen
  const awards = awardsOf(useDeferredValue(model), today);
  const openAwards = () => go({ tab: 'progress', progressView: 'awards' });

  // Neu Erreichtes erst nach einer kurzen Tipp-Pause feiern: "1" auf dem Weg zu "12" soll nichts ausloesen
  const [fresh, setFresh] = useState<string[]>([]);
  const waiting = awards.earned.filter((id) => !ui.celebrated.includes(id)).join(' ');
  const celebrate = useEffectEvent((ids: string[]) => {
    setFresh(ids);
    setUi({ celebrated: [...ui.celebrated, ...ids] });
  });
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => celebrate(waiting.split(' ')), CELEBRATE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [waiting]);

  const goHome = () => go({ tab: 'plan', day: null });
  const goToWeek = (p: Position) => go({ ...p, day: null });

  return (
    <HomeContext.Provider value={goHome}>
      {saveError && (
        <p className="save-warn" role="alert">
          {text.app.saveError}
        </p>
      )}
      {fresh.length > 0 && (
        <AwardToast
          earned={fresh}
          onOpen={() => {
            setFresh([]);
            openAwards();
          }}
          onClose={() => setFresh([])}
        />
      )}
      {ui.tab === 'jump' ? (
        <Jump model={model} pos={pos} />
      ) : ui.tab === 'progress' ? (
        <Progress model={model} pos={pos} awards={awards} view={ui.progressView} onView={(progressView) => setUi({ progressView })} onGoToWeek={goToWeek} />
      ) : ui.tab === 'more' ? (
        <More model={model} pos={pos} />
      ) : (
        <Today
          model={model}
          pos={pos}
          today={today}
          openDay={ui.day}
          onOpenDay={(day) => setUi({ day })}
          onGoToWeek={goToWeek}
          awards={awards}
          onOpenAwards={openAwards}
          restEndsAt={ui.restEndsAt}
          onRest={(restEndsAt) => setUi({ restEndsAt })}
        />
      )}
      <TabBar tab={ui.tab} onChange={(tab) => go({ tab })} />
    </HomeContext.Provider>
  );
}
