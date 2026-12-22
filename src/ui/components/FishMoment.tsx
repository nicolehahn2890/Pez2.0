import type { ReactNode } from 'react';
import head from '../brand/pez-kopf.webp';

/** Fischkopf neben einer guten Nachricht (Training geschafft, Woche geschafft). */
export function FishMoment({ title, children, action, level: Heading = 'h2' }: { title: string; children: ReactNode; action?: ReactNode; level?: 'h2' | 'h4' }) {
  return (
    <section className="card fish-moment">
      <img src={head} alt="" width={76} height={76} />
      <div className="fish-moment-body">
        <Heading className="card-title">{title}</Heading>
        <p>{children}</p>
      </div>
      {action}
    </section>
  );
}
