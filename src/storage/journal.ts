// Merkzettel fuer Aenderungen, die noch nicht sicher in der Datenbank stehen. IndexedDB schreibt im Hintergrund: Wer
// etwas antippt und die App im selben Moment schliesst oder neu laedt, verloere den Wert. localStorage schreibt sofort.
// Jede Aenderung steht deshalb zuerst hier und wird nach dem Speichern gestrichen; Reste holt der naechste Start nach.

export interface PendingChange {
  table: string;
  key: string;
  /** Neue Zeile; fehlt sie, wird die Zeile geloescht. */
  row?: object;
}

type Notes = Record<string, PendingChange & { id: string }>;
type Backing = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** null, wenn es localStorage nicht gibt oder der Browser es sperrt: Dann wird ohne Merkzettel gespeichert. */
function browserStorage(): Backing | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const isNote = (x: unknown): x is Notes[string] => {
  const n = x as Partial<Notes[string]> | null;
  return typeof n === 'object' && n !== null && typeof n.id === 'string' && typeof n.table === 'string' && typeof n.key === 'string' && (n.row === undefined || (typeof n.row === 'object' && n.row !== null));
};

export class Journal {
  private count = 0;
  private readonly session = Math.random().toString(36).slice(2);

  constructor(
    private readonly name: string,
    private readonly backing: Backing | null = browserStorage(),
  ) {}

  /** Aenderung notieren. Je Zeile zaehlt nur die neueste. Rueckgabe: Kennung zum Streichen. */
  add(change: PendingChange): string {
    const id = `${this.session}-${++this.count}`;
    this.write({ ...this.read(), [`${change.table}|${change.key}`]: { ...change, id } });
    return id;
  }

  /** Gespeicherte Aenderungen streichen. Eine neuere Aenderung derselben Zeile hat eine andere Kennung und bleibt. */
  remove(ids: string[]): void {
    const notes = this.read();
    const rest = Object.fromEntries(Object.entries(notes).filter(([, n]) => !ids.includes(n.id)));
    if (Object.keys(rest).length !== Object.keys(notes).length) this.write(rest);
  }

  list(): (PendingChange & { id: string })[] {
    return Object.values(this.read());
  }

  private read(): Notes {
    try {
      const raw = JSON.parse(this.backing?.getItem(this.name) ?? '{}') as unknown;
      return typeof raw === 'object' && raw !== null ? Object.fromEntries(Object.entries(raw).filter((e): e is [string, Notes[string]] => isNote(e[1]))) : {};
    } catch {
      return {};
    }
  }

  private write(notes: Notes): void {
    try {
      if (Object.keys(notes).length) this.backing?.setItem(this.name, JSON.stringify(notes));
      else this.backing?.removeItem(this.name);
    } catch {
      // Speicher voll oder gesperrt: Die Datenbank speichert trotzdem
    }
  }
}
