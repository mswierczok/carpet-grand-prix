# Miniature World V4.2 · Sand und Schnee

Der Ausgangsstand ist [V4.1](https://github.com/mswierczok/carpet-grand-prix/commit/e9706c88e5d1b2c624ba8a9498ff12c7895ff3f8). Nur die WebGL-Darstellung von Bahrain und Russland ändert sich. Grip, Kollisionen, Beschleunigung, KI, Rennablauf und Speicherformat bleiben gleich.

## Material und Rillen

[WorldWeather](../src/rendering/weather3d.js) stempelt pro Auto vier Radmittelpunkte mit den Achsabständen des Modells. Die Zeit der Simulation bestimmt die Aktualisierung. Schon eine zweite Überfahrt verstärkt den Druck, die Alpha-Komposition sättigt bei vielen Überlagerungen. Sprünge über 35 Welteinheiten erzeugen keine Verbindung. Die Maske bleibt in der Pause und bis zum Rennende im Speicher. Eine zurückgesetzte Rennuhr löscht sie. Nach Browser-Neustart beginnt ein geladener Spielstand ohne frühere Spuren.

Die Rille hat ein abgesenktes Bett und zwei leicht angehobene Ränder. Vier benachbarte Druckwerte liefern den Höhengradienten. Der Shader transformiert ihn über die UV-Ableitungen in die Oberflächennormale und wertet die Flanken auch bei vereinfachtem Vertex-Licht pro Pixel aus. Die feinen Normalen blenden zwischen 42 und 130 Welteinheiten aus. Das Relief verändert weder die Silhouette noch die Kollisionshöhe. Die Rauheit steuert Glanzbreite und -stärke im vorhandenen Phong-Pfad. Ein kleiner lichtabhängiger Streuanteil nähert die Aufhellung an.

* **Bahrain** verwendet einen Atlas für das Dünenband und drei lokale Sandverwehungen. Windrillen, Körnung und fein variierende Sandfarbe liegen über dem Asphalt. Innerhalb des Dünenkerns deckt der Sand vollständig. Die vorhandenen Bodenwellen bleiben erhalten.
* **Russland** verwendet über die ganze Strecke Streckenmeter und vorzeichenbehafteten Seitenabstand. Die Projektion erhält die erwartete Achsposition entlang der Runde, damit Brücken und Unterführungen verschiedene Spalten belegen. An Start/Ziel wird die Rille beidseitig fortgesetzt. Kleine Eisflecken reagieren stärker auf Licht.
* **Speicher** für die jeweilige RGBA8-Maske ohne Mipmaps beträgt auf Niedrig, Mittel und Hoch in Bahrain 0,5 / 2 / 8 MiB und in Russland 0,5 / 2 / 4 MiB. Bei Qualitätswechsel wird die Maske umgerechnet. Browserkopien, kurzzeitiger Umrechnungspuffer und Treiberspeicher kommen hinzu. Es gibt keine Geometrie pro Spur.

## Auswurf und Winterwald

Für jedes der 13 Fahrzeuge stehen 72 wiederverwendbare Partikelplätze bereit. Die beiden Hinterreifen emittieren grobe Stücke, feine Partikel und weiche Wolken. Anfangsgeschwindigkeit, Schlupf, Lenken, Lastwechsel und aktive Rakete beeinflussen die Fahne. Luftwiderstand und Schwerkraft wirken ab der Emission in Weltkoordinaten. Alle Partikel teilen sich einen instanzierten Zeichenaufruf mit zwei Dreiecken pro Partikel. Emissionen werden ab 50 und 95 Einheiten reduziert und ab 155 Einheiten für Gegner ausgesetzt. Die Rillen aller Fahrzeuge bleiben erhalten. Kameranahe Wolken lösen sich vor dem Objektiv auf.

[Winter3D](../src/rendering/winter3d.js) erzeugt ein lineares RGBM-Himmelspanorama mit HDR-Sonnenlobe, warmem Horizont und kühlem Zenit. Es dient als Hintergrund. Hemisphären- und Richtungslicht beleuchten das Modell separat. Die Zweige entstehen aus gezeichneten, verschneiten Nadelgruppen auf sechs gefalteten Astfächern und einem Stamm pro naher Tanne. Entfernte Baumgruppen verwenden gekreuzte Silhouetten. [Worlds3D](../src/rendering/worlds3d.js) bündelt sie in 64er-Zellen mit Hysterese. Die Baumprojektion entlang des Sonnenvektors und die weichen Unterführungszonen teilen sich eine vorberechnete 768²-Textur. Auf Hoch kommen die vorhandenen gerichteten Schatten hinzu. Kontaktverschattung am Boden, in Fassadennischen und an Fundamenten ergänzt die Schneeauflage auf nach oben gerichteten Flächen.

## Abnahme auf der Rennstrecke

Die Rundenbilder nutzen echte Rennzustände auf Experte mit einem automatisierten Fahrer für t13 und zwölf Gegnern. Nach jedem 30-Hz-Schritt wird das Wetter aktualisiert. Die Kamera wird für das Foto nach der Zieldurchfahrt des letzten Autos bei Station 1450 fixiert, der übrige Verkehr für dieses Foto ausgeblendet. Der Maskenwert ist die Summe der Alpha-Bytes, kein Tiefenmaß. Die Vergleichsfahrten darunter verwenden reproduzierbare Renderposen mit 35, 96, 170 und 222 internen Geschwindigkeitseinheiten und im letzten Fall aktiver Rakete. Es sind keine gemessenen Fahrzeughöchstgeschwindigkeiten.

### Bahrain

| V4.1 | V4.2 |
|---|---|
|![Bahrain fast base](world-v4/powder-base/bahrain-fast.jpg)|![Bahrain fast medium](world-v4/powder-medium/bahrain-fast.jpg)|

| Stand | Sekunden | Maskenwert | Ansicht |
|---|---:|---:|---|
|Start|0.00|0|![Bahrain lap-0 medium](world-v4/powder-medium/bahrain-lap-0.jpg)|
|Runde 1|41.67|5055218|![Bahrain lap-1 medium](world-v4/powder-medium/bahrain-lap-1.jpg)|
|Runde 2|77.53|6635443|![Bahrain lap-2 medium](world-v4/powder-medium/bahrain-lap-2.jpg)|
|Runde 3|112.33|7209346|![Bahrain lap-3 medium](world-v4/powder-medium/bahrain-lap-3.jpg)|

![Bahrain detail medium](world-v4/powder-medium/bahrain-detail.jpg)

| Langsam | Mittel |
|---|---|
|![Bahrain slow medium](world-v4/powder-medium/bahrain-slow.jpg)|![Bahrain medium medium](world-v4/powder-medium/bahrain-medium.jpg)|
| Schnell | Party-Modus |
|![Bahrain fast medium](world-v4/powder-medium/bahrain-fast.jpg)|![Bahrain boost medium](world-v4/powder-medium/bahrain-boost.jpg)|

[Hochformat](world-v4/powder-medium/bahrain-mobile.jpg) · [Rundendaten](world-v4/powder-medium/bahrain-laps.json)


### Russland

| V4.1 | V4.2 |
|---|---|
|![Russland fast base](world-v4/powder-base/russia-fast.jpg)|![Russland fast medium](world-v4/powder-medium/russia-fast.jpg)|

| Stand | Sekunden | Maskenwert | Ansicht |
|---|---:|---:|---|
|Start|0.00|0|![Russland lap-0 medium](world-v4/powder-medium/russia-lap-0.jpg)|
|Runde 1|44.83|24296565|![Russland lap-1 medium](world-v4/powder-medium/russia-lap-1.jpg)|
|Runde 2|85.00|30414671|![Russland lap-2 medium](world-v4/powder-medium/russia-lap-2.jpg)|
|Runde 3|124.94|33434202|![Russland lap-3 medium](world-v4/powder-medium/russia-lap-3.jpg)|

![Russland detail medium](world-v4/powder-medium/russia-detail.jpg)

| Langsam | Mittel |
|---|---|
|![Russland slow medium](world-v4/powder-medium/russia-slow.jpg)|![Russland medium medium](world-v4/powder-medium/russia-medium.jpg)|
| Schnell | Party-Modus |
|![Russland fast medium](world-v4/powder-medium/russia-fast.jpg)|![Russland boost medium](world-v4/powder-medium/russia-boost.jpg)|

[Hochformat](world-v4/powder-medium/russia-mobile.jpg) · [Rundendaten](world-v4/powder-medium/russia-laps.json)

![Russland overview medium](world-v4/powder-medium/russia-overview.jpg)

![Russland viaduct medium](world-v4/powder-medium/russia-viaduct.jpg)

## Renderingkosten

Chromium mit SwiftShader in der Cloud. Mobile Ansicht 393 × 852 CSS-Pixel, Desktop 960 × 540. Median aus drei synchronisierten Frames je Pose mit WebGL-Readback. Task ist die CDP-Taskdauer, gesamt die verstrichene Zeit, jeweils in Millisekunden. Die letzte Spalte zeigt die Zeit bei unsichtbarem Partikelmaterial, die Simulation läuft weiter. Messrauschen und parallele CPU-Last können die Reihenfolge umkehren. Die Stichproben enthalten keine isolierte GPU-Zeit und keine laufenden Masken-Uploads bei einer bewegten Fahrzeuggruppe. Sie erlauben keine Aussage über iPhone-FPS. Die Links führen zu den Rohmessungen.

| Welt | Profil | Pose | Calls | Dreiecke | Partikel | Task | Gesamt | Ohne Fahne |
|---|---|---|---:|---:|---:|---:|---:|---:|
|bahrain|[base](world-v4/powder-base/bahrain.json)|mobile|75|40566|36|890.8|891.8|–|
|bahrain|[base](world-v4/powder-base/bahrain.json)|fast|77|44119|46|1465.6|1467.7|1404.8|
|bahrain|[low](world-v4/powder-low/bahrain.json)|mobile|75|33588|22|465.9|474.3|–|
|bahrain|[low](world-v4/powder-low/bahrain.json)|fast|77|36829|26|318.4|320.0|442.1|
|bahrain|[medium](world-v4/powder-medium/bahrain.json)|mobile|75|40566|36|894.5|898.5|–|
|bahrain|[medium](world-v4/powder-medium/bahrain.json)|fast|77|44115|44|2086.6|2090.4|1493.4|
|bahrain|[medium](world-v4/powder-medium/bahrain.json)|boost|79|46435|66|1516.3|1529.8|–|
|bahrain|[high](world-v4/powder-high/bahrain.json)|mobile|77|50592|48|888.6|888.7|–|
|bahrain|[high](world-v4/powder-high/bahrain.json)|fast|79|52504|58|1479.1|1483.5|1247.3|
|russia|[base](world-v4/powder-base/russia.json)|mobile|77|24992|0|644.8|646.8|–|
|russia|[base](world-v4/powder-base/russia.json)|fast|80|29708|0|1076.1|1077.3|–|
|russia|[low](world-v4/powder-low/russia.json)|mobile|79|23717|22|278.9|283.1|–|
|russia|[low](world-v4/powder-low/russia.json)|fast|82|26395|26|590.7|591.4|461.6|
|russia|[medium](world-v4/powder-medium/russia.json)|mobile|79|25039|36|675.5|679.7|–|
|russia|[medium](world-v4/powder-medium/russia.json)|fast|82|27765|44|1395.6|1397.0|1251.9|
|russia|[medium](world-v4/powder-medium/russia.json)|boost|84|29855|66|1592.2|1593.5|–|
|russia|[high](world-v4/powder-high/russia.json)|mobile|81|47343|48|781.1|781.3|–|
|russia|[high](world-v4/powder-high/russia.json)|fast|84|48157|58|1452.6|1455.4|1455.4|

Bei mittlerer Qualität im Hochformat stieg der gemessene Zeitbedarf in Bahrain um rund 0,8 % und in Russland um 5,1 %. Bei der schnellen Desktop-Pose betrugen die Steigerungen rund 42 % bzw. 30 %. Der zusätzliche Fragmentaufwand und transparente Überlagerungen fallen auch bei ähnlicher Geometrie ins Gewicht. Die Softwaremessungen mit drei Stichproben erlauben keine verlässliche Aufteilung nach Ursachen. Vor einer weiteren Verdichtung sollte auf echten Mobilgeräten gemessen werden.

## Reproduktion

Die lokale URL muss das Projekt unter /carpet-grand-prix/ bereitstellen. Für den Vergleich läuft der Stand e9706c8 auf Port 8781 und der neue Stand auf 8782. Die Skripte laufen aus dem neuen Checkout. Bei Bedarf PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH setzen.

```sh
node scripts/measure-sand.js 8782 bahrain
node scripts/measure-sand.js 8782 russia
node scripts/measure-worlds.js 8781 powder-base medium
for preset in low medium high; do
  node scripts/measure-worlds.js 8782 powder-$preset $preset
done
npm test -- tests/unit/world-weather.test.js tests/unit/arcade3d.test.js tests/unit/bahrain-world.test.js tests/unit/road-terrain.test.js
```

Für spätere Strecken sollen die Kombination aus Nahgeometrie und vereinfachter Ferndarstellung, lokale Kontaktverschattung, Normalen, Rauheit, dezente Streuung und fahrzeugabhängige Umweltreaktionen als Grundlage dienen. Das gilt auch für Felsen, Berge und weitere Kulissen.
