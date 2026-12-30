# Frankreich V3 · Vineyard Grand Prix

![Streckenvergleich mit echten Fahrwegen, Boxengasse, Sektoren und Startlinie](france-v3/vergleich.svg)

Die Draufsicht zeigt beide Strecken im gleichen Maßstab. `node scripts/france-map.js` liest die versionierten Polylinien aus `Surface`, den Boxenweg aus `g.pit` und die Kellerachse aus `fork.at`. Der Pfeil zeigt jeweils die Fahrtrichtung. Die Strichstärken der Karte vereinfachen die Aufweitungen.

| Merkmal | V2 | V3 |
|---|---|---|
| Start und Ziel | (463,45 / 360,25) | (648 / 690), Richtung Osten |
| Hauptlinie in Welteinheiten | 3.322,20 | 3.720,50 |
| Anfahrt im fliegenden Qualifying | bestehende Auswahl | 220 Einheiten vor der Linie |
| Rennen | 3 Runden | 3 Runden |

| V2 auf `a641111` | V3 |
|---|---|
| ![Übersicht V2](france-v3/v2-desktop-overview.jpg) | ![Übersicht V3](france-v3/v3-desktop-overview.jpg) |
| ![Start V2](france-v3/v2-desktop-grid.jpg) | ![Start V3](france-v3/v3-desktop-grid.jpg) |
| ![Weinberg V2](france-v3/v2-desktop-slope.jpg) | ![Abfahrt V3](france-v3/v3-desktop-slope.jpg) |

## Fahrwege und Wertung

Alle 13 Startplätze liegen zwischen x = 530 und 626 auf der südlichen Geraden. Das Feld steht versetzt bei y = 684 und 696. Die Boxengasse zweigt bei (414 / 699) ab, verläuft an den Garagen entlang und mündet bei (772 / 699). Die bestehende PitLane-Regel begrenzt auf 80 km/h. Der Generator hält die Boxenmauer als eigenes geschlossenes Polygon und lässt den automatischen Quertrenner an der Ausfahrt weg. Die Zeitlinie reicht über beide Fahrbahnen.

Nach der Auffahrt auf 42 Einheiten Höhe liegt die Teilung bei (996 / 552). Der Weg links folgt einem weiten Bogen nach Westen. Rechts liegt die Kellerachse zunächst 14,75 Einheiten neben der Hauptachse. Der Keller hat 26 Einheiten lichte Fahrbahnbreite, die Hauptstraße regulär 35,75. Die Einfahrt und die Ausfahrt sind auf 55,5 Einheiten aufgeweitet. Nach der Zusammenführung bei (996 / 142) folgen 60 Einheiten Gerade und eine Linkskurve mit rund 38 Einheiten Radius.

Die gemeinsame Fortschrittskoordinate läuft von 413,99 bis 907,00. Der Keller nutzt auf diesem Abschnitt rund 95,07 % der Weglänge der Hangroute. Die Projektion rechnet reale Bogenlänge in Hauptstreckenfortschritt um. Die Steigung auf dem kürzeren Weg bezieht sich auf seine tatsächliche Länge. Der Fahrer wählt durch die seitliche Position am Eingang. Beim Fahren, Rücksetzen und Laden ergibt sich der Weg aus Position und Fortschritt. Die Tore der Sektoren liegen nach der Zusammenführung bei 36 % und 68 % der Runde. Die normale Vorwärtsprüfung der Zeitmessung gilt für beide Wege.

Neue Wochenenden verwenden `circuit: 3`. Der Vergleich mit `a641111` ergab dieselben gespeicherten Signaturen für Frankreich ohne Versionskennung (`247c5474`) und V2 (`2288d91a`). Die bisherigen Datenobjekte sind unverändert. Die Auswahl der aktuellen Version und die Abfrage der Streckenversion berücksichtigen V3. Es gibt kein neues Speicherfeld.

## Fahrversuche

`node scripts/measure-france.js` vergleicht pro Linienvariante zwei Solofahrten mit identischem Kampagnenprofil t13 und Expert-Steuerung. Start bei −22, Physik mit 120 Hz, Eingaben mit 30 Hz, Messung von Linie zu Linie. Die drei Paare unterscheiden sich durch die gewählte Spur. Sie sind deterministisch und keine Schätzung der Streuung menschlicher Rundenzeiten.

| Spur | Links | Rechts | Mehrzeit im Keller |
|---|---:|---:|---:|
| 0 | 35,451 s | 35,787 s | 0,336 s |
| 1 | 35,484 s | 35,788 s | 0,304 s |
| 2 | 35,520 s | 35,847 s | 0,327 s |

Alle sechs Runden blieben ohne Wand- oder Randkontakt. Die kürzere Kellerroute war in diesen Versuchen etwas langsamer. Auf der gemeinsamen Bremsstrecke sank die Geschwindigkeit von 114,95 auf 84,36 bis 84,66 km/h. Die Bremsdauer betrug 0,200 s links und 0,233 s rechts. Die lokale Kurvenvorschau und die Verkehrsprüfung in `FranceAI` greifen nur im Bereich der V3-Teilung und ihrer Anschlusskurve. Im offenen Mittelstück der Hangroute gilt die normale Überhol- und Verteidigungslogik.

### Verkehr und Zusammenführung

Je Startwert fuhren 13 Fahrzeuge drei Runden. Der Test erfasst den tatsächlich befahrenen Weg zwischen den Portalen pro Fahrzeug und Runde, prüft die Zielreihenfolge und verlangt 39 vollständige Durchfahrten pro Rennen. Die KI wählt vor der Abzweigung anhand des Fahrerindex eine bevorzugte Route. Wenn Verkehr die Einfahrt versperrt, ist ab der Trennung die tatsächlich erreichte Spur maßgeblich.

| Startwert | KI links / rechts | Erstes und letztes Ziel | Fahrzeugrunden mit Wandkontakt |
|---|---:|---:|---:|
| 4171 | 28 / 8 | 104,884 bis 112,331 s | 3 |
| 4172 | 26 / 10 | 104,888 bis 111,534 s | 2 |
| 4173 | 27 / 9 | 105,206 bis 111,607 s | 3 |

Alle 39 Starter kamen ins Ziel. Vom Ausgangsportal bis 65 Einheiten nach der Zusammenführung gab es in diesen Läufen keinen Fahrzeugkontakt. Im weiteren Bereich ab 110 Einheiten vor der Teilung gab es auf acht von 117 Fahrzeugrunden Wandkontakte, darunter bei t08 jeweils in Runde eins. Die Messung zählt betroffene Fahrzeugrunden, keine einzelnen Physikschritte. Die drei Startwerte belegen keine generelle Kollisionsfreiheit.

Zusätzlich wurden zehn parallele Anfahrten der Zusammenführung mit Versätzen von −10 bis +10 und zwei Geschwindigkeiten geprüft. Es gab keinen Kontakt zwischen den beiden Fahrzeugen. Bei der schnelleren Variante streifte die vereinfachte Testlenkung die Begrenzung. Drei gesteuerte Boxendurchfahrten erreichten die Hauptstraße ohne Wandkontakt, jeweils mit einer Zeitlinienüberfahrt und einem einzelnen als Rand gewerteten Simulationsschritt am Übergang. Die separaten Übergangstests für die Kellerroute blieben auf der Fahrbahn.

## Gestaltung und Kamera

![Schrägansicht aus der WebGL-Szene mit beiden tatsächlich befahrbaren Wegen](france-v3/v3-desktop-estate.jpg)

Die Schrägansicht nutzt eine separate Prüfkamera in der Browser-Testkopie.

Das Referenzfoto gab die geschwungene Pflanzrichtung, die Staffelung zweier Straßen und das warme Gegenlicht vor. Die Weinreihen folgen dem Hang und den Trockenmauern zwischen den Wegen. Am Start stehen Weingut, Boxen, Zuschauer und Tribünen. Die Gewölberippen folgen der gekrümmten Kellerachse. Das Licht der Wandlampen ist in die Oberflächenfarben eingerechnet. So entstehen Lichtinseln, ohne eine dynamische Lichtquelle pro Fassregal zu benötigen. Animierte Staubpunkte, Fassringe und Balken gliedern den Innenraum.

Der bestehende Renderer liefert Normalen-, Rauheits- und AO-Texturen, gerichtete Schatten und qualitätsabhängige Detailstufen. Die Kellerkamera senkt sich vor dem Portal und bleibt unter dem Gewölbe. Die Sichtprüfung verwendet die normale Verfolgungskamera an festen Stationen einer Kopie des Renderzustands. Die Streckenübersicht ist die Spielübersicht. Die Bilder zeigen keine frei gezeichnete Strecke.

| Stelle | Desktop | Mobiles Querformat |
|---|---|---|
| Startfeld | ![Start](france-v3/v3-desktop-grid.jpg) | ![Start mobil](france-v3/v3-mobile-grid.jpg) |
| Teilung | ![Teilung](france-v3/v3-desktop-fork.jpg) | ![Teilung mobil](france-v3/v3-mobile-fork.jpg) |
| Hangroute | ![Links](france-v3/v3-desktop-slope.jpg) | ![Links mobil](france-v3/v3-mobile-slope.jpg) |
| Weingut | ![Tor](france-v3/v3-desktop-portal.jpg) | ![Tor mobil](france-v3/v3-mobile-portal.jpg) |
| Keller | ![Gewölbe](france-v3/v3-desktop-vault.jpg) | ![Gewölbe mobil](france-v3/v3-mobile-vault.jpg) |
| Ausfahrt | ![Ausfahrt](france-v3/v3-desktop-exit.jpg) | ![Ausfahrt mobil](france-v3/v3-mobile-exit.jpg) |
| Zusammenführung | ![Zusammenführung](france-v3/v3-desktop-merge.jpg) | ![Zusammenführung mobil](france-v3/v3-mobile-merge.jpg) |

## Renderingkosten und Grenzen der Messung

Chromium mit SwiftShader, Desktop 960 × 540 auf „medium“ und emuliertes Smartphone 667 × 375 mit Touch auf „low“. Für den Start wird das vollständige Feld dargestellt. Die anderen festen Kamerapositionen zeigen den eigenen Wagen ohne Verkehr. V2 und V3 haben unterschiedliche Streckenverläufe und damit unterschiedliche Sichtfelder. Am Hang wurden jeweils repräsentative Stellen ausgewählt.

| Profil und Ansicht | Draw Calls | Dreiecke | Geometrien | Texturen | Synchroner Abruf in ms |
|---|---:|---:|---:|---:|---:|
| Desktop V2 Start | 156 | 71.181 | 130 | 33 | 16.927 |
| Desktop V3 Start | 142 | 75.862 | 111 | 31 | 6.859 |
| Desktop V2 Hang | 87 | 41.253 | 138 | 34 | 17.187 |
| Desktop V3 Hang | 74 | 39.068 | 117 | 33 | 5.115 |
| Desktop V3 Keller | 76 | 68.848 | 119 | 33 | 9.847 |
| Mobil V2 Start | 156 | 70.151 | 125 | 31 | 4.316 |
| Mobil V3 Start | 142 | 74.786 | 111 | 29 | 7.709 |
| Mobil V2 Hang | 87 | 37.961 | 132 | 32 | 3.685 |
| Mobil V3 Hang | 74 | 36.530 | 117 | 31 | 3.713 |
| Mobil V3 Keller | 74 | 55.780 | 117 | 31 | 5.842 |

Am Start sinkt die Zahl der Zeichenaufrufe um 14 und die Dreieckszahl steigt um knapp 7 %. Beide neuen Startansichten bleiben unter 190 Aufrufen, 90.000 Dreiecken und 160 Geometrien. Die Werte der letzten Spalte sind der Median dreier synchroner Bildabrufe einschließlich WebGL-Auslesen eines Pixels und Playwright-Kommunikation. Die Software-Rasterung teilte sich die CPU mit wechselnden Testlasten. Die deutlich schwankenden Zeiten lassen weder auf eine Beschleunigung noch auf die Bildrate auf Hardware schließen. Ein physisches Smartphone und eine Desktop-GPU standen für diese Messung nicht zur Verfügung.

Rohdaten für [Desktop V2](france-v3/v2-desktop.json), [Desktop V3](france-v3/v3-desktop.json), [Mobil V2](france-v3/v2-mobile.json), [Mobil V3](france-v3/v3-mobile.json) und [Fahrversuche](france-v3/fahrten.jsonl).

## Prüfungen wiederholen

- `npm run check:arcade-data` prüft die generierten Daten. `npm test -- tests/unit/france-v3.test.js tests/unit/france-items-v2.test.js tests/unit/road-terrain.test.js` prüft unter anderem Startfeld, Sektoren, Portale, Checkpoint im Gewölbe und die älteren Streckenversionen.
- `node scripts/measure-france.js` liefert die sechs Solofahrten und drei Feldversuche im JSONL-Format.
- `npx playwright test tests/browser/qualifying.spec.js tests/browser/race-duration.spec.js --grep 'auf france'` fährt das fliegende Qualifying und das Dreirundenrennen über Tastatureingaben. Der Testfahrer zielt im Qualifying und in der zweiten Rennrunde auf die rechte Spur.
- Für die Aufnahmen `npm run serve:test` starten und in einem zweiten Terminal `node scripts/review-france.js 4173 /tmp/france-bilder` ausführen. Für V2 denselben Aufnahmecode auf einen zweiten Testserver mit dem unveränderten Stand `a641111` richten und dessen Port angeben. Bei lokal installiertem Chromium kann der Pfad über `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` gesetzt werden. Die JPEG-Dateien zeigen die Spielleinwand in ihrer internen Auflösung ohne HTML-Bedienelemente.
