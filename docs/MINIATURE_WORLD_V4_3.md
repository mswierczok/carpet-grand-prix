# Miniature World V4.3

Vergleich mit [main vor dem Umbau](https://github.com/mswierczok/carpet-grand-prix/commit/a2e5f80fb5d09d2b8f845f199a60b4c645f2d7c5). Die acht Strecken behalten ihre horizontalen Verläufe und ihre Höhenprofile. Nur neue Russland-Wochenenden ändern die Querbewegung. Die übrigen 14 Strecken erhalten keine neuen Kulissen.

## Aufbau und Kostenbegrenzung

[Worlds3D](../src/rendering/worlds3d.js) sortiert Geometrie in räumliche Zellen. Nahe Kronen erhalten mehr Segmente und ausladende Äste. An ihren Rändern bricht die vorhandene Blatttextur die Silhouette auf. Für Baumgruppen im Hintergrund teilen sich gekreuzte Flächen eine prozedurale Textur aus verzweigten Ästen und Blattbüscheln. Stämme, Mauerfugen, Geländer und Fassadenanbauten werden instanziert. Die feinen Anbauten erscheinen je nach Grafikprofil innerhalb von 67, 105 oder 190 Einheiten mit 16 Einheiten Hysterese. Die Stufen beeinflussen ausschließlich die Darstellung.

[Landscape43](../src/rendering/landscape43.js) verwendet die vorhandenen Materialkarten für Körnung, Oberflächennormalen und Rauheit. Niedrig verzichtet wie bisher auf Normal Maps. Am Boden simulieren gerichtete, weich auslaufende Abdruckflächen und Kontakt-AO die Verschattung. Hoch ergänzt die vorhandenen gerichteten Schatten. Bei Fassaden kommen Sockelverschattung, Fugen und in Japan ein winkelabhängiger Lichtsaum hinzu. Die Felsflächen variieren ihre Auslenkung auf der nahen Detailstufe. Es gibt keinen weiteren Vollbildpass.

## Russland im Fahrtest

Die bestehende Kennung `landscape: 1` aktiviert für Russland das Schneeprofil. Fehlt sie im gespeicherten Wochenende, bleibt das bisherige Fahrverhalten erhalten, auch beim Übergang vom Qualifying zum Rennen. Es werden keine neuen dynamischen Zustände gespeichert. [snowResponse](../src/racing/race-session.js) dreht bei Vorwärtsfahrt auf der Strecke die Geschwindigkeit relativ zur neuen Fahrzeugrichtung leicht zurück. Die Rotation erhält den Betrag des Vektors. Die vorhandene seitliche Dämpfung baut Schlupf wieder ab. Das gilt für Spieler und KI. Die Lenkung selbst, Racecraft, KI-Zielgeschwindigkeit und Items bleiben gleich.

Die Parameter in `winter` blenden den Effekt zwischen 32 und 82 Welteinheiten/s sowie zwischen 20 und 72 Prozent des aktuellen Lenklimits weich ein. Der maximale Anteil des Gierwinkels pro Schritt beträgt 58 %. Für die Lenkprobe wurden ab Station 1610 jeweils 42 Physikschritte mit 30 % Gas gefahren. Die Tabelle zeigt den größten Betrag des Winkels zwischen Wagen und tatsächlichem Geschwindigkeitsvektor in Grad. Das Tempo ist die Ausgangsgeschwindigkeit, die Prozentwerte sind Eingaben vor der Lenkglättung.

| Starttempo | Lenken | bisher | Schnee frei | Schnee Kampagne |
|---|---:|---:|---:|---:|
|32.4 km/h|12%|0.000°|0.000°|0.000°|
|32.4 km/h|55%|0.000°|0.001°|0.001°|
|32.4 km/h|95%|0.000°|0.010°|0.008°|
|70.2 km/h|12%|0.000°|0.000°|0.000°|
|70.2 km/h|55%|0.000°|0.713°|0.698°|
|70.2 km/h|95%|0.000°|4.330°|4.286°|
|102.6 km/h|12%|0.000°|0.000°|0.000°|
|102.6 km/h|55%|0.000°|0.888°|0.872°|
|102.6 km/h|95%|0.000°|5.457°|5.398°|

Im separaten Feldversuch fährt ein automatisierter Fahrer t13 gegen zwölf Gegner auf Experte. Der Kampagnenvergleich verwendet die Fahreraufstellung für d012, Seed 4171 und die Kampagnenfahrzeuge. Die Messung endet, sobald alle Fahrzeuge drei Runden vollständig absolviert haben. Zeiten sind Sekunden bis zur letzten Zielankunft, keine menschlichen Rundenzeiten. Fahrzeugkontakte können auch im alten Profil Seitwärtsbewegungen erzeugen.

| Versuch | bisher | Schnee | Fahrzeuge über drei Runden |
|---|---:|---:|---:|
|[Freies Rennen](world-v4/snow-v43.json)|124.942|126.233|13/13|
|[Kampagnenfeld](world-v4/snow-campaign-v43.json)|121.367|122.575|13/13|

## Bildvergleich und Messwerte

Chromium mit SwiftShader auf dem Cloud-Rechner. Hochformat 393 × 852 CSS-Pixel, Querformat 960 × 540, jeweils Mittel. Die Verfolgerkamera verwendet je Strecke dieselbe Position und 122 interne Geschwindigkeitseinheiten. Übersichten und Detailfotos sind separate Ansichten. Der Test richtet die Sichtbarkeitsprüfung für Detailfotos auf das Fotomotiv. Die Sonderaufnahmen von Sand und Drift nutzen simulierte Eingaben.

Alle Werte in den Vergleichstabellen laufen von V4.2 → V4.3. Zeit ist der Median dreier synchronisierter Frames inklusive WebGL-Readback. Die JSON-Dateien enthalten je Frame CDP-Taskdauer und Gesamtzeit in ms, außerdem Texturen, Meshes und die Zahl eingereichter Objekte. Die letzte Spalte misst V4.3 ohne sichtbares Material der Radfahne bei weiterhin laufender Partikelberechnung. Gezählt werden Auswurfpartikel, keine Regentropfen oder fallenden Blätter. Der Auswurf nutzt höchstens 13 × 72 Plätze und einen instanzierten Aufruf mit zwei Dreiecken pro Partikel.

In den acht mobilen Ansichten steigt die Zahl der Draw Calls um eins bis zwei. Kanada und England zeigen den größten Zuwachs an Dreiecken (+22 % bzw. +15 %) und im separaten Softwaretest jeweils rund ein Drittel längere Framezeiten. Das sind die wichtigsten Kandidaten für die Nachmessung auf einem Mobilgerät.

Diese Messung enthält CPU-Konkurrenz, Shader- und Treiberkosten. Sie isoliert weder GPU-Zeit noch die Kosten laufender Maskenuploads. Einzelne Vergleiche ohne Fahne können wegen der kurzen Messdauer langsamer sein. Die Werte beschreiben Software-WebGL und keine Bildrate auf echter Smartphone-Hardware. Ein Test auf iPhone-Safari bleibt offen.

### Kanada

Die Holzbrücke hat zusätzliche Querholme und Bolzen. Ufersteine, geschichtete Böschungen, warme Laubgruppen und ein gestaffelter Waldrand ergänzen den Fluss.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Kanada chase](world-v4/v43-base/canada-chase.jpg)|![Kanada chase](world-v4/v43-after/canada-chase.jpg)|
| Übersicht | Detail |
|![Kanada overview](world-v4/v43-after/canada-overview.jpg)|![Kanada detail](world-v4/v43-after/canada-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/canada-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/canada-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/canada.json) · [Messdaten jetzt](world-v4/v43-after/canada.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|78 → 80|26839 → 32779|0 → 0|734.3 → 978.8|–|
|chase|80 → 82|32253 → 38565|0 → 0|1238.3 → 1909.5|–|

### England

Unregelmäßige Hecken, stärkere Hügelkonturen und einzeln abgesetzte Mauersteine begleiten die Strecke. Die Brücke erhält eine zweite Bogenkante, die Cottages kleine Vordächer, Stützen und Firste.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![England chase](world-v4/v43-base/england-chase.jpg)|![England chase](world-v4/v43-after/england-chase.jpg)|
| Übersicht | Detail |
|![England overview](world-v4/v43-after/england-overview.jpg)|![England detail](world-v4/v43-after/england-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/england-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/england-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/england.json) · [Messdaten jetzt](world-v4/v43-after/england.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|81 → 83|35076 → 40178|0 → 0|731.2 → 970.8|–|
|chase|110 → 112|56415 → 62803|0 → 0|1285.1 → 2283.5|–|

### Frankreich

Geneigte Terrassen, variierende Blattgruppen zwischen den Reben, Mauerkronen, Fensterläden und Dachdetails erweitern Frankreich V2.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Frankreich chase](world-v4/v43-base/france-chase.jpg)|![Frankreich chase](world-v4/v43-after/france-chase.jpg)|
| Übersicht | Detail |
|![Frankreich overview](world-v4/v43-after/france-overview.jpg)|![Frankreich detail](world-v4/v43-after/france-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/france-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/france-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/france.json) · [Messdaten jetzt](world-v4/v43-after/france.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|81 → 83|27270 → 27946|0 → 0|793.9 → 673.1|–|
|chase|157 → 159|72573 → 73869|0 → 0|1188.4 → 1197.7|–|

### Italien

Die Küste erhält zusätzliche Steincluster, gegliederte Terrassen, schmale Zypressen, Olivenkronen, Pfähle am Hafen und stärker profilierte Dächer.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Italien chase](world-v4/v43-base/italy-chase.jpg)|![Italien chase](world-v4/v43-after/italy-chase.jpg)|
| Übersicht | Detail |
|![Italien overview](world-v4/v43-after/italy-overview.jpg)|![Italien detail](world-v4/v43-after/italy-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/italy-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/italy-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/italy.json) · [Messdaten jetzt](world-v4/v43-after/italy.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|76 → 78|18719 → 19703|0 → 0|790.9 → 734.2|–|
|chase|80 → 82|25931 → 26991|0 → 0|1322.7 → 1041.9|–|

### Korea

Zusätzliche Sättel verbinden die Granitformationen. Am Viadukt sitzen Geländer und Randträger. Downtown erhält versetzte Fenstersprossen, Fassadenrippen und gegliederte Verbindungsstege.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Korea chase](world-v4/v43-base/korea-chase.jpg)|![Korea chase](world-v4/v43-after/korea-chase.jpg)|
| Übersicht | Detail |
|![Korea overview](world-v4/v43-after/korea-overview.jpg)|![Korea detail](world-v4/v43-after/korea-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/korea-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/korea-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/korea.json) · [Messdaten jetzt](world-v4/v43-after/korea.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|86 → 87|17389 → 17533|0 → 0|645.3 → 708.1|–|
|chase|174 → 176|61166 → 61333|0 → 0|1312.9 → 1223.4|–|

### Japan

Rahmen, Laternen, Leuchtflächen und Reklameträger geben den Straßenseiten mehr Tiefe. Regen, Tunnelschutz, Pfützen und Reifenspray laufen im bestehenden Wetterpfad weiter.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Japan chase](world-v4/v43-base/japan-chase.jpg)|![Japan chase](world-v4/v43-after/japan-chase.jpg)|
| Übersicht | Detail |
|![Japan overview](world-v4/v43-after/japan-overview.jpg)|![Japan detail](world-v4/v43-after/japan-detail.jpg)|

[Hochformat vorher](world-v4/v43-base/japan-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/japan-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/japan.json) · [Messdaten jetzt](world-v4/v43-after/japan.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|72 → 73|24021 → 24556|36 → 36|695.6 → 609.7|–|
|chase|75 → 76|27842 → 28411|36 → 36|1619.9 → 1014.8|1038.4|

### Bahrain

Die drei Sandlippen bei 625, 2180 und 2970 liegen auf wechselnden Seiten. Sechs Querstützpunkte modellieren Fuß, Kamm und Auslauf. Die Höhe bleibt visuell, die befahrbare Zone unverändert. Die Hinterräder prüfen zusätzlich die Ausläufer der Verwehungen.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Bahrain chase](world-v4/v43-base/bahrain-chase.jpg)|![Bahrain chase](world-v4/v43-after/bahrain-chase.jpg)|
| Übersicht | Detail |
|![Bahrain overview](world-v4/v43-after/bahrain-overview.jpg)|![Bahrain detail](world-v4/v43-after/bahrain-detail.jpg)|

Überfahrt mit Staub aus der Verfolgerkamera

![Bahrain lip](world-v4/v43-after/bahrain-lip.jpg)

[Hochformat vorher](world-v4/v43-base/bahrain-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/bahrain-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/bahrain.json) · [Messdaten jetzt](world-v4/v43-after/bahrain.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|76 → 77|35770 → 36491|36 → 36|1308.6 → 930.8|–|
|chase|87 → 88|41209 → 42089|36 → 36|1193.9 → 1263.1|1219.8|

### Russland

Höhere Tannen und zusätzliche Waldgruppen umrahmen die Strecke. Schneewälle unterschiedlicher Höhe folgen beiden Außenrändern. Der Aufbau endet vor den Rampen und setzt hinter den Brücken wieder ein. Die bestehende Kollisionsgrenze bleibt maßgeblich.

| Verfolgung vorher | Verfolgung jetzt |
|---|---|
|![Russland chase](world-v4/v43-base/russia-chase.jpg)|![Russland chase](world-v4/v43-after/russia-chase.jpg)|
| Übersicht | Detail |
|![Russland overview](world-v4/v43-after/russia-overview.jpg)|![Russland detail](world-v4/v43-after/russia-detail.jpg)|

| Brücke | Drift mit Spuren |
|---|---|
|![Russland bridge](world-v4/v43-after/russia-bridge.jpg)|![Russland drift](world-v4/v43-after/russia-drift.jpg)|

[Hochformat vorher](world-v4/v43-base/russia-mobile.jpg) · [Hochformat jetzt](world-v4/v43-after/russia-mobile.jpg) · [Messdaten vorher](world-v4/v43-base/russia.json) · [Messdaten jetzt](world-v4/v43-after/russia.json)

| Ansicht | Draw Calls | Dreiecke | Auswurf | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|mobile|78 → 80|23894 → 24957|36 → 36|742.5 → 652|–|
|chase|80 → 82|26448 → 28602|36 → 36|1295.2 → 1575.7|1496.4|

## Reproduktion

Beide Stände unter /carpet-grand-prix/ ausliefern, V4.2 auf Port 8791 und V4.3 auf 8792. Alle Befehle im neuen Checkout starten.

```sh
node scripts/measure-snow.js
node scripts/measure-snow.js --campaign
node scripts/measure-worlds.js 8791 v43-base medium
node scripts/measure-worlds.js 8792 v43-after medium
npm test -- tests/unit/{winter-surface,landscape43,road-terrain,pov-checkpoint,world-weather,arcade3d,arcade-driving,arcade-race}.test.js
npm run build:offline
npm run build:arcade-offline
```
