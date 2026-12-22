import { useLayoutEffect, useRef, useState } from 'react';
import type { Awards } from '../../core/awards/awards';
import { addDays } from '../../core/jump/dates';
import { suggestDay, unconfirmed } from '../../core/jump/basketball';
import { awardData, planData } from '../../core/plan/data';
import type { DaysPerWeek } from '../../core/plan/types';
import { followingWeek, type Position } from '../../core/progression/position';
import { weekStats } from '../../core/progression/state';
import { pausedSlotsWithValues } from '../../core/progression/week';
import { fmt, text, weekdayLong, whole } from '../../i18n';
import fish from '../brand/pez.webp';
import { AppHeader } from '../components/AppHeader';
import { Arrow } from '../components/Arrow';
import { Ball } from '../components/Ball';
import { Check } from '../components/Check';
import { Chevron } from '../components/Chevron';
import { DaysChoice } from '../components/DaysChoice';
import { FishMoment } from '../components/FishMoment';
import { GameSheet } from '../components/GameSheet';
import { RankFish } from '../components/RankFish';
import { RestTimer } from '../components/RestTimer';
import { Sheet } from '../components/Sheet';
import { WeekSheet } from '../components/WeekSheet';
import { confirmGame, saveWeekDays } from '../state/actions';
import { dayMinutes, planFor, progressOf, rowContext, type AppModel } from '../state/model';
import { isStandalone } from '../state/standalone';
import { DayPanel } from './DayPanel';
import './Today.css';

interface Props {
  model: AppModel;
  pos: Position;
  today: string;
  /** Aufgeklappter Tag; hoechstens einer. */
  openDay: number | null;
  onOpenDay: (day: number | null) => void;
  onGoToWeek: (pos: Position) => void;
  restEndsAt: number | null;
  onRest: (endsAt: number | null) => void;
  awards: Awards;
  onOpenAwards: () => void;
}

/**
 * Holt die Zeile eines Tages ins Bild, wenn sie unter dem Kopf verschwunden ist (der Tag darueber ist zugeklappt)
 * oder beim Aufklappen in der unteren Haelfte steht: Sonst waere vom Inhalt kaum etwas zu sehen.
 */
function reveal(day: number, opened: boolean) {
  const el = document.getElementById(`day-${day}`);
  if (!el) return;
  const { top } = el.getBoundingClientRect();
  if (top < parseFloat(getComputedStyle(el).scrollMarginTop) - 1 || (opened && top > window.innerHeight / 2)) el.scrollIntoView({ block: 'start' });
}

/** Startseite: naechstes Training, Basketball und die Tage der Woche zum Aufklappen. */
export function Today({ model, pos, today, openDay, onOpenDay, onGoToWeek, restEndsAt, onRest, awards, onOpenAwards }: Props) {
  const t = text.today;
  const rules = planData.progression;
  const { cycle, week } = pos;
  const [sheet, setSheet] = useState<'week' | 'days' | 'games' | null>(null);
  const [confirmDays, setConfirmDays] = useState<DaysPerWeek | null>(null);
  const close = () => setSheet(null);

  const shown = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (openDay !== null) reveal(openDay, true);
    else if (shown.current !== null) reveal(shown.current, false);
    shown.current = openDay;
  }, [openDay]);
  const start = (day: number) => (day === openDay ? reveal(day, true) : onOpenDay(day));

  const plan = planFor(model, pos);
  const ctx = rowContext(model, pos);
  const progress = plan.dayPlans.map((d) => progressOf(model, ctx, d, pos, today));
  // Erst Tage, die noch nicht begonnen sind; sind alle begonnen, der erste unvollstaendige
  const fresh = suggestDay(plan.dayPlans, (i) => !progress[i]?.started, model.data.games, today);
  const suggestion = fresh.index !== null ? fresh : suggestDay(plan.dayPlans, (i) => !progress[i]?.complete, [], today);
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
              <p className="next-meta">{fmt(nextProgress.jump ? t.metaJump : t.meta, { n: nextProgress.total, min: dayMinutes(model, ctx, next, pos, today) })}</p>
              {suggestion.because && <p className="next-because">{suggestion.because === 'today' ? t.upperToday : t.upperTomorrow}</p>}
            </div>
          </section>
          <button type="button" className="btn btn-primary btn-large btn-block" onClick={() => start(next.index)}>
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
      <RankStrip awards={awards} onOpen={onOpenAwards} />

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
          const open = day.index === openDay;
          return (
            <li key={day.index} id={`day-${day.index}`} className={`day-item${open ? ' open' : ''}`} style={open ? { background: color } : undefined}>
              <h3>
                <button type="button" className="day-row" aria-expanded={open} aria-controls={open ? `day-panel-${day.index}` : undefined} onClick={() => onOpenDay(open ? null : day.index)}>
                  <span className="day-letter" style={open ? undefined : { background: color }}>
                    {day.letter}
                  </span>
                  <span className="day-row-name">{day.name}</span>
                  <span className="count-pill" style={{ color }}>
                    {p?.done ?? 0}/{p?.total ?? 0}
                  </span>
                  {p?.complete && (
                    <span className="done-dot">
                      <Check />
                    </span>
                  )}
                  <Chevron open={open} />
                </button>
              </h3>
              {open && <DayPanel key={`${cycle}:${week}`} model={model} pos={pos} day={day} today={today} onRest={onRest} onClose={() => onOpenDay(null)} />}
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

      {restEndsAt !== null && <RestTimer endsAt={restEndsAt} onChange={onRest} />}
    </main>
  );
}

/** Rang und Weg zum naechsten, fuehrt zu den Erfolgen. */
function RankStrip({ awards, onOpen }: { awards: Awards; onOpen: () => void }) {
  const t = text.awards;
  const rank = awardData.ranks[awards.rank]?.name ?? '';
  const points = whole(awards.points);
  return (
    <button type="button" className="rank-strip" aria-label={fmt(t.stripAria, { rank, points })} onClick={onOpen}>
      <RankFish width={46} state="current" />
      <span className="rank-strip-body">
        <span className="row-between">
          <strong>{rank}</strong>
          <span>{fmt(t.points, { n: points })}</span>
        </span>
        <span className="award-bar small">
          <span style={{ width: `${Math.round(awards.rankProgress * 100)}%` }} />
        </span>
      </span>
      <Arrow dir="right" />
    </button>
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
          <button type="button" className="btn btn-small" onClick={() => confirmGame(asked.date, true)}>
            {t.yes}
          </button>
          <button type="button" className="btn btn-small" onClick={() => confirmGame(asked.date, false)}>
            {t.no}
          </button>
        </span>
      ) : (
        <button type="button" className="btn btn-small" aria-haspopup="dialog" onClick={onOpen}>
          {t.enter}
        </button>
      )}
    </section>
  );
}
