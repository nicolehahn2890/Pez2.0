import type { ReactNode } from 'react';
import head from '../brand/pez-kopf.webp';

/** Fischkopf neben einer guten Nachricht (Training geschafft, Woche geschafft). */
export function FishMoment({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card fish-moment">
      <img src={head} alt="" width={76} height={76} />
      <div className="fish-moment-body">
        <h2 className="card-title">{title}</h2>
        <p>{children}</p>
      </div>
      {action}
    </section>
  );
}
