import type { ReactNode } from 'react';
import { faces, type Face } from '../brand/faces';
import head from '../brand/pez-kopf.webp';

/** Fisch neben einer guten Nachricht (Training geschafft, Woche geschafft): mit `face` ein freigestelltes Gesicht, sonst der Kopf im Rahmen. */
export function FishMoment({ title, children, action, face, level: Heading = 'h2' }: { title: string; face?: Face; children: ReactNode; action?: ReactNode; level?: 'h2' | 'h4' }) {
  return (
    <section className="card fish-moment">
      <img className={face && 'fish-face'} src={face ? faces[face] : head} alt="" width={76} height={76} />
      <div className="fish-moment-body">
        <Heading className="card-title">{title}</Heading>
        <p>{children}</p>
      </div>
      {action}
    </section>
  );
}
