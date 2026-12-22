import { closest, levelText, type Awards as AwardsData, type Badge } from '../../core/awards/awards';
import { awardData } from '../../core/plan/data';
import { fmt, text, whole } from '../../i18n';
import head from '../brand/pez-kopf.webp';
import { Check } from '../components/Check';
import { Medal } from '../components/Medal';
import { RankFish } from '../components/RankFish';
import './Awards.css';

const t = text.awards;
const percent = (share: number) => `${Math.max(share > 0 ? 4 : 0, Math.round(share * 100))}%`;

/** Rang, naechste Ziele und alle Abzeichen. */
export function Awards({ awards }: { awards: AwardsData }) {
  const { ranks, groups, points } = awardData;
  const { rank, badges } = awards;
  const next = ranks[rank + 1];
  const done = badges.reduce((sum, b) => sum + b.level, 0);
  const all = badges.reduce((sum, b) => sum + b.def.levels.length, 0);

  return (
    <>
      <section className="card rank-card" aria-labelledby="rank-title">
        <div className="rank-top">
          <img src={head} alt="" width={76} height={76} />
          <div>
            <p className="next-label">{fmt(t.rankOf, { n: rank + 1, total: ranks.length })}</p>
            <h2 id="rank-title" className="rank-name">
              {ranks[rank]?.name}
            </h2>
            <p>{fmt(t.points, { n: whole(awards.points) })}</p>
          </div>
        </div>
        <div className="award-bar">
          <span style={{ width: percent(awards.rankProgress) }} />
        </div>
        <p className="rank-next">{next && awards.toNext !== null ? fmt(t.toNext, { n: whole(awards.toNext), rank: next.name }) : t.topRank}</p>
        <div className="rank-row" aria-hidden="true">
          {ranks.map((r, i) => (
            <RankFish key={r.name} width={17 + i * 5} state={i < rank ? 'past' : i === rank ? 'current' : 'open'} />
          ))}
        </div>
        <details className="details">
          <summary>{t.rules}</summary>
          <ul>
            {(Object.keys(points) as (keyof typeof points)[]).map((key) => (
              <li key={key}>{fmt(t.rule[key], { n: points[key] })}</li>
            ))}
          </ul>
          <p className="rank-list-title">{t.allRanks}</p>
          <ul>
            {ranks.map((r) => (
              <li key={r.name}>{fmt(t.rankFrom, { rank: r.name, n: whole(r.points) })}</li>
            ))}
          </ul>
        </details>
      </section>

      <h2 className="section-title">{t.next}</h2>
      <ul className="next-goals">
        {closest(awards, 3).map((b) => (
          <li key={b.def.id} className="next-goal">
            <Medal id={b.def.id} level={b.level + 1} levels={b.def.levels.length} size={40} />
            <div>
              <h3>{levelText(b.def, b.level + 1, whole)}</h3>
              <Progress badge={b} />
            </div>
          </li>
        ))}
      </ul>

      <div className="row-between awards-head">
        <h2 className="section-title">{t.badges}</h2>
        <span className="count-pill">
          {done}/{all}
        </span>
      </div>
      {Object.entries(groups).map(([id, label]) => (
        <section key={id} className="badge-group" aria-labelledby={`badges-${id}`}>
          <h3 id={`badges-${id}`} className="field-label">
            {label}
          </h3>
          <ul className="badge-grid">
            {badges
              .filter((b) => b.def.group === id)
              .map((b) => (
                <BadgeTile key={b.def.id} badge={b} />
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function Progress({ badge }: { badge: Badge }) {
  const { value, next, progress, def } = badge;
  if (next === null) return null;
  return (
    <>
      <div className="award-bar small">
        <span style={{ width: percent(progress) }} />
      </div>
      {/* Bei Stufen mit eigenem Namen (Am Korb) sagt die Zahl nichts */}
      {!(def.labels && !def.goal) && <p className="muted">{fmt(t.progress, { value: whole(value), goal: whole(next) })}</p>}
    </>
  );
}

function BadgeTile({ badge }: { badge: Badge }) {
  const { def, level, next } = badge;
  return (
    <li className={`badge-tile${level ? '' : ' locked'}`}>
      <Medal id={def.id} level={level} levels={def.levels.length} />
      <h4>{def.name}</h4>
      <p className="badge-pips" role="img" aria-label={fmt(t.levelAria, { level, levels: def.levels.length })}>
        {def.levels.map((goal, i) => (
          <span key={goal} className={i < level ? 'on' : undefined} />
        ))}
      </p>
      {next === null ? (
        <p className="badge-goal">
          <Check /> {t.complete}
        </p>
      ) : (
        <p className="badge-goal">{fmt(t.goal, { goal: levelText(def, level + 1, whole) })}</p>
      )}
      <Progress badge={badge} />
    </li>
  );
}
