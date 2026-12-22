import { addDays } from '../../core/jump/dates';
import { dayLong, text, weekdayShort } from '../../i18n';
import { tapGame } from '../state/actions';
import type { AppModel } from '../state/model';
import { Ball } from './Ball';
import { Sheet } from './Sheet';

/** Basketball eintragen: die letzten 7 Tage (samt heute) und die naechsten 7, Antippen schaltet um. */
export function GameSheet({ model, today, onClose }: { model: AppModel; today: string; onClose: () => void }) {
  const t = text.basketball;
  const rows = [
    { title: t.past, from: -6 },
    { title: t.future, from: 1 },
  ];
  return (
    <Sheet title={t.title} onClose={onClose}>
      <p className="sheet-text">{t.sheetText}</p>
      {rows.map(({ title, from }) => (
        <div key={title} className="game-row" role="group" aria-label={title}>
          <h3 className="field-label">{title}</h3>
          <div className="game-grid">
            {Array.from({ length: 7 }, (_, i) => addDays(today, from + i)).map((date) => {
              const game = model.data.games.find((g) => g.date === date);
              return (
                <button
                  key={date}
                  type="button"
                  className={`game-day${game?.planned ? ' planned' : ''}`}
                  aria-pressed={!!game}
                  aria-label={date === today ? `${dayLong(date)}, ${t.today}` : dayLong(date)}
                  onClick={() => tapGame(model, date, today)}
                >
                  <span className="game-weekday">{date === today ? t.today : weekdayShort(date)}</span>
                  {game ? <Ball size={24} /> : <span className="game-date">{Number(date.slice(8))}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="muted">{t.rules}</p>
    </Sheet>
  );
}
