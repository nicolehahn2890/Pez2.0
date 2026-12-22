import { useState } from 'react';
import { addDays } from '../../core/jump/dates';
import { suggestDay, unconfirmed } from '../../core/jump/basketball';
import { planData } from '../../core/plan/data';
import type { DaysPerWeek } from '../../core/plan/types';
import { followingWeek, type Position } from '../../core/progression/position';
import { weekStats } from '../../core/progression/state';
import { pausedSlotsWithValues } from '../../core/progression/week';
import { fmt, text, weekdayLong } from '../../i18n';
import fish from '../brand/pez.webp';
import { AppHeader } from '../components/AppHeader';
import { Ball } from '../components/Ball';
import { Check } from '../components/Check';
import { DaysChoice } from '../components/DaysChoice';
import { FishMoment } from '../components/FishMoment';
import { GameSheet } from '../components/GameSheet';
import { Sheet } from '../components/Sheet';
import { WeekSheet } from '../components/WeekSheet';
import { confirmGame, saveWeekDays } from '../state/actions';
import { dayMinutes, planFor, progressOf, rowContext, type AppModel } from '../state/model';
import { isStandalone } from '../state/standalone';
import './Today.css';

interface Props {
  model: AppModel;
  pos: Position;
  today: string;
  onOpenDay: (day: number) => void;
  onGoToWeek: (pos: Position) => void;
}

/** Startseite: naechstes Training, Basketball, Stand der Woche. */
export function Today({ model, pos, today, onOpenDay, onGoToWeek }: Props) {
  const t = text.today;
  const rules = planData.progression;
  const { cycle, week } = pos;
  const [sheet, setSheet] = useState<'week' | 'days' | 'games' | null>(null);
  const [confirmDays, setConfirmDays] = useState<DaysPerWeek | null>(null);
  const close = () => setSheet(null);

  const plan = planFor(model, pos);
  const ctx = rowContext(model, pos);
  const progress = plan.dayPlans.map((d) => progressOf(model, ctx, d, pos, today));
  // Erst Tage, die noch nicht begonnen sind; sind alle begonnen, der erste unvollstaendige
  const fresh = suggestDay(plan.dayPlans, (i) => !progress[i]?.started, model.data.games, today);
  const suggestion = fresh.index !== null ? fresh : suggestDay(plan.dayPlans, (i) => (progress[i]?.done ?? 0) < (progress[i]?.total ?? 0), [], today);
  const next = suggestion.index === null ? undefined : plan.dayPlans[suggestion.index];
  const nextProgress = next && progress[next.index];
  const stats = weekStats(ctx, plan.dayPlans, pos);
  const following = followingWeek(rules, pos);
  const followingLabel = following.cycle > cycle ? fmt(t.nextCycle, { cycle: following.cycle }) : fmt(t.nextWeek, { week: following.week });
  const [from, to] = rules.nextCycleLighterPct;
  const hint = week < rules.compareFromWeek ? (cycle > 1 ? fmt(t.firstWeekNext, { cycle, from, to }) : t.firstWeek) : week === rules.cycleWeeks ? fmt(t.lastWeek, { cycle }) : null;

  const chooseDays = (days: DaysPerWeek) => {
    close();
    if (days === plan.days) return;
    if (pausedSlotsWithValues(model.data.entries, cycle, week, model.plans[days]).length) setConfirmDays(days);
    else saveWeekDays(model, pos, days);
  };

  return (
    <main className="screen today">
      <AppHeader context={fmt(text.week.line, { cycle, week, weeks: rules.cycleWeeks })} onPick={() => setSheet('week')} />

      {next && nextProgress ? (
        <>
          <section className="card next-day" aria-labelledby="next-day-title">
            <img src={fish} alt="" width={142} height={168} />
            <div className="next-body">
              <p className="next-label">{t.nextUp}</p>
              <h1 id="next-day-title" className="next-title">
                {fmt(t.dayTitle, { letter: next.letter, name: next.name })}
              </h1>
              <p className="next-meta">{fmt(t.meta, { n: nextProgress.total, min: dayMinutes(model, ctx, next, pos, today) })}</p>
              {suggestion.because && <p className="next-because">{suggestion.because === 'today' ? t.upperToday : t.upperTomorrow}</p>}
            </div>
          </section>
          <button type="button" className="btn btn-primary btn-large btn-block" onClick={() => onOpenDay(next.index)}>
            {nextProgress.started ? t.resume : t.start}
          </button>
        </>
      ) : (
        <FishMoment
          title={fmt(t.weekDone, { week })}
          action={
            <button type="button" className="btn btn-primary btn-large btn-block" onClick={() => onGoToWeek(following)}>
              {followingLabel}
            </button>
          }
        >
          {stats.total > 0 ? fmt(t.weekDoneText, { improved: stats.improved, total: stats.total }) : t.weekDonePlain}
        </FishMoment>
      )}

      {hint && <p className="note">{hint}</p>}

      <GameCard model={model} today={today} onOpen={() => setSheet('games')} />

      <div className="row-between today-week-head">
        <h2 className="section-title">{t.thisWeek}</h2>
        <button type="button" className="btn btn-small" aria-label={fmt(t.daysAria, { n: plan.days })} aria-haspopup="dialog" onClick={() => setSheet('days')}>
          {fmt(text.common.days, { n: plan.days })}
        </button>
      </div>
      <ul className="day-list">
        {plan.dayPlans.map((day) => {
          const p = progress[day.index];
          const color = `var(--day-${day.letter.toLowerCase()})`;
          return (
            <li key={day.index}>
              <button type="button" className="day-row" onClick={() => onOpenDay(day.index)}>
                <span className="day-letter" style={{ background: color }}>
                  {day.letter}
                </span>
                <span className="day-row-name">{day.name}</span>
                <span className="count-pill" style={{ color }}>
                  {p?.done ?? 0}/{p?.total ?? 0}
                </span>
                {p && p.done === p.total && (
                  <span className="done-dot">
                    <Check />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {next && progress.some((p) => p.started) && (
        <button type="button" className="btn-quiet btn-block" onClick={() => onGoToWeek(following)}>
          {followingLabel}
        </button>
      )}

      {!isStandalone() && <p className="note today-install">{text.install.later}</p>}

      {sheet === 'week' && (
        <WeekSheet
          model={model}
          pos={pos}
          onClose={close}
          onPick={(p) => {
            close();
            onGoToWeek(p);
          }}
        />
      )}
      {sheet === 'games' && <GameSheet model={model} today={today} onClose={close} />}
      {sheet === 'days' && (
        <Sheet title={fmt(t.daysTitle, { week })} onClose={close}>
          <DaysChoice value={plan.days} label={fmt(t.daysTitle, { week })} onChange={chooseDays} />
          <p className="muted days-text">{t.daysText}</p>
        </Sheet>
      )}
      {confirmDays !== null && (
        <Sheet title={fmt(t.switchTitle, { week, days: confirmDays })} onClose={() => setConfirmDays(null)}>
          <p className="sheet-text">{t.switchText}</p>
          <div className="stack">
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => {
                saveWeekDays(model, pos, confirmDays);
                setConfirmDays(null);
              }}
            >
              {t.switchConfirm}
            </button>
            <button type="button" className="btn-quiet" onClick={() => setConfirmDays(null)}>
              {text.common.cancel}
            </button>
          </div>
        </Sheet>
      )}
    </main>
  );
}

/** Basketball: fragt nach einem vergangenen geplanten Termin, sonst Eintragen. */
function GameCard({ model, today, onOpen }: { model: AppModel; today: string; onOpen: () => void }) {
  const t = text.basketball;
  const { games } = model.data;
  const asked = unconfirmed(games, today);
  const recent = games.filter((g) => !g.planned && g.date > addDays(today, -7) && g.date <= today).length;
  const upcoming = games.filter((g) => g.planned && g.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const nextDay = upcoming && (upcoming.date === today ? t.today : weekdayLong(upcoming.date));
  const status = [recent > 0 && fmt(t.count, { n: recent }), nextDay && fmt(t.next, { day: nextDay })].filter(Boolean).join('. ');

  return (
    <section className="card game-card">
      <Ball />
      <div className="game-body">
        <h2>{asked ? fmt(t.unconfirmed, { day: weekdayLong(asked.date) }) : t.ask}</h2>
        <p>{asked ? t.unconfirmedText : status || t.askText}</p>
      </div>
      {asked ? (
        <span className="row">
          <button type="button" className="btn-chip" onClick={() => confirmGame(asked.date, true)}>
            {t.yes}
          </button>
          <button type="button" className="btn-chip" onClick={() => confirmGame(asked.date, false)}>
            {t.no}
          </button>
        </span>
      ) : (
        <button type="button" className="btn-chip" aria-haspopup="dialog" onClick={onOpen}>
          {t.enter}
        </button>
      )}
    </section>
  );
}
