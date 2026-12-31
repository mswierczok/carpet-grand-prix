# Italien · Vom Fliesenkurs zur Riviera

Der Kurs behält die Kurvenfolge des [Ausgangsstands 1068582](https://github.com/mswierczok/carpet-grand-prix/tree/1068582f240421bbb298b0952135c8a9881ea399). Die neue Küste folgt der langen Außenseite der Runde. Die früheren Zimmerwände, das große Spielzeughaus über der Strecke und der schmale Wasserstreifen weichen einem See mit vier gestaffelten Gebirgszügen. Die Insellage ist frei gestaltet.

| Bisher | Neue Streckenwelt |
| --- | --- |
| [![Alte Italien-Strecke](italy/before-desktop-overview.jpg)](italy/before-desktop-overview.jpg) | [![Italien mit Ufer, Hafen und Hangdorf](italy/after-desktop-overview.jpg)](italy/after-desktop-overview.jpg) |

Beide Bilder zeigen das tatsächlich gerenderte Modell senkrecht von oben. Für die Übersicht setzt das Prüfskript die Kamera auf (587, 660, 366,05) und verwendet die nahe Schnittebene der Spielübersicht. Die folgenden Bilder stammen aus der Verfolgungskamera mit Renn-HUD.

## Eine Runde an der Küste

1. **Bucht am See** ab etwa Station 300. Nach der ersten Kehre öffnet sich die rechte Seite. Das helle Flachwasser, Segelboote, Zypressen und die Villen am gegenüberliegenden Ufer greifen das ruhige Bild des Comer Sees auf.
2. **Hafenpromenade** zwischen 530 und 830. Die schnelle Kurve führt an fünf Stegen, Motoryachten, Palmen, Trikoloren und Blumenkästen vorbei. Auf der Innenseite stehen schmale Stadthäuser. Hier konzentriert sich der von Monaco inspirierte Teil der Strecke.
3. **Kap und Abfahrt** zwischen 810 und 1.750. Auf der ersten Kuppe liegt die Straße hoch über dem Wasser. Hinter der Kehre fällt der Blick auf die nächste Steigung und das Dorf. Für den Eindruck der Amalfiküste sorgen die Kalksteinwände, gestaffelte Häuser, Arkaden, Fensterläden, Balkone und Terrakottadächer.
4. **Villenhang** zwischen 1.810 und 2.200. Der zweite Anstieg führt an Gärten und Villen vorbei, bevor die Strecke ins engere Inland zurückkehrt.

| Abschnitt | Bisher | Neue Rennsicht |
| --- | --- | --- |
| Bucht | ![Alte Uferkurve](italy/before-desktop-bay.jpg) | ![Freier Blick auf die Bucht](italy/after-desktop-bay.jpg) |
| Hafeneinfahrt | ![Alte Zufahrt](italy/before-desktop-quay.jpg) | ![Stege und Boote im Rennen](italy/after-desktop-quay.jpg) |
| Promenade | ![Alte Gerade](italy/before-desktop-marina.jpg) | ![Gerade zwischen Stadthäusern und Palmen](italy/after-desktop-marina.jpg) |
| Erste Kuppe | ![Alte Kuppe](italy/before-desktop-vista.jpg) | ![Hochstraße über dem See](italy/after-desktop-vista.jpg) |
| Abfahrt | ![Alte Abfahrt](italy/before-desktop-descent.jpg) | ![Abfahrt in Richtung Dorf](italy/after-desktop-descent.jpg) |
| Zweite Kuppe | ![Bisherige zweite Kuppe](italy/before-desktop-lake.jpg) | ![Blick vom Villenhang](italy/after-desktop-lake.jpg) |

| Mobiles Querformat · 667 × 375, niedrige Qualität | |
| --- | --- |
| ![Mobile Hafenkurve](italy/after-mobile-quay.jpg) | ![Mobile Promenade](italy/after-mobile-marina.jpg) |
| ![Mobile Abfahrt](italy/after-mobile-descent.jpg) | ![Mobiles Dorf](italy/after-mobile-villas.jpg) |

Die [Aufnahmeserie](italy/) enthält alle elf Positionen je Profil und Stand, einschließlich Auffahrt, Kap und Rückweg.

## Fahrbahn und Spielstände

Die Mittellinie misst weiterhin 3.348,14 Spielwelteinheiten. Start, Boxenverlauf, Breite, Zeitmessung, Checkpoints, Qualifying und drei Rennrunden bleiben erhalten. Die bestehenden Kosinusrampen verbinden die Plateaus ohne Knick. Die vorhandene Steigungsphysik liest das Profil. Der Effekt auf die Geschwindigkeit ist damit auf die beiden italienischen Anstiege und Abfahrten beschränkt.

| Beginn · Plateau · Ende entlang der Runde | Höhe bisher | Höhe neu |
| --- | ---: | ---: |
| 810 · 1.180–1.380 · 1.750 | 26 | 38 |
| 1.810 · 1.970–2.010 · 2.200 | 10 | 18 |

Neue Wochenenden erhalten für Italien `landscape: 2`. Gespeicherte Wochenenden ohne Kennung bleiben flach, Version 1 behält 26 und 10. Das vorhandene Feld dient der Versionswahl. Die neuen Kulissen verwenden jeweils die Höhe des geladenen Wochenendes. Zwei während des Rennens auf dem unveränderten Ausgangsstand erstellte Speicherstände (flach und V1) ließen sich nach dem Laden unverändert als JSON exportieren. Die Regressionstests prüfen zusätzlich Qualifying-Speicherstände beider Reliefversionen.

## Licht, Wasser und Detailstufen

- [Küste](../src/rendering/italy-coast3d.js) und [Dorf](../src/rendering/italy-village3d.js) teilen eine Höhenabfrage auf den tatsächlichen Dreiecken. Sie dient den Fundamenten, der Platzierung und der Wassertiefe. Häuser und Vegetation berücksichtigen benachbarte Straßenarme und die Boxenzufahrt. Das Gelände wird beim Aufbau erzeugt.
- Der Fassadenatlas bündelt Fensterläden, Bögen, Mauerwerk und Ziegel. Nahe Geländer, Stützen, Schirme und Pflanzen nutzen die vorhandenen Instanzgruppen. Kleine Details wechseln mit Hysterese, die Silhouetten bleiben bestehen. Die Szenerie nutzt die vorhandenen Normal-, Rauheits- und Kontaktschattenkarten. Auf niedriger Qualität entfallen die Schattenkarte und Material-Normalmaps an Land.
- [Wasser](../src/rendering/italy-water3d.js) liegt auf einer Ebene bei −2,2. Eine einmal berechnete Tiefentextur mit 256 × 192 Proben färbt die Ufer türkis und tiefes Wasser blau. Zwei bewegte Abtastungen der Wellenkarte verzerren das Spiegelbild. Fresnel-Gewichtung, Sonnenreflex und die Sichtweite bestimmen die Mischung.
- Der bestehende [Three.js-Reflector](../src/rendering/worlds3d.js) liefert ein gemeinsames planares Bild. Mittel nutzt 256² Pixel und lässt Fahrzeuge und die vom Ufer verdeckten Fahrbahnteile aus. Hoch nutzt 512² Pixel. Die Steuerung prüft Blickfeld, Entfernung, Kamerabewegung und Zeit. Bei ruhiger Fahrt werden Bilder bis etwa 18 bzw. 30 Hz erneuert, bei großen Kamerasprüngen sofort. In der Übersicht, am Start und im inneren Rückweg entfällt der Pass. Niedrig, dynamisch reduzierte Auflösung und fehlende Float-Unterstützung nutzen eine winkelabhängige Himmelsfarbe mit Wellen und Tiefenverlauf.

## Fahrtests

[Messskript](../scripts/measure-italy.js) mit identischer Startliste pro Vergleich, Team t13, Fahrer d012, Kampagnenprofil, Expert und Seeds 4171 bis 4173. Ein automatisierter Fahrer steuert den Spielerplatz. Die Messung endet erst mit 13 nach Zielzeit sortierten Ergebnissen und drei abgeschlossenen Runden je Fahrzeug.

| Seed | Erstes Ziel V1 / V2 in s | Letztes Ziel V1 / V2 in s |
| --- | ---: | ---: |
| 4171 | 93,576 / 93,574 | 100,984 / 102,511 |
| 4172 | 93,672 / 93,667 | 101,235 / 102,292 |
| 4173 | 93,678 / 93,670 | 100,973 / 101,210 |
| Mittel | 93,642 / 93,637 | 101,064 / 102,004 |

**78 Zieleinläufe, 234 Fahrzeugrunden, kein Wandkontakt** in dieser Stichprobe. Die letzte Zielzeit lag im Mittel 0,94 s später. Die globale Expert-Abstimmung blieb unverändert.

| Station | Fahrzeugrunden mit Verkehrskontakt V1 | V2 |
| --- | ---: | ---: |
| 0–420 | 17 | 9 |
| 420–810 · Hafen | 2 | 2 |
| 810–1.750 · Kap | 9 | 16 |
| 1.750–2.200 · Villen | 6 | 8 |
| 2.200–Ziel | 44 | 41 |

Je Abschnitt zählt ein Fahrzeug pro Runde höchstens einmal. Beide beteiligten Fahrzeuge können zählen. Die erste Hangpassage bleibt wegen der höheren Zahl an Kontakten ein Beobachtungspunkt. Drei Seeds reichen für keine allgemeine Aussage über die Unfallhäufigkeit.

Die [Geometrieprüfung](../tests/unit/italy-coast.test.js) tastet den Boden alle zwei Einheiten unter der Mittellinie und beiden Asphalträndern ab. Die höchste Differenz zum Höhenprofil beträgt +0,003, die Fahrbahn liegt auf +0,07. Die geprüften Eckpunkte der Fassaden und des Hafenmeshs haben mindestens 2,21 bzw. 0,83 Einheiten Abstand zum äußeren Fahrkorridor einschließlich der zusätzlichen Reserve an der Boxenzufahrt. Acht Stichproben auf der Wasserseite bei Querabstand 65 liegen unter dem Wasserspiegel. Häuser und Ufer bekommen keine zusätzlichen Kollisionskörper.

## WebGL-Kosten und sichtbare Reflexion

Das [Prüfskript](../scripts/review-italy.js) nutzt die Tastatureingaben des Browserpiloten, den echten Rennzustand und das normale Kameramodell. Es überspringt zwischen den Stationen die meisten Zeichenvorgänge und setzt die Kameraglättung vor der Aufnahme zurück. Damit zeigen die Bilder tatsächliche Fahrsituationen. Sie prüfen keine kontinuierliche Kamerabewegung bei Gerätegeschwindigkeit.

An elf Stationen pro Profil wurden bei möglichst gleicher Position die Renderer-Zähler einschließlich aller ausgeführten Pässe ausgelesen. Fahrzeugpositionen, Blickwinkel und verdeckte Bereiche können zwischen zwei Läufen abweichen. Die Werte sind jeweils Median / Maximum. Die Dreieckszahlen zählen auch mehrfach gezeichnete Objekte.

| Chromium 155 mit SwiftShader | Draw Calls | Dreiecke | Geometrien | Texturen |
| --- | ---: | ---: | ---: | ---: |
| [960 × 540 · Mittel vorher](italy/before-desktop.json) | 140 / 157 | 47.883 / 72.295 | 137 / 137 | 34 / 34 |
| [960 × 540 · Mittel nachher](italy/after-desktop.json) | 146 / 159 | 55.235 / 89.637 | 112 / 112 | 34 / 34 |
| [667 × 375 · Niedrig vorher](italy/before-mobile.json) | 140 / 160 | 42.545 / 68.694 | 132 / 133 | 32 / 32 |
| [667 × 375 · Niedrig nachher](italy/after-mobile.json) | 130 / 142 | 43.785 / 65.950 | 112 / 112 | 31 / 31 |

Bei mittlerer Qualität beanspruchen Küste und Spiegelung zusammen mehr Dreiecke und Zeichenaufrufe. Die Abfahrt liegt nahe an 90.000 Dreiecken. Mobil sank die Spitze bei den Zeichenaufrufen von 160 auf 142, während der Median der Dreiecke um rund 3 % stieg. Auf Niedrig meldeten alle elf Stationen eine Reflexionsreichweite von null.

Für das folgende Experiment läuft der Renderer zweimal bei festem Rennzustand. Beim zweiten Bild blendet eine ausschließlich im Prüf-Browser gesetzte Uniform das planare Bild aus. Wellen, Tiefenkarte und Himmelsfarbe bleiben aktiv. Gezählt werden Pixel, deren absolute RGB-Abweichung in Summe über 12 liegt.

| Station · Mittel | Pixel mit sichtbarem Unterschied |
| --- | ---: |
| Hafeneinfahrt | 20.326 |
| Marina | 10.433 |
| Erste Kuppe | 20.416 |
| Kap | 25.737 |

Die Gegenprobe misst den Bildbeitrag der Spiegelung. Sie isoliert keine GPU-Zeit. Die Rohwerte `syncMs` sind die Dauer eines erneuten Bildaufbaus einschließlich Playwright-Aufruf und synchronem Auslesen eines Pixels. Der Median aus je drei Wiederholungen an Marina und erster Kuppe lag vor / nach dem Umbau bei 4.999 / 3.889 ms und 6.452 / 3.405 ms auf Mittel sowie 2.080 / 2.641 ms und 1.295 / 1.010 ms auf Niedrig. Die gemeinsam genutzten CPU-Kerne, parallele Tests und ein bei unveränderter Kamera wiederverwendetes Spiegelbild beeinflussen diese Werte stark. Daraus lassen sich weder Geräte-FPS noch ein allgemeiner Geschwindigkeitsgewinn ableiten.

## Browser und Grenzen

Die WebGL-Rennen mit Tastaturpilot endeten in beiden Profilen mit 13 gewerteten Fahrzeugen, je drei absolvierten Runden und gültiger letzter Runde. Der Spielerplatz erreichte das Ziel nach 105,955 s auf dem Desktop und 108,066 s im mobilen Querformat. Das sind einzelne Läufe mit unterschiedlichem Verkehr. Der separate Qualifying-Test mit fliegender Runde und automatischer Startaufstellung bestand in beiden Chromium-Profilen im 2D-Fallback.

Der WebGL-Test für die Startansicht mit 13 Autos auf Qualität Auto ergab 146 Zeichenaufrufe, 58.145 Dreiecke und 110 Geometrien in Desktop-Chromium sowie 145, 50.126 und 109 im emulierten Pixel-7-Profil. Beide liegen unter den Projektgrenzen von 190 Zeichenaufrufen, 90.000 Dreiecken und 160 Geometrien.

Die Sichtprüfung umfasst die elf Fahrpositionen und die Draufsicht. Die mobile Emulation ersetzt weder ein gemessenes GPU-Profil auf einem Telefon noch einen Safari-Test auf iOS. Auch eine manuelle Langzeitfahrt, thermische Drosselung und ein vollständiger Leistungsvergleich der hohen Qualitätsstufe bleiben offen.

## Reproduktion

```sh
npm test -- tests/unit/italy-coast.test.js tests/unit/italy-relief.test.js tests/unit/road-terrain.test.js
node scripts/measure-italy.js
npm run check:arcade-data
npm run check:arcade3d-engine
npm run build:offline
npm run serve:test
```

In einem zweiten Terminal mit installiertem Playwright-Chromium ausführen. Für einen Systembrowser kann `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` gesetzt werden. Für den Vergleich denselben Aufnahmebefehl gegen einen zweiten Server mit dem unveränderten Stand 1068582 und dem Label `before` aufrufen. Der Vorher-Datensatz endet nach den elf Vergleichsstationen.

```sh
node scripts/review-italy.js 4173 after both docs/italy
npx playwright test tests/browser/qualifying.spec.js -g 'auf italy' --project=chromium --project=mobile-chromium
CGP_ENV_TEST_IDS=italy CGP_ENV_ARTIFACT_DIR=/tmp/italy-webgl npx playwright test tests/browser/calendar-environments.spec.js -g '21 Themen' --project=chromium --project=mobile-chromium
```
