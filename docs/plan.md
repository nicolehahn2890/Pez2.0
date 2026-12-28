# Trainingsplan

Sätze x Wiederholungen. **Der Plan gibt nur die Muskelgruppe vor, die Übung wird in der App gewählt** (wie in Peach). Der Schwerpunkt der Zeile sortiert die Auswahl: Passende Übungen stehen oben, Empfehlungen haben einen Stern. Belege: `docs/recherche.md`.

## Sätze pro Woche je Muskel

Gezählt wird jede Muskelpartie einzeln: Hauptmuskel 1 Satz, mitarbeitender Muskel 0,5 (so zählt auch Pelland 2026). Fett sind die Partien, auf die das Ziel V-Form gerichtet ist.

| Muskel | 3 Tage | 4 Tage | 5 Tage | Zielbereich (3 Tage: Untergrenze) |
|---|---|---|---|---|
| **Seitliche Schulter** | 13 | 14 | 19,5 | 12 bis 20 |
| **Hintere Schulter** | 11 | 12 | 13 | 12 bis 20 (ab 10) |
| **Latissimus** | 12 | 15 | 18 | 12 bis 20 |
| **Oberer Rücken** | 15,5 | 16 | 19 | 12 bis 20 |
| **Bauch** | 11 | 14 | 16 | 12 bis 20 (ab 10) |
| Brust | 8 | 10 | 10 | 10 bis 16 (ab 8) |
| Quadrizeps | 8 | 11 | 11 | 10 bis 16 (ab 8) |
| Bizeps | 11 | 14 | 18 | 10 bis 20 |
| Trizeps | 9 | 13 | 16,5 | 10 bis 20 (ab 8) |
| Vordere Schulter | 8 | 9 | 12 | 8 bis 14 |
| Beinbeuger | 4 | 8 | 8 | 8 bis 14 (ab 4) |
| Waden | 3 | 8 | 8 | 8 bis 14 (ab 3) |

So kommen die Zielbereiche zustande:

- **Schultern, Rücken, Bauch: 12 bis 20.** Der bei Trainierten am besten belegte Bereich. Gemessen wurde er an Oberschenkel und Armen, für Rücken, Schultern und Bauch ist er übertragen. Ab 18 bis 20 Sätzen wird der Zusatznutzen klein.
- **Brust und Quadrizeps: 10 bis 16, Arme 10 bis 20.** Ab ca. 10 Sätzen ist Muskelaufbau gut belegt. Diese Partien sollen wachsen, aber nicht auf Kosten von Rücken und Schultern.
- **Beinbeuger und Waden: 8 bis 14, vordere Schulter 8 bis 14.** Unterer Rand. Die vordere Schulter arbeitet bei jedem Drücken mit.
- **3-Tage-Woche:** Die Zeit reicht nicht für alles. Schultern und Rücken bleiben im Zielbereich. Beinbeuger (4) und Waden (3) werden nur gehalten, nicht aufgebaut.
- **Je Einheit höchstens 11 Sätze pro Muskel**, darüber ist kein Zusatznutzen erkennbar. Im Plan sind es höchstens 8.
- Der bisherige Umfang der Person ist nicht bekannt. Liegt er höher, passen 5 Tage oder Zusatzsätze (bis 5 je Übung).

`src/core/plan/validate.ts` prüft diese Bereiche für jede Wochenart.

## Standardwoche: 4 Tage

Jeder Tag hat **7 Kraftübungen**. Der Sprungteil kommt dazu und zählt nicht mit. Zusammen 106 Sätze.

| Tag A: Sprung, Beine & Arme | Tag B: Rücken & Schultern | Tag C: Sprung, Beine & Rücken | Tag D: Schultern, Brust & Rücken |
|---|---|---|---|
| Sprungteil | Schulter-Aufwärmen | Sprungteil | Schulter-Aufwärmen |
| Beine 4 x 4-6 | Latissimus 4 x 6-10 | Beine (einbeinig) 4 x 6-10 | Vordere Schulter 4 x 6-10 |
| Beinbeuger 4 x 8-12 | Obere Brust 5 x 6-10 | Beinbeuger & unterer Rücken 4 x 8-12 | Latissimus 4 x 8-12 |
| Seitliche Schulter 4 x 12-15 | Oberer Rücken 4 x 8-12 | Latissimus 3 x 8-12 | Brust 5 x 8-12 |
| Waden 4 x 8-12 | Seitliche Schulter 4 x 12-15 | Hintere Schulter 4 x 12-15 | Oberer Rücken 4 x 8-12 |
| Bizeps 3 x 8-12 | Hintere Schulter 4 x 12-15 | Quadrizeps 3 x 8-12 | Seitliche Schulter 4 x 12-15 |
| Trizeps 3 x 8-12 | Bizeps 3 x 8-12 | Waden 4 x 12-15 | Trizeps 3 x 8-12 |
| Bauch 3 x 8-12 | Bauch 3 x 8-12 | Bauch 4 x 8-12 | Bauch 4 x 8-12 |
| **25 Sätze, ca. 90 Min.** | **27 Sätze, ca. 85 Min.** | **26 Sätze, ca. 90 Min.** | **28 Sätze, ca. 85 Min.** |

Nicht im Plan und nicht in der Auswahl: Hip Thrust, Glute Bridge, Kickbacks, Abduktion, Adduktion. Klassisches Kreuzheben steht in der Auswahl, hat aber keinen Stern.

**Pausen:** 3 Min. bei 4 bis 6 Wiederholungen, 2 Min. bei 6 bis 10, 90 Sek. bei allem darüber. Für Muskelaufbau ist über ca. 90 Sekunden kein weiterer Vorteil belegt, so passen mehr Sätze in 90 Minuten.

## Andere Wochen

Jede einzelne Woche lässt sich umstellen. Auch hier hat jeder Tag 7 Kraftübungen.

### 3 Tage (78 Sätze)

| Tag A: Sprung, Beine & Oberkörper | Tag B: Schultern, Brust & Rücken | Tag C: Sprung, Rücken & Schultern |
|---|---|---|
| Sprungteil | Schulter-Aufwärmen | Sprungteil |
| Beine 4 x 4-6 | Vordere Schulter 4 x 6-10 | Beine (einbeinig) 4 x 6-10 |
| Latissimus 4 x 6-10 | Oberer Rücken 4 x 8-12 | Beinbeuger & unterer Rücken 4 x 8-12 |
| Seitliche Schulter 4 x 12-15 | Obere Brust 5 x 6-10 | Latissimus 4 x 8-12 |
| Brust 3 x 8-12 | Seitliche Schulter 4 x 12-15 | Oberer Rücken 4 x 8-12 |
| Trizeps 3 x 8-12 | Hintere Schulter 4 x 12-15 | Seitliche Schulter 3 x 12-15 |
| Waden 3 x 12-15 | Bizeps 3 x 8-12 | Hintere Schulter 3 x 12-15 |
| Bauch 3 x 8-12 | Bauch 4 x 8-12 | Bauch 4 x 8-12 |
| **24 Sätze, ca. 90 Min.** | **28 Sätze, ca. 90 Min.** | **26 Sätze, ca. 90 Min.** |

### 5 Tage (123 Sätze)

| Tag A: Sprung, Beine & Arme | Tag B: Rücken & Schultern | Tag C: Sprung, Beine & Rücken | Tag D: Schultern, Brust & Rücken | Tag E: Oberkörper extra |
|---|---|---|---|---|
| Sprungteil | Schulter-Aufwärmen | Sprungteil | Schulter-Aufwärmen | Schulter-Aufwärmen |
| Beine 4 x 4-6 | Latissimus 4 x 6-10 | Beine (einbeinig) 4 x 6-10 | Vordere Schulter 4 x 6-10 | Latissimus 3 x 8-12 |
| Beinbeuger 4 x 8-12 | Obere Brust 5 x 6-10 | Beinbeuger & unterer Rücken 4 x 8-12 | Latissimus 3 x 8-12 | Oberer Rücken 3 x 8-12 |
| Seitliche Schulter 4 x 12-15 | Oberer Rücken 4 x 8-12 | Latissimus 3 x 8-12 | Brust 5 x 8-12 | Vordere Schulter 3 x 8-12 |
| Waden 4 x 8-12 | Seitliche Schulter 4 x 12-15 | Hintere Schulter 4 x 12-15 | Oberer Rücken 3 x 8-12 | Seitliche Schulter 4 x 12-15 |
| Bizeps 3 x 8-12 | Hintere Schulter 4 x 12-15 | Quadrizeps 3 x 8-12 | Seitliche Schulter 4 x 12-15 | Bizeps 2 x 8-12 |
| Trizeps 3 x 8-12 | Bizeps 3 x 8-12 | Waden 4 x 12-15 | Trizeps 3 x 8-12 | Trizeps 2 x 8-12 |
| Bauch 3 x 8-12 | Bauch 3 x 8-12 | Bauch 4 x 8-12 | Bauch 3 x 8-12 | Bauch 3 x 8-12 |
| **25 Sätze, ca. 90 Min.** | **27 Sätze, ca. 85 Min.** | **26 Sätze, ca. 90 Min.** | **25 Sätze, ca. 80 Min.** | **20 Sätze, ca. 65 Min.** |

## Steigerung

- 12 Wochen pro Zyklus. Woche 1 ohne Vergleich, danach Vergleich mit der letzten Woche im gleichen Wiederholungsbereich.
- Gewicht geht vor Wiederholungen: Mehr Gewicht gilt als gesteigert, auch mit weniger Wiederholungen.
- Oberes Ende des Bereichs im ersten Satz erreicht: Die App schlägt mehr Gewicht vor.
- Dreimal in Folge kein Fortschritt: Die App schlägt einen Zusatzsatz vor, höchstens 5 Sätze je Übung.
- Die Satzzahl lässt sich bei jeder Übung von Hand ändern, von 1 bis 5. Ein zusätzlicher Satz gilt auch in der Folgewoche, ein abgewählter nur in der einen Woche. Der begründete Umfang oben gilt für die Vorgabe.
- Keine feste Entlastungswoche. Der nächste Zyklus startet mit 5 bis 10 % weniger Gewicht.

## Kurze Einheit

Jeder Tag lässt sich auf „Kurz, bis 45 Min.“ stellen. Dann bleiben der Sprungteil oder das Schulter-Aufwärmen und die 2 bis 4 wichtigsten Übungen des Tages. Die anderen sind an diesem Tag freiwillig.

## Sprungteil (Tag A und C, immer zuerst)

| Phase | Wochen | Inhalt | Umfang je Einheit |
|---|---|---|---|
| 1 Grundlage | 1-4 | Sauber landen, Sprung aus dem Stand, Box Jump, kleine federnde Sprünge | 24 bis 32 Sprünge |
| 2 Kraft & Tempo | 5-8 | Leichte schnelle Kniebeugen, Weitsprung, Sprung mit Anlauf, einbeinige Sprünge | 24 bis 32 Sprünge plus 3 x 4 Kniebeugen |
| 3 Explosiv | 9-12 | Drop Jump vom niedrigen Kasten, maximale Anlaufsprünge | 24 bis 34 Sprünge, Woche 12 die Hälfte |

Abbruchregel: Werden die Sprünge spürbar langsamer oder die Landungen lauter, ist der Sprungteil für heute fertig. Das ist eine Praxisregel.

Fortschritt ohne Zentimeter: Liste "Am Korb" (Netz, Brett, Ring berühren, Ring greifen, Dunk), geschaffte Sprungeinheiten, Kraft in der Beinübung von Tag A (am besten eine Kniebeuge).

## Basketball

Basketball läuft hier als Ausdauer nebenher, nicht als Wettkampf. Es kommt deshalb zum Training dazu: Der Sprungteil bleibt voll, und die Reihenfolge der Tage ändert sich nicht. Eingetragen wird es trotzdem, als Übersicht (Spiele in den letzten 7 Tagen, geplante Termine) und für Punkte und Abzeichen.

Wer sich nach dem Spielen müde fühlt, hält sich an die Abbruchregel des Sprungteils.

## Punkte und Ränge

Belohnt wird, was im Plan steht. Zusätzliche Sätze oder Tage geben keine Punkte, damit niemand für Punkte zu viel trainiert.

| Dafür | Punkte |
|---|---|
| Übung fertig eingetragen | 10 |
| dabei gesteigert | 5 dazu |
| Sprungteil geschafft | 20 |
| Basketball gespielt | 10 |
| alle Trainingstage einer Woche geschafft | 50 |

Ränge: Hering (0), Forelle (400), Hecht (1.500), Barrakuda (3.500), Thunfisch (6.000), Schwertfisch (10.000), Weißer Hai (16.000), Megalodon (24.000). Dazu kommen 14 Abzeichen mit mehreren Stufen in den Gruppen Dranbleiben, Kraft, V-Form sowie Sprung & Basketball. Alle Werte stehen in `data/awards.json`.
