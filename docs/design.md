# Design

Neobrutalismus, nur hell: flache, knallige Flächen aus dem Fischbild, schwarze Rahmen, harte Schatten ohne Unschärfe. Alle Werte stehen in `src/ui/theme/tokens.css`, gemeinsame Bausteine in `src/ui/theme/ui.css`.

## Farben und was sie bedeuten

| Farbe | Bedeutung | Nicht benutzen für |
|---|---|---|
| Gelb | Hauptknopf, Wortmarke, „Übung wählen“, Jubel-Banner | Nebenknöpfe, schwebende Leisten (Tag C ist gelb) |
| Schwarz | Pausentimer, Zähler, gewählte Woche: hebt sich an jedem Tag ab | große Flächen |
| Cyan | Auswahl (Reiter, Schalter), Sprungteil | Fortschritt „gut“ |
| Pink | aktuelle Woche, Füllung von Fortschrittsbalken und Rang-Ring | Text |
| Orange | nur Basketball | alles andere |
| Grün, Blau, Gelb, Rot | gesteigert, mehr Wdh., gleich, weniger; im Wdh.-Feld: oben, im Bereich, darunter | Dekoration |
| Pink, Cyan, Gelb, Lime, Violett | Tag A bis E, immer zusammen mit dem Buchstaben | |

Text ist Tinte (`--ink`), Nebentext auf Creme abgestuft (`--text-soft`, `--text-mid`), nie weiß auf Farbe. Umgekehrt nur auf schwarzen Flächen (Zähler, gewählte Woche, geschaffte Sprungwoche): Creme, Lime oder die Tagesfarbe. Status nie nur über Farbe zeigen, immer mit Wort, Zahl oder Haken.

## Schrift

- **Bowlby One SC** (`--font-display`) für Titel, Muskelgruppen und Ränge. Nur ein Schnitt, nie fett stellen.
- **Inter** für alles andere.
- Neun Größen von 12 bis 30 px (`--fs-...`). Nichts ist kleiner als 12 px, Eingaben haben immer 16 px.

## Form

- Rahmen `--border-w`, Radien nach Größe: Felder 10, Listenkarten 14, große Karten 16, Fenster 20, Knöpfe rund.
- Schatten heißt „kann man drücken“ oder „eigene Karte“. Gesperrte Knöpfe sind flach und blass.
- Abstand in Listen `--gap-list`, zwischen großen Karten `--gap-block`.

## Knöpfe

| Klasse | Wofür |
|---|---|
| `btn btn-primary` | die eine wichtigste Aktion einer Ansicht |
| `btn`, `btn btn-small` | normale Aktion, auch jeder Pausenknopf |
| `btn-quiet` | Schließen, Abbrechen, Zurück |
| `btn btn-icon` | runde Knöpfe mit Zeichen, brauchen `aria-label` |

Die Reiter unten sind gleich breite Kacheln mit Zeichen und Wort (`TabIcon`), Zeichen nie allein. Rechts im Kopf der Startseite sitzt nur der Rang-Ring (`RankRing`).

Jede Tippfläche ist mindestens 44 px hoch (`--tap`). Aufklapper (`summary`) sind auf ganzer Breite antippbar und zeigen denselben Pfeil wie Tage und Übungen.

## Balken im Verlauf

Der beste Wert der aktuellen Übung ist voll, die Spanne zum schwächsten füllt zwei Drittel (`barHeight`). Das zeigt den Unterschied absichtlich größer als er ist, deshalb steht immer „von … auf …“ mit echten Zahlen dabei.

## Was Tests prüfen

- `src/ui/theme/tokens.test.ts`: Farben, Schriftgrößen und Radien nur aus Tokens, nichts unter 12 px.
- `tests/e2e/app.spec.ts` („alle Seiten …“): Tippflächen, abgeschnittene Texte, unsichtbare Zähler, Namen aller Knöpfe, keine waagerechte Scrollleiste.
- `npm run lighthouse`: Kontraste und Barrierefreiheit.
