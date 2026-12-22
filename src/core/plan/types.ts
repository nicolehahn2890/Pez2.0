// Datenmodell. Trainingswissen steht nur in data/*.json, hier stehen nur die Formen.

export const DAY_COUNTS = [3, 4, 5] as const;
export type DaysPerWeek = (typeof DAY_COUNTS)[number];

/** Kategorie-ID aus data/plan.json (z. B. "back"). */
export type CategoryId = string;
/** Wdh.-Bereich als "min-max" aus data/plan.json `ranges` (z. B. "8-12"). */
export type RepRange = string;
export const FOCI = ['squat', 'single', 'vertical', 'horizontal', 'pullover', 'press', 'incline', 'lateral', 'rear', 'extension', 'hinge'] as const;
export type Focus = (typeof FOCI)[number];

/** Erste oder zweite Sprungeinheit der Woche. */
export type JumpUnit = 1 | 2;

// ---------- Rohdaten (data/plan.json) ----------

export interface CategoryDef {
  label: string;
  /** Genauere Muskelgruppe fuer Zeilen mit diesem Schwerpunkt (z. B. "Hintere Schulter"); sonst gilt label. */
  focusLabels?: Partial<Record<Focus, string>>;
  /** Zeilen dieser Kategorie, die an einem Tag stehen duerfen. */
  maxPerDay: number;
  /** Anteilige Zaehlung je Muskelpartie (Hauptmuskel 1, Mitarbeit 0,5). */
  muscles: Record<string, number>;
  /** Abweichende Zaehlung fuer Zeilen mit diesem Schwerpunkt (z. B. Schulterdruecken mit Trizeps). */
  focusMuscles?: Partial<Record<Focus, Record<string, number>>>;
}

export interface SlotDef {
  id: string;
  cat: CategoryId;
  range: RepRange;
  sets: number;
  /** Sortiert die Uebungsauswahl (passende zuerst). Die Uebung selbst gibt der Plan nie vor. */
  focus?: Focus;
}

export interface Limits {
  maxFractionalSetsPerMusclePerSession: number;
  maxSetsPerSlot: number;
  /** Dauer jeder normalen Einheit in Minuten [min, max]. */
  sessionMinutes: [number, number];
  /** Kraftuebungen jeder normalen Einheit [min, max]. */
  exercisesPerSession: [number, number];
  /** An so vielen Tagen pro Woche muessen die Muskeln aus priorityMuscles direkt trainiert werden. */
  minFrequencyPriority: number;
}

export interface ProgressionRules {
  cycleWeeks: number;
  /** Ab dieser Woche wird mit dem Vorwert verglichen. */
  compareFromWeek: number;
  /** So viele stagnierende Wochenvergleiche derselben Uebung loesen den Zusatzsatz aus. */
  stagnationComparisons: number;
  autoExtraSets: number;
  /** Der naechste Zyklus beginnt mit so viel Prozent weniger Gewicht [von, bis]. Nur Hinweistext. */
  nextCycleLighterPct: [number, number];
}

export interface Timing {
  setSeconds: number;
  restSeconds: Record<RepRange, number>;
  /** Aufwaermsaetze, Einstellen und Wechsel je Uebung. */
  exerciseSeconds: Record<RepRange, number>;
  /** Sprungteil samt Aufwaermen und Schulter-Aufwaermen in Minuten. */
  jumpMinutes: number;
  shoulderMinutes: number;
}

/** Slot-ID oder Objekt mit abweichenden Saetzen in dieser Wochenart. */
export type TemplateSlotRef = string | { id: string; sets?: number };

export interface TemplateDayDef {
  name: string;
  /** Beginnt mit dieser Sprungeinheit; ohne Angabe mit dem Schulter-Aufwaermen. */
  jump?: JumpUnit;
  slots: TemplateSlotRef[];
  /** Zeilen, die in der Kurzfassung bleiben. */
  short: string[];
}

export interface PlanData {
  schema: 1;
  ranges: RepRange[];
  limits: Limits;
  progression: ProgressionRules;
  timing: Timing;
  /** Obergrenze der Kurzfassung in Minuten. */
  shortMaxMinutes: number;
  shoulderWarmup: string[];
  categories: Record<CategoryId, CategoryDef>;
  /** Muskelpartien, auf die das Ziel (V-Form) gerichtet ist. */
  priorityMuscles: string[];
  /** Saetze pro Woche je Muskelpartie (anteilig) als [min, max]; jede Wochenart muss darin liegen. */
  targets: Record<string, [number, number]>;
  /** Niedrigere Untergrenzen der 3-Tage-Woche: Dort reicht die Zeit nicht fuer alle Muskeln. */
  targetMinThreeDays: Record<string, number>;
  slots: SlotDef[];
  weeks: Record<`${DaysPerWeek}`, { days: TemplateDayDef[] }>;
}

// ---------- Vom Generator erzeugt ----------

/** Eine Zeile im Plan. Die Slot-ID ist der stabile Schluessel fuer Eintraege (cycle:week:slotId). */
export interface PlanRow {
  slotId: string;
  category: CategoryId;
  repRange: RepRange;
  sets: number;
  focus?: Focus;
}

export interface PlanDay {
  /** 0-basiert; Buchstabe A-E fuer Tagesfarbe und Anzeige. */
  index: number;
  letter: string;
  name: string;
  jump?: JumpUnit;
  rows: PlanRow[];
  short: string[];
}

export interface Plan {
  days: DaysPerWeek;
  dayPlans: PlanDay[];
}

// ---------- Uebungsbibliothek (data/exercises.json) ----------

export interface Exercise {
  /** Stabile ID, wird in Eintraegen gespeichert. Nie umbenennen. */
  id: string;
  name: string;
  category: CategoryId;
  /** Benoetigte Ausstattung (alle Eintraege noetig). */
  equipment: string[];
  focus: Focus[];
  /** Empfohlen fuer diesen Plan. */
  star: boolean;
  /**
   * Was das Gewichtsfeld bedeutet: normal; assisted = Gegengewicht (weniger = schwerer);
   * body = Koerpergewicht, das Feld ist Zusatzgewicht und darf leer bleiben.
   */
  load: 'normal' | 'assisted' | 'body';
  /** Haltezeit statt Wiederholungen (Sekunden im Wdh.-Feld). */
  timed: boolean;
  /** "Einstellung: ...\nAusfuehrung: ...", geraeteneutral. */
  tip: string;
}
export type LoadMode = Exercise['load'];

export interface ExercisesData {
  schema: 1;
  equipment: string[];
  /** Schrittweite in kg je Ausstattung; null = eine Stufe bzw. kein Vorschlag. */
  increments: Record<string, number | null>;
  exercises: Exercise[];
}

// ---------- Gespeicherte Daten ----------

/** Eintrag unter dem Schluessel cycle:week:slotId. Der Kontext steht im Eintrag, nie in der Position. */
export interface Entry {
  cycle: number;
  week: number;
  slotId: string;
  /** Tag (0-basiert), an dem die Zeile in dieser Woche lag. Nur fuer Herkunft und Reihenfolge. */
  day: number;
  exerciseId: string;
  /** Gewicht als Text: "40", "27,5", Spanne "40-45". */
  weight: string;
  reps: (number | null)[];
  extraSets: number;
  category: CategoryId;
  repRange: RepRange;
  baseSets: number;
  /** "Nur diese Woche" getauscht: Uebung der Zeile davor. */
  once?: boolean;
  baseExerciseId?: string;
}

export interface Week {
  cycle: number;
  week: number;
  days: DaysPerWeek;
  /** Tage (Buchstaben) in der Kurzfassung. */
  short?: string[];
}

export interface Profile {
  /** Standard-Wochenart; je Woche umstellbar (Week). */
  days: DaysPerWeek;
  equipment: string[];
  /** Eigene Schrittweiten je Ausstattung; sonst data/exercises.json increments. */
  increments: Record<string, number | null>;
  /** ISO-Datum der Einrichtung. */
  createdAt: string;
}

/** Notiz und Geraete-Einstellung je Uebung, gilt fuer alle Wochen und Zyklen. */
export interface ExerciseNote {
  exerciseId: string;
  note: string;
  setting: string;
}

/** Eigene Uebung; laeuft in Steigerung und Verlauf wie jede andere. ID beginnt mit "custom_". */
export interface CustomExercise {
  id: string;
  name: string;
  category: CategoryId;
}
