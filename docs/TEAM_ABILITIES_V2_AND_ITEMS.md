# Teamfähigkeiten V2 und Eventbelohnungen

Basis ist PR #74, Commit `0a1489a1d0c70b980dc9c0c47565fc43be250c79`. PR #75 führte Format 3 ein. Für neue Runs gilt inzwischen [Format 4](#startfähigkeiten-ab-format-4). Nur Redwood ist zum Start freigeschaltet. Die Tests verwenden isolierte Teamstände. Kein Menüschalter verändert die Freischaltung.

## Fähigkeiten

Die sieben situativen Rennwirkungen gelten für das jeweilige Spieler- und KI-Auto mit [unveränderten V1-Schwellen und Timern](TEAM_ABILITIES_V1.md). Alle anderen Effekte und Entscheidungen gehören allein dem Spieler. Die KI fährt mit ihrem Fahrzeug-V2-Profil, Fahrer-V5 und RunProgression V1 der Strecke. Sie erhält weder ein Inventar noch Ausgleichsboni.

| Team | Spielbare Wirkung | KI |
| --- | --- | --- |
| Vauclair | Das Rennorakel meldet die geplante Linie des nächsten relevanten Gegners innerhalb 35 m, einschließlich Verteidigung innen oder außen. | – |
| Alderwick | Der Konstrukteur verbindet einmal zwei kompatible Teile desselben Angebots zu je 70 %. | – |
| Falkenheim | Sektor-Poker vor dem Wochenende annehmen. Sektor 2 der ersten Rennrunde ohne Fahrzeug-, Wand- oder Ausfahrtkontakt durchfahren. Bei Weiterkommen eine vierte Option am betretenen Folgeevent. | – |
| Bellarossa | Die Rote Mauer reduziert die seitliche Verdrängung bei geeignetem Kontakt um 30 %. | ja |
| Eisenbach | Entwicklungslabor erhöht positive Werkstattboni um 10 % ihres Ausgangswerts. | – |
| Orange | Querdenker erhöht bei passendem Lenkeinschlag in langsamen engen Kurven die Lenkreaktion um 3 %. | ja |
| Ragos | Rhythmuswechsel erhöht nach einer schnellen Schikane 1,5 s lang die Lenkreaktion um 2 % und den Grip um 1 %. | ja |
| Mugan | Der Jäger erhöht beim Beschleunigen hinter einem nahen Gegner die Beschleunigung um 1,5 %. | ja |
| Lincoln | Improvisationstalent liefert bei jedem Event vier Optionen für eine Wahl. | – |
| Panther | Raubtierreflex liefert nach Kurvenbremsung beim Herausbeschleunigen 1,2 s lang 2 % zusätzliche Beschleunigung. | ja |
| Rivage | Windschattenpirat multipliziert ausschließlich den gültigen Windschatteneffekt mit 1,25. | ja |
| Vespera | Mut zur Lücke erhöht beim Nebeneinanderfahren Lenkreaktion und Beschleunigung um je 1 %. | ja |
| Redwood | Werkstattwunder gewährt nach jedem bestandenen Nichtfinale genau eine Wahl zwischen Beschleunigung, Bremskraft und Grip mit je +0,75 %. Maximal drei Wahlen. | – |

Das HUD verwendet den aktiven Simulationszustand, die Orakelmeldung, die Sektorprüfung oder beim Aufstellen die wirksamen Redwood-Verbesserungen. Der Build-Dialog zeigt die dauerhaften und aktuell gültigen Beiträge. Bis einschließlich Format 3 bleiben Startfähigkeiten ohne Wirkung.

## Katalog 1

Jede Gruppe hat vier unterschiedliche Einträge, damit Lincoln und Falkenheim in jeder Kategorie eine echte vierte Option erhalten können. Damit umfasst der erste Katalog 20 Belohnungen. Angaben in Prozent des jeweiligen Fahrzeugwerts.

| Event | ID | Name und ggf. Rolle | Wirkung |
| --- | --- | --- | --- |
| Werkstatt | injection | Einspritzung | Beschleunigung +1,5 |
| | brakes | Sportbremsen | Bremskraft +2 |
| | suspension | Radaufhängung | Lenkreaktion +1,5 |
| | tires | Haftreifen | Grip +1,5 |
| Training | apex | Scheitelpunkt | Grip +1 |
| | turn | Einlenken | Lenkreaktion +2 |
| | trail | Bremsdosierung | Bremskraft +1,5 |
| | slalom | Slalom | Lenkreaktion +1 und Grip +0,5 |
| Rekrutierung | lea | Lea, Motorentechnikerin | Beschleunigung +1 |
| | noa | Noa, Reifeningenieur | Grip +1 |
| | mira | Mira, Aerodynamikerin | Höchsttempo +0,75 |
| | leo | Leo, Mechaniker | Bremskraft +1 und Lenkreaktion +0,5 |
| Deal | boost | Überdruck | Beschleunigung +2,5 und Grip −1 |
| | wing | Flacher Flügel | Höchsttempo +1,5 und Grip −1 |
| | downforce | Abtrieb | Grip +2,5 und Höchsttempo −0,75 |
| | bias | Bremsbalance | Bremskraft +3 und Lenkreaktion −1 |
| Service | warm | Reifen vorwärmen | Grip +2 |
| | tune | Motor abstimmen | Beschleunigung +2 |
| | pads | Beläge einfahren | Bremskraft +2,5 |
| | align | Spur einstellen | Lenkreaktion +3 |

## Auswahl und Speicherung

- `src/data/run-rewards.js` zieht mit einem separaten 32-Bit-Generator aus dem Run-Seed. A/B enthalten Werkstatt und Training. C/D/E verteilen Service, Crew und Deal. F/G verwenden die vertauschten Außenkategorien von C/E. Auf allen sechs Routen ist jede Kategorie höchstens einmal erreichbar. Pro Knoten werden alle vier Einträge ohne Zurücklegen gezogen. Nur die Anzeige der vierten Option hängt von Team und Sektorergebnis ab. So ändern Zusatzoptionen keine späteren Ziehungen.
- Jede bestätigte Wahl schreibt eine Entscheidung und wechselt zum nächsten Rennknoten. Der Konstrukteur speichert beide Komponenten-IDs in einer Entscheidung, das Originalangebot und einen Beleg für genau einen Inventarplatz. Er kann aufgespart werden. Crew ist ausgeschlossen. Service-Hybride gelten weiterhin nur für das nächste Wochenende. Auch negative Effekte werden mit 0,7 multipliziert. Das Labor nutzt die ursprünglichen positiven Werkstattwerte genau einmal. Sportbremsen ergeben so 2,2 %.
- Crew und normale Teile addieren ihre Beiträge bis Run-Ende. Service speichert die eindeutige Folgestrecke in `onlyTrack`. Ihr Abschluss in der Ergebnishistorie markiert den Verbrauch. Eine erneute Anzeige des abgeschlossenen Wochenendes behält dessen gespeicherte Werte. Ein Reload und das bestätigte Zurücksetzen desselben Wochenendes verbrauchen keine zweite Vorbereitung.
- Das Format-3-Modell bindet Katalog 1 und den Wochenenddeskriptor `teamAbilities.version = 2`. Das bisherige Zustandsjournal der Teamfähigkeit bleibt bei Version 1. `TeamAbilities.current` liefert die aktuellen Beschreibungen, `get` weiterhin die V1-Regeln. Format 2 verwendet die bisherigen Testangebote und den Wochenenddeskriptor 1. Format 1 bleibt ohne Teamwirkungen. Der RunStore-Schlüssel und die Exporthülle bleiben unverändert. `tests/fixtures/format2-before-items.json` ist ein unveränderter Testexport vom Stand #73, erzeugt mit Seed 4171 und d012 vor Veröffentlichung von #74.
- Beim Laden rekonstruiert der Validator Angebote, Inventar, Crew, Beleg und wirksame Parameter. Abweichungen werden abgelehnt. Neue Katalogwerte oder veränderte Ziehungen benötigen eine neue Inhaltsversion. Die alten Messungen prüfen die zugehörigen Quellen aus #74 und den jeweiligen früheren Baselines.
- Pro Parameter gilt `Basis × (1 + Werkstattwunder + Summe gültiger Item- und Crew-Effekte)`. Der Deskriptor akzeptiert pro Item-Summe −2 bis +7,5 %, zusätzlich höchstens +2,25 % durch Redwood. Ein gültiger Run muss exakt die katalogberechneten Werte besitzen. `VehiclePerformance.develop` wirkt einmal auf das Spielerprofil für Rennen und Qualifying. Handling beeinflusst beide Lenkreaktionen, Grip die maximale Querbeschleunigung. Die bestehenden situativen Fähigkeiten setzen danach an. Sportbremsen und eine Redwood-Bremswahl liefern zusammen +2,75 %.

## Messfahrt und Kontrollen

`node scripts/measure-run-rewards.js campaign` fährt einen neuen Redwood-Run. Die Modi `bare` und `items` sind Vergleichswochenenden mit identischer Eingabepolitik und denselben Gegnerstufen. Sie isolieren die Beiträge ohne die verpflichtenden Werkstattentscheidungen im Spiel zu umgehen. Die Dateien in [team-abilities](team-abilities/) enthalten die vollständigen Messreihen mit Suffix `-v2.json`.

Redwood GP, S. Colbe (d012), Seed 42, Anfängerfeld, Testfahrer mit Expert-Steuerbefehlen bei 30 Hz, native 120-Hz-Physik, fliegendes Qualifying und drei Rennrunden mit 13 tatsächlichen Zieleinläufen. Der Testfahrer gibt ausschließlich Lenkung, Gas und Bremse vor. Kein Eingriff in Zeiten, Positionen oder Fahrzeuge. Nach jedem Event lief der neue Stand erneut durch RunStore.

| Stufe | Neu wirksam | Ohne Build | Nur Events | Events und Werkstatt | Qualifying mit beidem |
| --- | --- | --- | --- | --- | --- |
| 1 Bahrain | Basis | 100,095 s P1 | 100,095 s P1 | 100,095 s P1 | 32,849 s |
| 2 Kanada | A Einspritzung | 93,093 s P1 | 92,941 s P1 | 92,899 s P1 | 30,528 s |
| 3 England | D Lea | 89,861 s P5 | 90,019 s P5 | 89,933 s P5 | 28,185 s |
| 4 Japan | G Motor abstimmen | 126,099 s P4 | 125,641 s P4 | 127,642 s P6 | 40,236 s |

Redwood wählte dreimal Beschleunigung. Der Gesamtbonus stieg von 0 auf 2,25, 4 und schließlich 6,75 %. P5 in England erfüllte die Grenze genau. Japan endete 6,632 Sekunden hinter dem Sieger. Die schnellste Qualifying-Runde der drei Japan-Varianten führte im Verkehr zur langsamsten Rennzeit. Der Vergleich belegt weder eine allgemeine Gewinnwahrscheinlichkeit noch eine optimale Kombination. Weitere Seeds und menschliche Fahrten sind für eine belastbare Balancebewertung nötig. Das Spiel prüft im Finale weiter ausschließlich P1.

In Bahrain lösten alle sieben Rennfähigkeiten aus. Die native Vauclair-Kontrolle (`oracle`, Expertenfeld, drei Sekunden Bremsbefehl zu Beginn des Qualifyings) registrierte beide Verteidigungshinweise. Die isolierten Teamtests fahren Bahrain mit Alderwick, Falkenheim, Eisenbach und Lincoln und prüfen die gespeicherte Folgeentscheidung. Die Katalogprüfung vergleicht alle 20 Belohnungen im Renn- und Qualifyingprofil und alle zwölf gegnerischen Profile. Die bestehenden Strecken- und Speicherprüfungen decken die sechs Routen, Wiederaufnahme und das Archiv ab.

## Reproduktion

```sh
npx vitest run tests/unit/run-rewards.test.js tests/unit/team-abil*.test.js tests/unit/roguelite-run.test.js tests/unit/run-progression.test.js
npx playwright test tests/browser/team-abilities.spec.js tests/browser/run-progression.spec.js
npm run build:offline
npm run build:arcade-offline
```

Die Browserprüfung verwendet Desktop-Chromium und mobile Chromium-Emulation. Eine Prüfung auf einem echten iPhone steht aus.

## Bildprüfung

[Redwood vor Japan, 393 × 852](team-abilities/build-mobile-v2.webp) · [Desktop, 1366 × 768](team-abilities/build-desktop-v2.webp) · [Werkstatt](team-abilities/items-desktop-v2.webp) · [Alderwick im Offline-Build, 320 × 568](team-abilities/hybrid-mobile-v2.webp)

Die beiden Redwood-Ansichten stammen aus dem über „Kampagne fortsetzen“ geladenen Teststand vor Japan. Reproduktion mit `node scripts/measure-run-rewards.js campaign --export` nach dem Offline-Build. Der optionale JSON-Export liegt unter `dist/redwood-before-final.json`. Im separaten Alderwick-Test bleiben beide Komponenten bis zur Bestätigung unverbraucht. Escape und Reload erhalten das Angebot. Nach Bestätigung bleibt ein Hybrid mit +1,05 % Beschleunigung und +1,4 % Bremskraft.

## Startfähigkeiten ab Format 4

Drei Angebote aus demselben Seed, eine dauerhafte Wahl vor Bahrain. Die Werte gelten in jedem Qualifying und Rennen. Sie addieren sich nur beim Spieler zu den Event- und Werkstattwerten. „Mut zum Start“ wirkt bei jeder Beschleunigung.

| Startfähigkeit | Wirkung |
| --- | --- |
| Ruhige Hand | +1,5 % Lenkreaktion einschließlich Rückstellung |
| Improvisation | +1,5 % Bremskraft |
| Teamgeist | +1 % Kurvengrip |
| Technikblick | +0,5 % Höchsttempo |
| Mut zum Start | +1 % Beschleunigung |
| Gute Vorbereitung | +0,75 % Bremskraft und +0,5 % Kurvengrip |

Die bisherigen Auswahl-IDs bleiben stabil. Der Wochenend-Deskriptor `teamAbilities` V3 enthält die gewählte ID zusätzlich zu den unveränderten V2-Werten. `RunRewards.withStart` berechnet die Summe aus dem Katalog für Build-Dialog und Fahrzeugprofil. Das Inventar enthält keine zweite Kopie des Bonus. Ein abweichender Auswahlschlüssel im laufenden Wochenende scheitert an der Validierung. Formate 1–3 werden nicht migriert.

### Vergleich mit PR #75

`tests/fixtures/format3-before-start.json` stammt aus `19e1a96`, erzeugt vor der Änderung mit Redwood, d012, Seed 42 und gestartetem Bahrain-Qualifying. Der Test prüft den unveränderten Export und die Wiederaufnahme. Die früheren Messbefehle bleiben auf Format 3 festgelegt.

Nach dem Offline-Build schreibt `node scripts/measure-run-rewards.js campaign --starts` den neuen Lauf nach `dist/start-abilities.json`. Gleiche Eingabestrategie, Seed 42, drei Runden, gleiche Werkstatt und Items wie [im Vergleichslauf](team-abilities/campaign-v2.json).

| Rennen | Format 3 ohne Startbonus | Format 4 mit Technikblick |
| --- | --- | --- |
| Bahrain | 100,095 s P1 | 99,601 s P1 |
| Kanada | 92,899 s P1 | 92,691 s P1 |
| England | 89,933 s P5 | 89,785 s P5 |
| Japan | 127,642 s P6 | 121,481 s P1 |

Ein einzelner Seed zeigt die Wirkung im Verkehr. Die Zeitdifferenz in Japan hängt auch vom Rennverlauf ab und ist kein garantierter Zeitgewinn. Die Werte sind ein erster Balancevorschlag.

[Auswahl und Build bei 320 × 568](team-abilities/start-mobile.webp) · [Auswahl am Desktop](team-abilities/start-desktop.webp)
