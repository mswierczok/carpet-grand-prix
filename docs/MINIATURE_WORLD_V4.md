# Miniature World V4 – acht Kampagnenwelten

Vergleich mit [main vor Phase 1](https://github.com/mswierczok/carpet-grand-prix/tree/fb04846fed1d472b351e70f38de30a9317c4bd5d). Die acht Vorlagen dienten als Gestaltungsreferenzen. Die Texturen, Schilder und Gebäude entstehen lokal. Die übrigen 14 Strecken laden keine V4-Kulisse.

## Fahrbahn und Spielstände

Neue Wochenenden in Bahrain, Kanada, England, Frankreich und Italien speichern die optionale Profilkennung `landscape: 1`. Ein vorhandenes Wochenende ohne diese Kennung behält beim Laden, bei der Rückkehr zur Karte und beim Neustart sein ursprüngliches Profil. Wochenend- und Sessionkennung müssen übereinstimmen. Frankreich bleibt auf der horizontalen Variante V2. Das Profil ändert weder die Weglänge noch die Sektoren.

`src/racing/japan-road.js` enthält die Höhenzeilen in Streckeneinheiten. Jede Zeile beschreibt Anfang, Kuppenbeginn, Kuppenende, Ende und Höhe. Cosinus-Rampen schließen mit flacher Tangente an. Die vorhandene Terrain- und Brückenlogik liefert Höhe und Nickwinkel für Fahrzeug, Kontakte, Leitplanken, Straßennetz und Verfolgerkamera. Die bestehende Hangabtriebskraft wirkt auf den neuen Steigungen für das ganze Feld. Dadurch können sich Rundenzeiten verändern. Kurvengrip, KI, Racecraft, Fahrzeugwerte, Spezial-Items und Kamerazoom bleiben unverändert.

## Gestaltung und Umsetzung

| Strecke | Fahrerisches Highlight und Gestaltung |
|---|---|
| Bahrain | Zwei Wellen bei 1.450 und 1.595 mit Höhen 5,1 und 6,1 statt 4,4 und 5,3. Sandrillen im Material, geschichtete Felsen, trockene Büschel und Staub am Fahrbahnrand. |
| Kanada | Herbstwald mit mehrfarbigen, strukturierten Kronen, Laubfall, Felsgruppen und einem Holzdeck bei 2.700. Der Fluss läuft zwischen den Stützen unter der 14 Einheiten hohen Fahrbahn. |
| Korea | Die bestehende Bergstraße führt vom bewachsenen Felsgrat über die Klippe in das Stadtviertel. Terrassen, Balkonbrüstungen und bepflanzte Vorplätze ergänzen die bestehenden Geschäftssockel, Brücken und Türme. |
| Frankreich | Von der 23 Einheiten hohen Kuppe führt die Abfahrt bis 1.900 durch den Weinberg. Versetzte Rebzeilen mit Pfählen, Zypressen und Steinmauern folgen dem Gelände. Dorf mit Kirchturm und Häusern mit Fensterläden. |
| England | Die erste Kuppe trägt eine Steinbrücke über dem Bach bei 1.050. Hecken, Mauerkronen, Giebelhäuser und Schornsteine begleiten die zweite Kuppe bei 1.850. |
| Russland | Beide Viadukte und die Kathedrale bleiben erhalten. Schneekanten, gemauerte Stadthäuser, kahle Bäume, bereifte Tannen und kalter Dunst rahmen die geräumte Straße ein. |
| Italien | Küstenplateau von 1.180 bis 1.380 auf Höhe 26. Gestaffelte Häuser, Ziegeldächer, Balkone, Felsufer, Hafenstege und sechs Boote am bewegten türkisfarbenen Wasser. |
| Japan | Nachtfahrt zwischen Leuchtschildern mit nassem Asphalt. Die bestehende Tunnelkurve bleibt 33 Einheiten tief. Regen und Gischt enden im geschlossenen Teil. [Tunnel](world-v4/after/japan-tunnel.jpg) · [Ausfahrt](world-v4/after/japan-exit.jpg) · [Party-Modus](world-v4/after/japan-boost.jpg) |

## Rendering

- `worlds3d.js` baut pro Strecke eine Geländefläche mit deterministischer Höhenvariation, gemischten Vertexfarben und auslaufenden Rändern auf. Straßenabstand und Ufer bestimmen die freien Korridore. Die bestehende Materialbibliothek liefert Normalen, Rauheit, AO und gerichtete Schatten. Die Blattbeleuchtung nutzt den Winkel zum Sonnenlicht und eine lokal erzeugte Laubtextur.
- Ein Atlas mit acht gemalten Fassaden und einer Leuchtschriftzeile versorgt den Häuserbestand. Wiederkehrende Bauteile verwenden Instancing in 64 × 64 großen Zellen. Ein konservativer Sichtkegel prüft die Zellgrenzen. Nur beim Wechsel der sichtbaren Zellen oder Detailstufe werden die Instanzdaten für bis zu fünf gemeinsame Zeichenaufrufe aktualisiert. Nahe Details werden bei Bedarf initialisiert. Distanzschwellen mit Hysterese reduzieren die Kronengeometrie und blenden kleine Bauteile aus. Straße, Seilbegrenzung und Landschaft nutzen zusätzlich räumliche Indexlisten in 48er-Zellen. Bei jedem Dreieck berücksichtigt die Sichtprüfung alle drei Eckpunkte. Bei unveränderter Sichtmenge bleiben die GPU-Puffer erhalten. Die Übersicht und das Profil Hoch verwenden die vollständigen Abschnitte für Fernsicht, Spiegelungen und statische Schatten. Nur Hoch berechnet zusätzliche gerichtete Schatten der neu gruppierten Gebäude, Felsen und Pflanzen. Das bestehende Korea-System behält seine eigenen Sichtbarkeitstests.
- Wasser nutzt bewegte Kaustiken und einen blickwinkelabhängigen Fresnel-Anteil. Japan übernimmt den vorhandenen Fahrbahnshader. Ein zur Ladezeit aus den tatsächlichen Schildpositionen gemaltes Lichtband liefert farbige Reflexe pro Straßenseite. Die Pfützenmaske verändert Glanz, Lichtanteil und Tropfenringe. Die Reflexe sind eine Näherung ohne zweite Szenenkamera. Fahrzeuge und Passanten werden darin nicht gespiegelt.
- `weather3d.js` bewegt wiederverwendete Instanzen mit Simulationszeit und Fahrzeugtempo. Die Reifengischt berücksichtigt Position, Pfützennähe und Entfernung. Der Tunneleffekt verwendet die tatsächliche überdachte Länge. Das geschlossene Stück erhält keine Niederschlagsinstanzen. Farbe, Nebel und Licht gehen über die bestehende Three.js-Pipeline mit ACES, optionalem Bloom und dem Phase-0-Bewegungseffekt. Regen und Schnee haben keine eigene Physik.
- Niedrig reduziert Niederschlag und Sichtweiten. Mittel nutzt gefilterte Schatten und Materialdetails. Hoch behält die erweiterten Studio-Effekte. Die bestehende Automatik bleibt aktiv. Bei Streckenwechsel werden Geometrien und Instanzpuffer freigegeben. Materialien und Texturen gehören zum streckenbezogenen Materialspeicher.


## Bildvergleich

Die Bilder in den ersten zwei Spalten zeigen die gleiche Position auf der jeweiligen Strecke. Alle weiteren Ansichten lassen sich in Originalgröße öffnen. Die Fahraufnahmen verwenden den WebGL-Renderer der Rennseite ohne HTML-Bedienelemente.

| Strecke | Vorher | Nachher | Übersicht | Verfolger | Detail | Start | Fahrt mobil |
|---|---|---|---|---|---|---|---|
| Bahrain | ![Vorher Bahrain](world-v4/before/bahrain-mobile.jpg) | ![Nachher Bahrain](world-v4/after/bahrain-mobile.jpg) | [Karte](world-v4/after/bahrain-overview.jpg) | [Fahrt](world-v4/after/bahrain-chase.jpg) | [Nahaufnahme](world-v4/after/bahrain-detail.jpg) | [Feld](world-v4/after/bahrain-grid.jpg) | [V3](world-v4/drive-base/bahrain-running.jpg) · [V4](world-v4/drive-final/bahrain-running.jpg) |
| Kanada | ![Vorher Kanada](world-v4/before/canada-mobile.jpg) | ![Nachher Kanada](world-v4/after/canada-mobile.jpg) | [Karte](world-v4/after/canada-overview.jpg) | [Fahrt](world-v4/after/canada-chase.jpg) | [Nahaufnahme](world-v4/after/canada-detail.jpg) | [Feld](world-v4/after/canada-grid.jpg) | [V3](world-v4/drive-base/canada-running.jpg) · [V4](world-v4/drive-final/canada-running.jpg) |
| Korea | ![Vorher Korea](world-v4/before/korea-mobile.jpg) | ![Nachher Korea](world-v4/after/korea-mobile.jpg) | [Karte](world-v4/after/korea-overview.jpg) | [Fahrt](world-v4/after/korea-chase.jpg) | [Nahaufnahme](world-v4/after/korea-detail.jpg) | [Feld](world-v4/after/korea-grid.jpg) | [V3](world-v4/drive-base/korea-running.jpg) · [V4](world-v4/drive-final/korea-running.jpg) |
| Frankreich | ![Vorher Frankreich](world-v4/before/france-mobile.jpg) | ![Nachher Frankreich](world-v4/after/france-mobile.jpg) | [Karte](world-v4/after/france-overview.jpg) | [Fahrt](world-v4/after/france-chase.jpg) | [Nahaufnahme](world-v4/after/france-detail.jpg) | [Feld](world-v4/after/france-grid.jpg) | [V3](world-v4/drive-base/france-running.jpg) · [V4](world-v4/drive-final/france-running.jpg) |
| England | ![Vorher England](world-v4/before/england-mobile.jpg) | ![Nachher England](world-v4/after/england-mobile.jpg) | [Karte](world-v4/after/england-overview.jpg) | [Fahrt](world-v4/after/england-chase.jpg) | [Nahaufnahme](world-v4/after/england-detail.jpg) | [Feld](world-v4/after/england-grid.jpg) | [V3](world-v4/drive-base/england-running.jpg) · [V4](world-v4/drive-final/england-running.jpg) |
| Russland | ![Vorher Russland](world-v4/before/russia-mobile.jpg) | ![Nachher Russland](world-v4/after/russia-mobile.jpg) | [Karte](world-v4/after/russia-overview.jpg) | [Fahrt](world-v4/after/russia-chase.jpg) | [Nahaufnahme](world-v4/after/russia-detail.jpg) | [Feld](world-v4/after/russia-grid.jpg) | [V3](world-v4/drive-base/russia-running.jpg) · [V4](world-v4/drive-final/russia-running.jpg) |
| Italien | ![Vorher Italien](world-v4/before/italy-mobile.jpg) | ![Nachher Italien](world-v4/after/italy-mobile.jpg) | [Karte](world-v4/after/italy-overview.jpg) | [Fahrt](world-v4/after/italy-chase.jpg) | [Nahaufnahme](world-v4/after/italy-detail.jpg) | [Feld](world-v4/after/italy-grid.jpg) | [V3](world-v4/drive-base/italy-running.jpg) · [V4](world-v4/drive-final/italy-running.jpg) |
| Japan | ![Vorher Japan](world-v4/before/japan-mobile.jpg) | ![Nachher Japan](world-v4/after/japan-mobile.jpg) | [Karte](world-v4/after/japan-overview.jpg) | [Fahrt](world-v4/after/japan-chase.jpg) | [Nahaufnahme](world-v4/after/japan-detail.jpg) | [Feld](world-v4/after/japan-grid.jpg) | [V3](world-v4/drive-base/japan-running.jpg) · [V4](world-v4/drive-final/japan-running.jpg) |

## Native Rennen

Ein kontrollierter Durchlauf je Strecke mit Seed 42, Experte, Redwood und automatisiertem Fahrer. 120 Hz Physik, 30 Hz Eingaben. Das Messwerkzeug spielt für die späteren Veranstaltungen die erreichbaren Raketenentscheidungen ein. Bahrain beginnt ohne Rakete. Es handelt sich um einzelne Rennwochenenden mit passenden Kampagnenprofilen. Damit wird keine menschliche Erfolgsquote gemessen. Alle 13 Fahrzeuge absolvierten in jedem Lauf das Qualifying und drei Rennrunden. Alle Zeiten in Sekunden.

| Strecke | Pole | Ziel P1 | Ziel P13 | Kontakte im Feld |
|---|---:|---:|---:|---:|
| Bahrain | 31.622 | 96.788 | 104.754 | 113 |
| Kanada | 29.847 | 91.174 | 97.341 | 78 |
| Korea | 34.173 | 103.810 | 112.453 | 22 |
| Frankreich | 30.378 | 92.436 | 97.228 | 74 |
| England | 26.995 | 82.598 | 91.145 | 49 |
| Russland | 37.224 | 114.059 | 118.627 | 18 |
| Italien | 30.037 | 91.513 | 99.032 | 34 |
| Japan | 38.405 | 116.321 | 126.716 | 50 |

## Messungen

Die Bilder und Messdaten stammen vom Stand 2b11811 vor der abschließenden Bündelung der Instanzen. Der mobile Browserlauf mit Streckenwechsel ergab vor der Optimierung bis zu 208 Aufrufe. Nach der ersten Bündelung lagen die Aufrufe im Budget, die Startansicht erreichte im Desktop-Test noch 118.797 Dreiecke. Daraufhin kam die räumliche Filterung der Dreiecke hinzu. Für den optimierten Stand prüft die CI weiterhin die Obergrenzen von 190 Aufrufen und weniger als 90.000 Dreiecken in der Startansicht. Die Zeitwerte sind keine Nachmessung der letzten Optimierung.

Chromium mit SwiftShader in der Cloud, 393 × 852 CSS-Pixel, DPR 1, Profil Mittel. Messpunkt nach 136 Eingabeschritten mit Vollgas ab dem Countdown. Pro Szene vier synchronisierte Renderaufrufe mit WebGL-Readback. Die Tabelle nennt den Median der verstrichenen Zeit in Millisekunden. Jeweils Ausgangsstand → Phase 1. Die verlinkten JSON-Dateien enthalten auch die einzelnen Zeitpaare aus CDP-TaskDuration und Zeitstempel sowie Meshzahlen. Die Stichprobe zeigt den Aufwand auf einem CPU-basierten Software-Renderer. Sie erlaubt keine Aussage über die Bildrate auf dem iPhone. Weder Safari noch reale Smartphone-GPU, Wärmeentwicklung und Akkulast wurden gemessen.

| Strecke | Draw Calls | Dreiecke | Texturen | ms | Rohdaten |
|---|---:|---:|---:|---:|---|
| Bahrain | 147 → 152 | 69462 → 78122 | 29 → 29 | 1392 → 1275 | [V3](world-v4/drive-base/bahrain.json) · [V4](world-v4/drive-final/bahrain.json) |
| Kanada | 141 → 157 | 52558 → 75057 | 28 → 30 | 1185 → 1707 | [V3](world-v4/drive-base/canada.json) · [V4](world-v4/drive-final/canada.json) |
| Korea | 144 → 151 | 72813 → 81191 | 28 → 29 | 1532 → 1312 | [V3](world-v4/drive-base/korea.json) · [V4](world-v4/drive-final/korea.json) |
| Frankreich | 142 → 163 | 56518 → 81146 | 29 → 32 | 1480 → 1749 | [V3](world-v4/drive-base/france.json) · [V4](world-v4/drive-final/france.json) |
| England | 141 → 155 | 58190 → 71931 | 29 → 32 | 1139 → 1651 | [V3](world-v4/drive-base/england.json) · [V4](world-v4/drive-final/england.json) |
| Russland | 135 → 152 | 47353 → 66509 | 27 → 29 | 1324 → 1189 | [V3](world-v4/drive-base/russia.json) · [V4](world-v4/drive-final/russia.json) |
| Italien | 117 → 128 | 40552 → 56283 | 28 → 31 | 907 → 1401 | [V3](world-v4/drive-base/italy.json) · [V4](world-v4/drive-final/italy.json) |
| Japan | 140 → 152 | 68561 → 88467 | 29 → 31 | 1387 → 1346 | [V3](world-v4/drive-base/japan.json) · [V4](world-v4/drive-final/japan.json) |

### Japan im Hochformat

| Profil | Szene | Regen | Sprühinstanzen | Aufrufe | Dreiecke | ms |
|---|---|---|---:|---:|---:|---:|
| [low](world-v4/low/japan.json) | [mobile](world-v4/low/japan-mobile.jpg) | ja | 4 | 74 | 42311 | 295 |
| [low](world-v4/low/japan.json) | [tunnel](world-v4/low/japan-tunnel.jpg) | nein | 0 | 117 | 64575 | 341 |
| [low](world-v4/low/japan.json) | [boost](world-v4/low/japan-boost.jpg) | ja | 4 | 75 | 42701 | 305 |
| [high](world-v4/high/japan.json) | [mobile](world-v4/high/japan-mobile.jpg) | ja | 12 | 77 | 48983 | 2320 |
| [high](world-v4/high/japan.json) | [tunnel](world-v4/high/japan-tunnel.jpg) | nein | 0 | 120 | 64795 | 3112 |
| [high](world-v4/high/japan.json) | [boost](world-v4/high/japan-boost.jpg) | ja | 12 | 77 | 46733 | 2449 |

### Reproduktion

Beide Stände getrennt unter `/carpet-grand-prix/` ausliefern, hier auf Port 8224 für die Referenz und Port 8225 für den PR. Im neuen Checkout mit Playwright Chromium ausführen. Für einen Systembrowser kann `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` gesetzt werden.

```sh
node scripts/measure-worlds.js 8224 before medium
node scripts/measure-worlds.js 8225 after medium
node scripts/measure-worlds.js 8224 drive-base medium
node scripts/measure-worlds.js 8225 drive-final medium
node scripts/measure-worlds.js 8225 low low japan
node scripts/measure-worlds.js 8225 high high japan
CGP_EXPERT_DIR=dist/world4 node scripts/measure-expert.js world4 bahrain,canada,korea,france,england,russia,italy,japan 42 rocket
```

Die Varianten `before` und `after` verwenden dieselben Wegpositionen und vorgegebene Geschwindigkeiten aus einer Kopie des Renderzustands. Die Desktopansichten haben 960 × 540 Pixel. Detailaufnahmen verwenden eine frei gesetzte Prüfkamera. Die Boost-Aufnahme setzt einen aktiven Ausrüstungszustand im Bildtest. Die Varianten `drive-*` verwenden unveränderte native Rennzustände. Visuelle Einzelmessungen außerhalb der Fahrvergleichsserie liefen teilweise bei paralleler Rechnerlast.

Die WebGL-Szenen verändern keine 2D-Ausweichdarstellung. Die geringeren Detailstufen lassen einzelne Bauteile weg. Die Ausgestaltung ist stilisiert, etwa bei der Steinbrücke, der Darstellung der Vegetation, den vereinfachten Hafenbooten und der nur angenäherten Spiegelung. Die Wetterdarstellung ist kameranah. Sie simuliert keine Wasseransammlungen oder dynamische Schneedecke.

## Abnahme und Grenzen

Die Startansichten bei 960 × 540 blieben in der Messreihe unter 90.000 Dreiecken. In der freien Gesamtansicht sind mehr Objekte sichtbar. Die Rohwerte je Perspektive stehen in den JSON-Dateien unter [after](world-v4/after). In der Startfahrt steigt die Zahl der Dreiecke auf allen Strecken. Italien, England und Kanada zeigen mit rund 44–54 % mehr synchronisierter Renderzeit die größten Mehrkosten auf SwiftShader. Aus vier Stichproben lässt sich weder ein stabiler Geschwindigkeitsgewinn auf den übrigen Strecken noch eine flüssige Bildrate auf echter Hardware ableiten. Vor einer Gerätefreigabe sollten gerade diese drei Strecken und Japan mit Boost unter iOS Safari geprüft werden.

Beide Offline-Builds wurden erzeugt. Die gezielten Vitest-Prüfungen umfassten Kalenderumgebungen, Höhenprofile, Checkpoints, Frankreich/Items V2 und die historischen Navigationsquellen. Der Umgebungstest überschritt unter gleichzeitiger Grafiklast sein Zeitlimit. Im getrennten Lauf bestanden die acht Kalender- und Profiltests mit unverändertem Limit. Der Bildtest prüft außerdem WebGL-Fehler, Regenstatus und Sprühfahnen im Boost.
