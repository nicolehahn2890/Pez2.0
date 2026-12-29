# Pez

Trainings-App (installierbare Web-App, iPhone zuerst): V-Form (Schultern, Rücken, Bauch) und Sprungkraft für Basketball, mit Steigerung in 12-Wochen-Zyklen. Nur deutsch, nur hell, alle Daten bleiben auf dem Gerät.

- Live: https://nicolehahn2890.github.io/Pez2.0/ (GitHub Pages, baut bei jedem Push auf `main`, siehe `.github/workflows/ci.yml`)
- Trainingsplan mit Begründung: `docs/plan.md`, Belege: `docs/recherche.md`, Design-Regeln: `docs/design.md`, so sieht die App aus (mit erfundenen Werten): `docs/app.png`

## Befehle

```bash
npm ci
npm run dev
npm run check      # Lint, Typen, Tests, Build
npm run test:e2e   # Browser-Tests gegen dist/ (vorher bauen); in der Sandbox PW_CHROMIUM_PATH=/opt/pw-browsers/chromium und -- --trace off
npm run lighthouse # Barrierefreiheit und Best Practices mindestens 0,95
```

## Aufbau

- `data/*.json`: das gesamte Trainingswissen (`plan`, `exercises`, `jump`) sowie Punkte, Ränge und Abzeichen (`awards`). Änderungen am Training nur hier; `src/core/plan/data.test.ts` prüft die Regeln aus dem Plan. Zahlen, die auch in `docs/plan.md` stehen (Sätze, Sprünge, Punkte), dort mitändern.
- `src/core/`: reine Funktionen ohne React und ohne Speicher. `plan` (Wochenplan bauen und prüfen), `progression` (Vergleich, Steigerung, Vererbung, Zyklus, Verlauf samt Balkenhöhe), `jump` (Sprungteil, Basketball eintragen), `awards` (Punkte, Fisch-Ränge, Abzeichen; Daten in `data/awards.json`).
- `src/storage/`: IndexedDB (Dexie, Datenbank `pez`), Backup, Migrationen. `journal.ts` notiert jede Änderung zuerst in localStorage (`pez_pending`), weil IndexedDB beim sofortigen Schließen der App Werte verliert; der nächste Start holt sie nach. Neue Schreibwege immer über `write()` in `dexie.ts`. Eingabefelder speichern beim Tippen (`onChange`), nie erst beim Verlassen (`onBlur`).
- `src/ui/state/`: `store` (Daten), `model` (daraus Abgeleitetes), `actions` (alle Änderungen), `ui` (Reiter, Woche, offener Tag, Pausentimer in localStorage `pez_ui`), `awards` (Erfolge aus den Einträgen).
- `src/ui/screens/`: die vier Reiter `Today` (Plan), `Jump` (Sprung), `Progress` (Verlauf, darin `Awards`), `More` (Mehr) sowie `Welcome`. `src/ui/components/`: Bausteine, die mehrere Seiten nutzen oder die einzeln stehen (Kopf, Reiterleiste, Pausentimer, Jubel-Banner, Fenster).
- `src/i18n/de.json`: alle Texte der Oberfläche.
- `tests/e2e/app.spec.ts`: Browser-Tests in zwei iPhone-Breiten. Jeder Push auf `main` läuft durch Lint, Typen, Tests, Browser-Tests und Lighthouse; nur wenn alles grün ist, geht er online.
- `src/ui/theme/tokens.css`: einzige Stelle mit Farbwerten, Schriftgrößen und Radien; Komponenten nutzen `var(--...)` (ein Test prüft das). Was welche Farbe und welcher Knopf bedeutet: `docs/design.md`.
- `art/pez-original.webp`: Fischmotiv, `art/pez-gesichter.webp`: zwölf Gesichter. `node scripts/make-art.mjs` erzeugt daraus Bilder, App-Icons und die einzelnen Gesichter (`src/ui/brand/gesichter/`). Welches Gesicht bei „Training geschafft“ und „Woche geschafft“ erscheint, regelt `src/ui/brand/faces.ts` (nach Anteil gesteigerter Übungen, innerhalb der Gruppe abwechselnd).

## Feste Regeln

- **Alles direkt auf `main`** committen und pushen. Keine anderen Branches und keine Pull Requests, auch wenn eine Session einen `claude/...`-Branch vorgibt.
- **Einträge hängen an Zeilen-IDs** (`cycle:week:slotId`, z. B. `1:3:legs_4-6_a`). Zeilen-IDs, Übungs-IDs, Sprung-IDs und Korb-IDs nie umbenennen, sonst verschwinden gespeicherte Werte.
- Ändert sich die Form gespeicherter Daten: `SCHEMA_VERSION` erhöhen, Migration mit Test schreiben, Backup-Prüfung anpassen.
- **Jede Zeile hat Minus und Plus für Sätze**: von 1 bis `maxSetsPerSlot`, auch unter die Vorgabe des Plans (`extraSets` darf negativ sein). Zusätzliche Sätze gelten auch für die Folgewoche, ein abgewählter Satz nur für die eine Woche. Der Wert eines abgewählten Satzes ist gelöscht; Plus bringt ihn nur zurück, solange die Karte offen ist.
- **Verglichen wird ab Woche 2** mit derselben Übung im selben Wiederholungsbereich. Gewicht geht vor Wiederholungen. Eine Spanne wie `40-45` zählt mit dem Mittelwert. Bei assistierten Übungen ist weniger Hilfe besser.
- **Der Plan gibt keine Übungen vor, nur Muskelgruppen** (Wunsch, wie Peach). Eine Zeile ohne eigene Wahl bleibt leer („Übung wählen“); die Wahl gilt für die nächsten Wochen und den nächsten Zyklus. `focus` in `data/plan.json` bestimmt die genaue Muskelgruppe („Hintere Schulter“, `focusLabels`) und sortiert die Auswahl. Empfehlungen sind Sterne, nie eine Vorbelegung.
- **Umfang wird je Muskelpartie begründet**, nie geschätzt: `targets` in `data/plan.json` (Sätze pro Woche, Hauptmuskel 1, Mitarbeit 0,5; seitliche, hintere, vordere Schulter sowie Latissimus und oberer Rücken einzeln), Belege in `docs/recherche.md`. `validatePlan` prüft jede Wochenart. Wer Sätze ändert, zieht `docs/plan.md` nach.
- **Tage und Übungsauswahl klappen auf derselben Seite auf** (Wunsch, wie Peach), kein neues Fenster und keine eigene Seite: `Today` öffnet höchstens einen Tag (`DayPanel`), darin höchstens eine Auswahl (`ExercisePicker` in der Karte). Kleine Fenster (`Sheet`) nur für Rückfragen, Wochenwahl, Trainingstage und Basketball.
- **Effekte in React nie direkt `scrollIntoView` zurückgeben lassen** (`() => el.scrollIntoView()`): Neue Browser liefern ein Promise, React hält es für eine Aufräumfunktion und die Seite stürzt ab.
- **Erfolge werden immer aus den Einträgen berechnet**, nie als eigener Stand gespeichert (`awardsOf` in `src/ui/state/awards.ts`). Gemerkt wird nur, was schon gefeiert wurde (`celebrated` in `pez_ui`), deshalb Abzeichen-IDs und die Reihenfolge der Stufen nicht ändern. Keine Punkte für zusätzliche Sätze oder Tage: Belohnt wird der Plan, nicht möglichst viel. Der Jubel-Banner liegt über dem Kopf und verdeckt nie Eingabefelder.
- **7 Kraftübungen an jedem Tag** (`exercisesPerSession`). Der Sprungteil kommt dazu und zählt nirgends als Kraftübung mit.
- **Sprungteil** steht immer zuerst (Tag A und C). **Basketball kürzt und verschiebt nichts** (Wunsch: Es läuft als Ausdauer nebenher): Es wird nur zur Übersicht eingetragen und gibt Punkte. `half` und `replaced` stehen nur noch in früher gespeicherten Sprungeinheiten und gelten dort nur, wenn die Einheit begonnen, von Hand gewählt oder an einem früheren Tag entfallen ist.
- Keine Sprunghöhe in Zentimetern abfragen. Fortschritt zeigen „Am Korb“ und die Beinübung von Tag A.
- Keine Hip Thrusts, Kickbacks, Abduktion oder Ähnliches (`validateLibrary` lehnt sie ab). Klassisches Kreuzheben steht in der Auswahl, hat aber keinen Stern.
- Das Repository ist öffentlich: keine Namen, Körperdaten oder Trainingswerte von Personen einchecken.
- Schriftgröße in Eingabefeldern mindestens 16 px, sonst zoomt iOS.
