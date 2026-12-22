import { useEffect } from 'react';
import { isoDate } from '../core/jump/dates';
import type { Position } from '../core/progression/position';
import { text } from '../i18n';
import { TabBar } from './components/TabBar';
import { Jump } from './screens/Jump';
import { More } from './screens/More';
import { Progress } from './screens/Progress';
import { Today } from './screens/Today';
import { Welcome } from './screens/Welcome';
import { newProfile } from './state/actions';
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

function Shell({ model, saveError }: { model: AppModel; saveError: boolean }) {
  const [ui, setUi] = useUiState();
  const today = useToday();
  const pos: Position = ui.cycle !== null && ui.week !== null ? { cycle: ui.cycle, week: ui.week } : model.latest;

  /** Andere Seite: von oben zeigen. Ein aufgeklappter Tag holt sich danach selbst ins Bild (Today). */
  const go = (patch: Partial<UiState>) => {
    window.scrollTo(0, 0);
    setUi(patch);
  };
  const goHome = () => go({ tab: 'plan', day: null });
  const goToWeek = (p: Position) => go({ ...p, day: null });

  return (
    <HomeContext.Provider value={goHome}>
      {saveError && (
        <p className="save-warn" role="alert">
          {text.app.saveError}
        </p>
      )}
      {ui.tab === 'jump' ? (
        <Jump model={model} pos={pos} />
      ) : ui.tab === 'progress' ? (
        <Progress model={model} pos={pos} onGoToWeek={goToWeek} />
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
          restEndsAt={ui.restEndsAt}
          onRest={(restEndsAt) => setUi({ restEndsAt })}
        />
      )}
      <TabBar tab={ui.tab} onChange={(tab) => go({ tab })} />
    </HomeContext.Provider>
  );
}
