import { useEffect } from 'react';
import { isoDate } from '../core/jump/dates';
import type { Position } from '../core/progression/position';
import { text } from '../i18n';
import { TabBar } from './components/TabBar';
import { DayView } from './screens/DayView';
import { Jump } from './screens/Jump';
import { More } from './screens/More';
import { Progress } from './screens/Progress';
import { Today } from './screens/Today';
import { Welcome } from './screens/Welcome';
import { newProfile } from './state/actions';
import { HomeContext } from './state/home';
import { planFor, type AppModel } from './state/model';
import { store, useAppState } from './state/store';
import { useToday } from './state/today';
import { useUiState } from './state/ui';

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
  const day = ui.day !== null && ui.tab === 'plan' ? planFor(model, pos).dayPlans[ui.day] : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [ui.tab, ui.day]);

  const goHome = () => setUi({ tab: 'plan', day: null });
  const goToWeek = (p: Position) => setUi({ ...p, day: null });

  return (
    <HomeContext.Provider value={goHome}>
      {saveError && (
        <p className="save-warn" role="alert">
          {text.app.saveError}
        </p>
      )}
      {day ? (
        <DayView key={`${pos.cycle}:${pos.week}:${day.index}`} model={model} pos={pos} day={day} today={today} restEndsAt={ui.restEndsAt} onRest={(restEndsAt) => setUi({ restEndsAt })} onBack={goHome} />
      ) : ui.tab === 'jump' ? (
        <Jump model={model} pos={pos} />
      ) : ui.tab === 'progress' ? (
        <Progress model={model} pos={pos} onGoToWeek={goToWeek} />
      ) : ui.tab === 'more' ? (
        <More model={model} pos={pos} />
      ) : (
        <Today model={model} pos={pos} today={today} onOpenDay={(d) => setUi({ day: d })} onGoToWeek={goToWeek} />
      )}
      <TabBar tab={ui.tab} onChange={(tab) => setUi(tab === 'plan' ? { tab, day: null } : { tab })} />
    </HomeContext.Provider>
  );
}
