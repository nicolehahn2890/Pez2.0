# Design

Neobrutalismus, nur hell: flache, knallige Flächen aus dem Fischbild, schwarze Rahmen, harte Schatten ohne Unschärfe. Alle Werte stehen in `src/ui/theme/tokens.css`, gemeinsame Bausteine in `src/ui/theme/ui.css`. So sieht die App aus: `docs/app.png`.

## Farben und was sie bedeuten

| Farbe | Bedeutung | Nicht benutzen für |
|---|---|---|
| Gelb | Hauptknopf, Wortmarke, „Übung wählen“, gewählte Übung, Jubel-Banner, „Kraft für den Sprung“ | Nebenknöpfe, schwebende Leisten (Tag C ist gelb) |
| Schwarz | Pausentimer, Zähler, gewählte Woche: hebt sich an jedem Tag ab | große Flächen |
| Cyan | Auswahl (Reiter, Schalter), Sprungteil, große Karten mit Fisch (nächstes Training, Rang), vergangene Wochen im Verlauf | Fortschritt „gut“ |
| Lime | „Satz hinzufügen“, Phasenkarte im Reiter Sprung | Status |
| Pink | aktuelle Woche, Füllung von Fortschrittsbalken und Rang-Ring | Text |
| Orange | nur Basketball und „Am Korb“ | alles andere |
| Grün, Blau, Gelb, Rot | gesteigert, mehr Wdh., gleich, weniger; im Wdh.-Feld: oben, im Bereich, darunter | Dekoration |
| Grau | andere Übung im Verlauf, noch offene Woche | |
| Pink, Cyan, Gelb, Lime, Violett | Tag A bis E, immer zusammen mit dem Buchstaben | |

Text ist Tinte (`--ink`), Nebentext auf Creme abgestuft (`--text-soft`, `--text-mid`), nie weiß auf Farbe. Umgekehrt nur auf schwarzen Flächen (Zähler, gewählte Woche, geschaffte Sprungwoche): Creme, Lime oder die Tagesfarbe. Status nie nur über Farbe zeigen, immer mit Wort, Zahl oder Haken.

## Schrift

- **Bowlby One SC** (`--font-display`) für Titel, Muskelgruppen und Ränge. Nur ein Schnitt, nie fett stellen.
- **Inter** für alles andere.
- Neun Größen von 12 bis 30 px (`--fs-...`). Nichts ist kleiner als 12 px, Eingaben haben immer 16 px.

## Form

- Rahmen `--border-w`, Radien nach Größe: Balken 8, Felder 10, Bilder und Aufklapper 12, Listenkarten und Reiter 14, große Karten 16, Fenster 20, Knöpfe rund.
- Fisch-Gesichter (freigestellt, ohne Rahmen) stehen nur neben „Training geschafft“ und „Woche geschafft“. Welches erscheint, hängt vom Anteil gesteigerter Übungen ab (`src/ui/brand/faces.ts`): alle gesteigert = verliebt, brüllen, staunen, lachen; nichts gesteigert = weinen, wütend, grübeln, genervt. Überall sonst bleibt der Kopf im Rahmen.
- Schatten heißt „kann man drücken“ oder „eigene Karte“. Gesperrte Knöpfe sind flach und blass.
- Abstand in Listen `--gap-list`, zwischen großen Karten `--gap-block`.

## Knöpfe

| Klasse | Wofür |
|---|---|
| `btn btn-primary` | die eine wichtigste Aktion einer Ansicht |
| `btn`, `btn btn-small` | normale Aktion, auch jeder Pausenknopf |
| `btn-quiet` | Schließen, Abbrechen, Zurück |
| `btn btn-icon` | runde Knöpfe mit Zeichen, brauchen `aria-label`; Plus zusätzlich `btn-add` |
| `btn-large`, `btn-block` | Zusatz: größer, volle Breite |
| `exercise-pick` | Übungsauswahl in der Karte; gelb, solange noch keine Übung gewählt ist |

Die Reiter unten sind gleich breite Kacheln mit Zeichen und Wort (`TabIcon`), Zeichen nie allein. Rechts im Kopf der Startseite sitzt nur der Rang-Ring (`RankRing`).

Der Pausentimer schwebt über der Reiterleiste und wird grün, wenn die Pause vorbei ist. Der Jubel-Banner liegt über dem Kopf und verdeckt nie Eingabefelder.

Jede Tippfläche ist mindestens 44 px hoch (`--tap`). Aufklapper (`summary`) sind auf ganzer Breite antippbar und zeigen denselben Pfeil wie Tage und Übungen.

## Eingabefelder

Das Gewichtsfeld zeigt „kg“ hinter der Zahl. Das entfällt, wenn der Platz fehlt: bei einer Spanne wie 105-107, ab 5 Sätzen und unter 360 px Breite. Die Wdh.-Felder müssen breit genug für zwei Ziffern bleiben.

## Balken im Verlauf

Der beste Wert der aktuellen Übung ist voll, die Spanne zum schwächsten füllt zwei Drittel (`barHeight`). Das zeigt den Unterschied absichtlich größer als er ist, deshalb steht immer „von … auf …“ mit echten Zahlen dabei.

## Was Tests prüfen

- `src/ui/theme/tokens.test.ts`: Farben, Schriftgrößen und Radien nur aus Tokens, nichts unter 12 px.
- `tests/e2e/app.spec.ts` („alle Seiten …“): Tippflächen, abgeschnittene Texte, unsichtbare Zähler, Namen aller Knöpfe, keine waagerechte Scrollleiste.
- `npm run lighthouse`: Kontraste und Barrierefreiheit.
