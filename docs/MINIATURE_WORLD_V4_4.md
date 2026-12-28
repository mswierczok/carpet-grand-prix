# Miniature World V4.4

Vergleich mit [V4.3](https://github.com/mswierczok/carpet-grand-prix/commit/164ddc34595a0c91a55b17db28f43ecd26f422ad). Die bestehenden Fahrzeugparameter, KI-Profile, Items, Zeitmesslinien und horizontalen Hauptkurse bleiben erhalten. Die Erstfassung von V4.4 für Russland, Bahrain V3 und Japan V4 verwendet `landscape: 2`. Die Prüfung akzeptiert die Kennung nur in diesen Kombinationen. Vorhandene Wochenenden behalten ihren gespeicherten Stand, auch ohne Kennung. Der Tunnel nutzt die bereits gespeicherten Werte für Höhe, Längsposition und Neigung.

## Russland

Auf Schnee wird ein größerer Teil der Gierbewegung verzögert auf die Geschwindigkeit übertragen. Die Rotation des Geschwindigkeitsvektors nach der Kollisionsprüfung erhält seinen Betrag. Die neue Kennlinie in [race-session.js](../src/racing/race-session.js) steigt von 25 bis 76 Welteinheiten/s und von 20 bis 63 % des Lenklimits auf einen Anteil von 87 %. Auf dem Eis sinkt die Querführung von 0,60 auf 0,32 und die seitliche Dämpfung auf 31 %. Das wirkt bei allen Autos. Die langsame Randzone bleibt bestehen. Sie glänzt blau mit streifigem Eis und einem helleren Schimmer im flachen Blickwinkel. Das Partikelsystem nutzt dieselben 72 Plätze je Fahrzeug, größere länger schwebende Flockenwolken und hellere Eispartikel.

Lenkprobe mit 102,6 km/h, 30 % Gas und 42 Schritten à 1/120 s. Bei 12 % Lenkeingabe bleibt der Schlupf in beiden Versionen unter 0,001°. Im Feldversuch fährt ein Testpilot den Spielerwagen. Die KI-Spalte zeigt das 90. Perzentil des absoluten Seitenschlupfwinkels der zwölf Gegner bei Tempo über 60 Welteinheiten/s, Lenkwinkel über 0,12 rad und ohne aktuellen Kontakt auf der Straße. Die Endzeit gilt für das vollständige Feld über drei Runden.

| Experte | 55 % Lenken | 95 % Lenken | KI in Kurven | Letztes Ziel | Ankünfte |
|---|---:|---:|---:|---:|---:|
|[Frei](world-v4/snow-v44.json)|0.89 → 1.82°|5.46 → 8.88°|6.76 → 10.44°|126.23 → 127.88 s|13/13|
|[Kampagne](world-v4/snow-campaign-v44.json)|0.87 → 1.79°|5.40 → 8.81°|6.84 → 10.70°|122.58 → 123.53 s|13/13|

Im [Randversuch](world-v4/verge-v44.json) liegt der Wagen bei gleicher Lenkung nach 0,50 s auf Eis noch außen und nach 0,75 s wieder auf Schnee. V4.3 war schon nach 0,50 s zurück.

## Bahrain

Die Probe beginnt bei Station 1510 mit 97,2 km/h, Fahrzeugmitte 1,6 Einheiten außerhalb des regulären Belags, Vollgas und leicht nach innen gerichteter Fahrtrichtung. In V4.3 greift sofort der volle Randwiderstand, obwohl die inneren Reifen noch auf der Piste sind. Nach 0,3 s liegen noch 68,68 km/h an. Die verringerte Geschwindigkeit bleibt beim Wiedereinfädeln zunächst spürbar. Ein dauerhaft gespeicherter Reifenschaden oder eine aktive Bremse nach der Rückkehr ließ sich nicht nachweisen.

Der Randwiderstand blendet in den vier Sandbereichen über eine Fahrzeugbreite ein. Außerhalb dieser Bereiche oder weiter draußen bleibt die bisherige Randregel wirksam. In der Probe ist der Wagen nach 0,3 s mit 105,51 km/h auf der Strecke. Die Auswurfprüfung berücksichtigt den tatsächlichen Radort und lässt Reststaub nach Verlassen schneller auslaufen. Im Dünenbereich folgen zwei durchgehende Sandbänke mit sechs zusätzlichen Erhebungen dem bestehenden Höhenprofil. Die Aufwehungen selbst sind visuell, die äußere Grenze bleibt gleich.

## Japan nach der Streckenskizze

![Streckenkarte mit Westschleife und rechtem Tunnel](world-v4/v44-crossing/japan-map.png)

Die Ampelkreuzung verwendet die Position des gelben Richtungspfeils direkt aus der Kartenberechnung (Station 148,96). Nach der linken Haarnadel weisen türkise Pfeile auf die linke Spur. Sie führt bei Station 945 nach unten, durch die enge obere Kehre, unter zwei Hauptstreckenabschnitten hindurch und bei Station 2240 auf die lange untere Gerade zurück. Die rechte Tunnelkurve um Station 3134 bleibt unverändert.

Neue Japan-Wochenenden verwenden `landscape: 3`. Ein laufendes Wochenende mit Kennung 2 behält die frühere Abzweigung auf der unteren Geraden. Die Hauptlinie, Fahrerwerte, Items und Rundenzahl bleiben erhalten. Die Fahrbahn, die seitliche Begrenzung, die Kameraführung und die Karten verwenden dieselbe abgetastete Kurve. Die physische Strecke im Tunnel wird entlang ihrer eigenen Bogenlänge gemessen. Der Rennfortschritt wird auf das gemeinsame Intervall abgebildet. Der erste Sektor hat unten ein eigenes Tor. Höhe und Fortschritt bestimmen die Ebene auch nach dem Laden. Weiterhin meldet die Zeitnahme erst nach allen Sektoren eine Runde.

### Vergleich der beiden Wege

[Messdaten](world-v4/west-loop.json) für Station 864 bis 2305. Der automatisierte Testpilot fährt den Spielerwagen t13 mit der jeweiligen Linienführung und bremst vor Kurven. Die Solofahrten verwenden 120 Hz, die zwei Expertenrennen 30 Hz Eingaben und 120 Hz Physik. Die Zeiten sind keine menschlichen Rekorde.

| Starttempo | Hauptweg | Westschleife | Zeitvorteil der Schleife |
|---|---:|---:|---:|
|70,2 km/h|13,658 s|13,617 s|0,042 s|
|91,8 km/h|13,525 s|13,025 s|0,500 s|
|108,0 km/h|13,492 s|12,958 s|0,533 s|

Die Schleife ist im Solotest etwas schneller, aber enger. In der schnellsten Solofahrt meldeten zwei Physikschritte Wandkontakt. Bei Verkehr entscheidet die tatsächliche Linie an der Einfahrt. In beiden Rennen kamen 13 von 13 Fahrzeugen über drei Runden ins Ziel. Die KI benötigte im Median 13,800 s unten (13 Durchfahrten) und 13,867 s oben (59). Der gesteuerte Spielerwagen fuhr zweimal unten und viermal oben. Bei einem separaten Qualifying mit dem Spielerwagen auf der Westschleife hatten alle 13 Fahrzeuge eine gewertete Zeit.

| Verfolgerkamera | Ansicht |
|---|---|
| Kreuzung | ![Ampeln und Zebrastreifen](world-v4/v44-crossing/japan-chase.jpg) |
| Abzweig | ![Linke Einfahrt](world-v4/v44-crossing/japan-fork.jpg) |
| Kehre | ![Tunnelkurve](world-v4/v44-crossing/japan-under.jpg) |
| Auffahrt | ![Rückkehr zur Geraden](world-v4/v44-crossing/japan-exit.jpg) |
| Bestehender Tunnel | ![Rechte Tunnelkurve](world-v4/v44-crossing/japan-tunnel.jpg) |

[Mobile Ansicht](world-v4/v44-crossing/japan-mobile.jpg) · [Detail der Kreuzung](world-v4/v44-crossing/japan-cross.jpg) · [WebGL-Messdaten](world-v4/v44-crossing/japan.json)

Chromium mit SwiftShader, Profil Mittel. Auf der Anfahrt wurden im mobilen Viewport 80 Draw Calls und 28.017 Dreiecke gemessen, in der Desktopansicht 81 und 30.948. In der Westkehre lagen die Werte bei 159 und 69.435. Es handelt sich um feste Kameraposen mit Software-Rendering. Die Zeiten mit synchronem Readback erlauben keine Aussage über iPhone-Bildraten.

Reproduktion mit `node scripts/measure-underpass.js --west` und bei lokalem Server unter `/carpet-grand-prix/` mit `node scripts/measure-worlds.js 8792 v44-crossing medium japan`. Das Prüfskript kontrolliert auch, dass in beiden Tunneln der Regen von oben aussetzt.

## Japan vor der Streckenskizze (gespeicherte Wochenenden mit Kennung 2)

Auf der unteren Geraden rechts den Pfeilen folgen. Zwischen Station 2040 und 2520 führt die Spur 31 Einheiten unter die Stammstrecke und rechts wieder hinaus. Die mittlere Biegung unterquert den oberen Fahrkorridor. Die äußere Seilbegrenzung bleibt bestehen. Die Fahrspur wird an der Einfahrt gewählt und an der trennenden Wand seitlich begrenzt. Die bestehende Kollisionsprüfung trennt Fahrzeuge mit mehr als sechs Einheiten Höhenabstand. Beide Routen liegen vollständig zwischen denselben Sektortoren. Die Verfolgerkamera bleibt innerhalb des Einschnitts. Der Regen wird im geschlossenen Teil abgeschaltet, Reifenspray bleibt aktiv.

Die KI wählt die Abfahrt für Fahrerindex 1, 5 und 9. Die Lenkvorschau folgt der Spur, das Tempo berücksichtigt Fahrzeuge auf derselben Ebene. Im isolierten Qualifying entfällt der Verkehr. Die reguläre Linie bleibt durchgehend offen.

Die Straßenfronten kombinieren breitere Häuser und entlang der Kurven angepasste Ladenfronten mit dem vorhandenen Texturatlas. Bewusst frei bleiben die Tunneleinfahrten, die Querstraße und Bereiche ohne ausreichende Tiefe zwischen benachbarten Fahrbahnen. Die Kreuzung liegt bei Station 400 auf der oberen Geraden. Das gelbe Dreieck war in der verfügbaren Nachricht nicht sichtbar. Diese Position ist eine Annahme.

Die gesamte Fahrbahn einschließlich der Abfahrt nutzt den nassen Phong-Belag mit höherer Glanzintensität, winkelabhängigen Lichtstreifen aus dem Reklamen- und Lampenatlas und zusätzlichen Pfützen. Die Verteilung der Leuchtflächen speist den vorhandenen Bloom. Transparente Lichtkegel im Nebel simulieren Streuung. Es gibt keinen zusätzlichen Spiegelungsdurchlauf. Die Reflexionen sind angenähert und enthalten keine exakten Spiegelbilder von Fahrzeugen oder Gebäuden.

### Zeitvergleich

[Messdaten](world-v4/underpass-v44.json) für Station 1930 bis 2600. Der Solotest verwendet den Spielerwagen t13, Vollgas und automatisierte Spurführung mit 120 Hz. Die zwei Feldversuche nutzen 30 Hz Eingaben und 120 Hz Physik. Die Zeiten im Feld hängen auch von Verkehr und Anfahrgeschwindigkeit ab.

| Starttempo | Oben | Unten | Differenz |
|---|---:|---:|---:|
|70.2 km/h|6.467 s|6.567 s|+0.100 s|
|91.8 km/h|6.325 s|6.417 s|+0.092 s|
|108.0 km/h|6.267 s|6.350 s|+0.083 s|

| Feldversuch | Hauptweg | Unterführung |
|---|---:|---:|
|Spielerwagen, Median|6.333 s (3 Fahrten)|6.300 s (3 Fahrten)|
|KI, Median|6.233 s (54 Fahrten)|6.333 s (18 Fahrten)|

Der Tunnel ist ein annähernd neutraler Ausweichweg mit kleinem Zeitnachteil im Alleingang. Er kann bei Verkehr eine freie Linie bieten, verlangt aber genaueres Einlenken. Es wurden keine menschlichen Fahrzeiten gemessen.

## Bilder und Renderkosten

Chromium mit SwiftShader und mittlerem Profil. Die Vergleichsbilder verwenden feste Posen in der Spielkamera. Die Zeiten sind die Mediane von drei Frame-Aufrufen mit synchronem WebGL-Readback. Sie enthalten CPU-Last, Rasterisierung, Treiber und Auslesen. Die Messung liefert weder isolierte Hardware-GPU-Zeiten noch eine iPhone-Bildrate. Bei parallelen Tests kann die Ausführungszeit deutlich schwanken. Die Messung ohne Fahne schaltet nur das Auswurfmaterial ab, die Simulation bleibt aktiv. Partikelzahlen betreffen den Reifenauswurf. Die Rohdaten enthalten auch die CDP-Taskzeiten, Objekt- und Texturzahlen.

### Japan nach der Streckenskizze

![Streckenkarte mit Westschleife und rechtem Tunnel](world-v4/v44-crossing/japan-map.png)

Die Ampelkreuzung verwendet die Position des gelben Richtungspfeils direkt aus der Kartenberechnung (Station 148,96). Nach der linken Haarnadel weisen türkise Pfeile auf die linke Spur. Sie führt bei Station 945 nach unten, durch die enge obere Kehre, unter zwei Hauptstreckenabschnitten hindurch und bei Station 2240 auf die lange untere Gerade zurück. Die rechte Tunnelkurve um Station 3134 bleibt unverändert.

Neue Japan-Wochenenden verwenden `landscape: 3`. Ein laufendes Wochenende mit Kennung 2 behält die frühere Abzweigung auf der unteren Geraden. Die Hauptlinie, Fahrerwerte, Items und Rundenzahl bleiben erhalten. Die Fahrbahn, die seitliche Begrenzung, die Kameraführung und die Karten verwenden dieselbe abgetastete Kurve. Die physische Strecke im Tunnel wird entlang ihrer eigenen Bogenlänge gemessen. Der Rennfortschritt wird auf das gemeinsame Intervall abgebildet. Der erste Sektor hat unten ein eigenes Tor. Höhe und Fortschritt bestimmen die Ebene auch nach dem Laden. Weiterhin meldet die Zeitnahme erst nach allen Sektoren eine Runde.

### Vergleich der beiden Wege

[Messdaten](world-v4/west-loop.json) für Station 864 bis 2305. Der automatisierte Testpilot fährt den Spielerwagen t13 mit der jeweiligen Linienführung und bremst vor Kurven. Die Solofahrten verwenden 120 Hz, die zwei Expertenrennen 30 Hz Eingaben und 120 Hz Physik. Die Zeiten sind keine menschlichen Rekorde.

| Starttempo | Hauptweg | Westschleife | Zeitvorteil der Schleife |
|---|---:|---:|---:|
|70,2 km/h|13,658 s|13,617 s|0,042 s|
|91,8 km/h|13,525 s|13,025 s|0,500 s|
|108,0 km/h|13,492 s|12,958 s|0,533 s|

Die Schleife ist im Solotest etwas schneller, aber enger. In der schnellsten Solofahrt meldeten zwei Physikschritte Wandkontakt. Bei Verkehr entscheidet die tatsächliche Linie an der Einfahrt. In beiden Rennen kamen 13 von 13 Fahrzeugen über drei Runden ins Ziel. Die KI benötigte im Median 13,800 s unten (13 Durchfahrten) und 13,867 s oben (59). Der gesteuerte Spielerwagen fuhr zweimal unten und viermal oben. Bei einem separaten Qualifying mit dem Spielerwagen auf der Westschleife hatten alle 13 Fahrzeuge eine gewertete Zeit.

| Verfolgerkamera | Ansicht |
|---|---|
| Kreuzung | ![Ampeln und Zebrastreifen](world-v4/v44-crossing/japan-chase.jpg) |
| Abzweig | ![Linke Einfahrt](world-v4/v44-crossing/japan-fork.jpg) |
| Kehre | ![Tunnelkurve](world-v4/v44-crossing/japan-under.jpg) |
| Auffahrt | ![Rückkehr zur Geraden](world-v4/v44-crossing/japan-exit.jpg) |
| Bestehender Tunnel | ![Rechte Tunnelkurve](world-v4/v44-crossing/japan-tunnel.jpg) |

[Mobile Ansicht](world-v4/v44-crossing/japan-mobile.jpg) · [Detail der Kreuzung](world-v4/v44-crossing/japan-cross.jpg) · [WebGL-Messdaten](world-v4/v44-crossing/japan.json)

Chromium mit SwiftShader, Profil Mittel. Auf der Anfahrt wurden im mobilen Viewport 80 Draw Calls und 28.017 Dreiecke gemessen, in der Desktopansicht 81 und 30.948. In der Westkehre lagen die Werte bei 159 und 69.435. Es handelt sich um feste Kameraposen mit Software-Rendering. Die Zeiten mit synchronem Readback erlauben keine Aussage über iPhone-Bildraten.

Reproduktion mit `node scripts/measure-underpass.js --west` und bei lokalem Server unter `/carpet-grand-prix/` mit `node scripts/measure-worlds.js 8792 v44-crossing medium japan`. Das Prüfskript kontrolliert auch, dass in beiden Tunneln der Regen von oben aussetzt.

## Japan vor der Streckenskizze (gespeicherte Wochenenden mit Kennung 2)

| V4.3 | V4.4 |
|---|---|
|![Japan Verfolgerkamera base](world-v4/v44-base/japan-chase.jpg)|![Japan Verfolgerkamera after](world-v4/v44-after/japan-chase.jpg)|
|![Japan Mobil base](world-v4/v44-base/japan-mobile.jpg)|![Japan Mobil after](world-v4/v44-after/japan-mobile.jpg)|
|![Japan Abzweigung base](world-v4/v44-base/japan-fork.jpg)|![Japan Abzweigung after](world-v4/v44-after/japan-fork.jpg)|
|![Japan Unterführung base](world-v4/v44-base/japan-under.jpg)|![Japan Unterführung after](world-v4/v44-after/japan-under.jpg)|
|![Japan Auffahrt base](world-v4/v44-base/japan-exit.jpg)|![Japan Auffahrt after](world-v4/v44-after/japan-exit.jpg)|
|![Japan Kreuzung base](world-v4/v44-base/japan-cross.jpg)|![Japan Kreuzung after](world-v4/v44-after/japan-cross.jpg)|

| Messung | Draw Calls | Dreiecke | Partikel | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|[base mobile](world-v4/v44-base/japan.json)|73|24556|36|709.2|–|
|[base chase](world-v4/v44-base/japan.json)|76|28411|36|1255.8|1121.7|
|[after mobile](world-v4/v44-after/japan.json)|76|26866|36|732.7|–|
|[after chase](world-v4/v44-after/japan.json)|79|32019|36|2473.9|1955.4|

### Russland

| V4.3 | V4.4 |
|---|---|
|![Russland Verfolgerkamera base](world-v4/v44-base/russia-chase.jpg)|![Russland Verfolgerkamera after](world-v4/v44-after/russia-chase.jpg)|
|![Russland Mobil base](world-v4/v44-base/russia-mobile.jpg)|![Russland Mobil after](world-v4/v44-after/russia-mobile.jpg)|
|![Russland Drift base](world-v4/v44-base/russia-drift.jpg)|![Russland Drift after](world-v4/v44-after/russia-drift.jpg)|
|![Russland Eisrand base](world-v4/v44-base/russia-ice.jpg)|![Russland Eisrand after](world-v4/v44-after/russia-ice.jpg)|

| Messung | Draw Calls | Dreiecke | Partikel | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|[base mobile](world-v4/v44-base/russia.json)|80|24957|36|1104|–|
|[base chase](world-v4/v44-base/russia.json)|82|28602|36|2382.9|1781.7|
|[after mobile](world-v4/v44-after/russia.json)|80|24957|36|799.6|–|
|[after chase](world-v4/v44-after/russia.json)|82|28602|36|2540|2474.8|

### Bahrain

| V4.3 | V4.4 |
|---|---|
|![Bahrain Verfolgerkamera base](world-v4/v44-base/bahrain-chase.jpg)|![Bahrain Verfolgerkamera after](world-v4/v44-after/bahrain-chase.jpg)|
|![Bahrain Mobil base](world-v4/v44-base/bahrain-mobile.jpg)|![Bahrain Mobil after](world-v4/v44-after/bahrain-mobile.jpg)|
|![Bahrain Sandlippe base](world-v4/v44-base/bahrain-edge.jpg)|![Bahrain Sandlippe after](world-v4/v44-after/bahrain-edge.jpg)|
|![Bahrain Rückkehr base](world-v4/v44-base/bahrain-clean.jpg)|![Bahrain Rückkehr after](world-v4/v44-after/bahrain-clean.jpg)|

| Messung | Draw Calls | Dreiecke | Partikel | ms | ms ohne Fahne |
|---|---:|---:|---:|---:|---:|
|[base mobile](world-v4/v44-base/bahrain.json)|76|40437|36|655.9|–|
|[base chase](world-v4/v44-base/bahrain.json)|78|43916|36|1517.8|1800.9|
|[after mobile](world-v4/v44-after/bahrain.json)|76|43087|36|836.9|–|
|[after chase](world-v4/v44-after/bahrain.json)|78|46653|36|2094.3|1950.7|


## Reproduktion

Beide Stände unter `/carpet-grand-prix/` ausliefern, V4.3 auf Port 8791 und V4.4 auf 8792. Alle Befehle im neuen Checkout ausführen.

```sh
node scripts/measure-verge.js
node scripts/measure-snow.js --v44
node scripts/measure-snow.js --v44 --campaign
node scripts/measure-underpass.js
node scripts/measure-worlds.js 8791 v44-base medium
node scripts/measure-worlds.js 8792 v44-after medium
npm test -- tests/unit/{campaign-progress,one-lap-qualifying,world44,winter-surface,landscape43,world-weather,japan-pressure,road-terrain,pov-checkpoint}.test.js
npm run build:offline
npm run build:arcade-offline
```
