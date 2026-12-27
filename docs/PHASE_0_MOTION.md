# Phase 0 · Bewegungsunschärfe und Boost-Kamera

Grundlage ist `55bebbc` nach PR #87. Alle Veränderungen am Spiel liegen im Renderer und den Versionsverweisen der HTML-Einstiege. Das Modul `camera3d.js` bleibt bytegleich. Die Normalfahrt behält ihre Kameraposition, Kurvennachführung, Brückenkorrektur und ihr geschwindigkeitsabhängiges Sichtfeld. Der Party-Modus liefert ausschließlich das vorhandene Signal `visual.equipment.active > 0`. Kein zusätzlicher Item-Timer, keine veränderten Spielstände, Steuerbefehle oder Fahrwerte.

## Warum der Effekt bislang schwach war

Die alte Automatik skalierte den Filter mit 0,55 × 0,73 × km/h / 185. Bei 115,69 km/h ergab das nur 0,251. Auf niedriger Grafik entfiel die automatische Unschärfe ganz. Beim Schub sprang der Filter am Ende sofort zurück. Die Kamera näherte sich kurz stärker an und blieb anschließend bei 8,7 %.

## Darstellung

* `createSpeedView` in `src/rendering/studio3d.js` berechnet die visuelle Geschwindigkeit aus der Längsbewegung. Die Stärke steigt bei Normalfahrt mit `1.6 v² / (v² + 10000)`, v in km/h. Im Schub kommt `1.35 v / (v + 20)` hinzu. Die Automatik verwendet 0,82 × Auflösungsskala, bei niedriger Grafik 0,48. Manuell sind Aus, Niedrig, Mittel und Hoch mit 0 / 0,48 / 0,82 / 1 wählbar. Im Stand, in der Pause und in der Übersicht wird der Filter übersprungen.
* `src/rendering/studio3d.js` nutzt dieselbe Bildkopie und denselben Shader-Pass nach der Farbkonvertierung. Die zentralen 36 % der Bildbreite bleiben ungefiltert. Nach außen nimmt die Abtaststrecke weich zu. Vier versetzte Abtastungen und ein scharfer Quellwert ergeben die radiale Spur. Das räumlich stabile Muster reduziert Doppelkonturen. Das Vorzeichen der Fahrt und der seitliche Schlupf bestimmen die Richtung. Der Effekt ist eine Bildraum-Näherung ohne Bewegungsvektoren einzelner Objekte. Das HTML-HUD bleibt außerhalb der Pipeline.
* Der Winkel zur Fluchtpunktregion steuert die Geschwindigkeitsstreifen. Die Helligkeit steigt während der gesamten Zündung. Nach dem letzten aktiven Tick klingen Filterzuschlag, Hitzeflimmern und Streifen gemeinsam mit einer Zeitkonstante von 100 ms aus. Niedrige Grafik verwendet drei statt fünf Abtastungen und überspringt bei normaler Fahrt den Streifencode. In der Automatik auf Niedrig kostet Bewegung damit gegenüber dem zuvor abgeschalteten Effekt eine Bildkopie und einen Durchgang. Aus deaktiviert ihn vollständig.
* `src/rendering/arcade3d.js` übergibt den geglätteten Kamerastand als Kopie. Kamera und Blickziel bewegen sich gemeinsam auf das Fahrzeug zu. Das Blickziel sinkt zusätzlich um bis zu 3,2 Einheiten, damit der Heckflügel im Bild bleibt. Die Annäherung erreicht nach 0,2 s rund 95 % des Zielwerts. Nach Zündende bleibt nach 0,33 s noch rund 5 % des Zooms. Das Sichtfeld erhält keinen Boost-Impuls. Die vertikale Schwingung entfällt. Kamera und Filter lassen sich weiterhin unabhängig abschalten.

### Wahl der Kameradistanz

Geometrievergleich in der normalen Korea-Perspektive bei 115,69 km/h. Abstand 28,7, Höhe 16,1, Vorblick 52 + 0,09 × Geschwindigkeit in Spieleinheiten/s. Bei 393 × 852 wurden die Punkte 5,4 Einheiten vor und hinter dem Fahrzeugmittelpunkt auf Bodenhöhe projiziert. Der sichtbare Längsabschnitt zwischen diesen Punkten misst ohne Zoom rund 118 Pixel. Bei 15 / 20 / 25 % mit korrigiertem Blickziel sind es rund 138 / 146 / 156 Pixel. 20 % erhält rund 37 Einheiten sichtbare Breite in 35 Einheiten Entfernung und vergrößert den Wagen deutlich. Das ist eine Projektionsrechnung. Die folgenden Spielaufnahmen verwenden die gewählten 20 %.

## Reproduktion

Beide Stände jeweils unter `/carpet-grand-prix/` auf einem lokalen Webserver bereitstellen. Im aktuellen Checkout die vorhandene Playwright-Installation verwenden. Das Skript startet Chromium mit SwiftShader.

```sh
node scripts/measure-phase0.js 4213 before
node scripts/measure-phase0.js 4212 after
npx vitest run tests/unit/arcade3d.test.js
npx playwright test tests/browser/miniature.spec.js --project=chromium --project=mobile-chromium
```

Die Kameravergleiche nutzen die echte 3D-Rennseite mit kopierten Renderzuständen ohne HUD, feste Positionen, t13, Grafik Mittel und automatische Bewegungsunschärfe. Die angegebene Höchstgeschwindigkeit ist die normale Fahrzeuggrenze aus den geladenen Parametern. 150 km/h ist ein zusätzlicher künstlicher Anzeigetest über dieser Grenze. Die Fahrzeugphysik wird dafür nicht verändert. Die Messsequenz zeigt 34 Bilder in 12 Hz mit 2 s Zündung ab Bild 3 (nullbasiert). Die Kameratests prüfen die vollen 1 / 2 / 3 s separat bei 30, 60 und 120 Hz, zusätzlich Pause, Bremsen, Stillstand, Rückwärtsfahrt und unabhängige Schalter.

## Bildvergleich

[Bewegungsvergleich als MP4](phase0/boost.mp4) · [Messdaten vorher](phase0/before.json) · [Messdaten nachher](phase0/after.json)

Im Hochformat steht der alte Stand links, Phase 0 rechts. Im Querformat steht der alte Stand oben. Die Zahlen sind Eingabewerte des Filters. Die tatsächliche Länge der Spur hängt zusätzlich von Pixelposition, Auflösung und Shader ab.

|Korea, gleiche Szene|Vorher|Phase 0|393 × 852|1280 × 720|
|---|---:|---:|---|---|
|Stillstand|0|0|[Mobil](phase0/korea-393-0.webp)|[Desktop](phase0/korea-1280-0.webp)|
|50 km/h|0,109|0,262|[Mobil](phase0/korea-393-50.webp)|[Desktop](phase0/korea-1280-50.webp)|
|100 km/h|0,217|0,656|[Mobil](phase0/korea-393-100.webp)|[Desktop](phase0/korea-1280-100.webp)|
|115,69 km/h, normale Grenze|0,251|0,751|[Mobil](phase0/korea-393-max.webp)|[Desktop](phase0/korea-1280-max.webp)|
|150 km/h|0,326|0,908|[Mobil](phase0/korea-393-150.webp)|[Desktop](phase0/korea-1280-150.webp)|
|Schub bei 115,69 km/h|0,843|1,695|[Mobil](phase0/korea-393-boost.webp)|[Desktop](phase0/korea-1280-boost.webp)|
|83 ms nach Schubende|0,251|1,161|[Mobil](phase0/korea-393-return.webp)|[Desktop](phase0/korea-1280-return.webp)|
|Filter aus|0|0|[Mobil](phase0/korea-393-off.webp)|[Desktop](phase0/korea-1280-off.webp)|

![Boost in Korea, vorher links und Phase 0 rechts](phase0/korea-393-boost.webp)

### Sicht über Höhenwechsel

Koreas [Bergpassage mobil](phase0/korea-393-ridge.webp) und [am Desktop](phase0/korea-1280-ridge.webp) liegen auf 13,89 Einheiten Höhe. Die Stadtansicht oben liegt auf Höhe null. Die folgenden Einzelbilder verwenden nacheinander die erste, zweite und dritte Ausbaustufe, jeweils mit halber Restdauer.

|Strecke|Basis|Plus|Doppelplus|
|---|---|---|---|
|Japan|[Einfahrt](phase0/japan-393-0.webp)|[Tunnelmitte](phase0/japan-393-1.webp)|[Ausfahrt](phase0/japan-393-2.webp)|
|Bahrain|[Erste Kuppe](phase0/bahrain-393-0.webp)|[Senke](phase0/bahrain-393-1.webp)|[Zweite Kuppe](phase0/bahrain-393-2.webp)|
|Russland|[Anstieg](phase0/russia-393-0.webp)|[Brückendeck](phase0/russia-393-1.webp)|[Abfahrt](phase0/russia-393-2.webp)|

## Rendering-Aufwand und Abnahme

Median von sechs synchronisierten Bildern nach zwei Vorläufen pro Stand und Pose. Gemessen wurde die Zeit um den Browseraufruf einschließlich GPU-Synchronisation über ein ausgelesenes Pixel. CPU-Software-WebGL mit SwiftShader erreicht hier keine Echtzeit. Die Werte sind als relativer Vergleich zu verstehen. Die Stichprobe ist klein und enthält Schwankungen, die auch bei deaktiviertem Filter sichtbar sind.

|Auflösung|Szene|Vorher ms|Phase 0 ms|Draw Calls vorher / nachher|
|---|---|---:|---:|---:|
|393 × 852|Filter aus|1208,8|1226,6|98 / 98|
|393 × 852|Normal, maximale Geschwindigkeit|1219,2|1250,8|99 / 99|
|393 × 852|Boost|1253,5|1240,0|99 / 99|
|1280 × 720|Filter aus|2998,1|2935,6|113 / 113|
|1280 × 720|Normal, maximale Geschwindigkeit|2911,3|3103,4|114 / 114|
|1280 × 720|Boost|3025,4|3227,6|114 / 114|

Im Hochformat betrug der Unterschied bei Normalfahrt rund +2,6 %, beim Boost −1,1 %. Auf dem Desktop lagen beide Bewegungsfälle rund 6,6 % höher. Auf Mittel bleiben Durchgänge und Dreieckszahlen in allen Vergleichsposen der Tabelle gleich. Die unbehandelten PNGs sind im Stillstand und mit ausgeschaltetem Filter bei Normalfahrt jeweils pixelgleich. Auch bei 50/100/150 km/h und normalem Maximum blieben die mittleren 20 % der Bildbreite in beiden Auflösungen pixelgleich. Die mittlere absolute RGB-Abweichung an den äußeren 20 % bei normalem Maximum lag im Hochformat links bei 7,61 und rechts bei 6,42 von 255. Diese Werte wurden vor der WebP-Kompression ermittelt.

Die Einzelbilder zeigen jeweils den Stand nach zwei 1/12-s-Schritten. Bei aktivem Boost sind dann 18,36 % Annäherung erreicht. Der Clip zeigt den weiteren Verlauf einschließlich der gehaltenen 20 % und der Rückfahrt. Bei den kontrollierten Höhenproben blieben Fahrer, Heckflügel und Fahrtrichtung erkennbar. Einzelne Kurven, wechselnde Verkehrslagen und die Dauerleistung auf realen Telefonen lassen sich damit nur begrenzt beurteilen. Kein Hardwaretest auf einem iPhone. Die Hochformat-Messung mit 393 × 852 ist ein Chromium-Viewport, der separate Mobiltest benutzt das Pixel-7-Profil.

Lokal bestanden neun Kameratests und beide Chromium-Bildtests (Desktop und Mobil), einschließlich gespeicherter Schalter und des niedrigen Grafikprofils. Das lokale Three.js-Bundle wurde geprüft und beide Offline-Builds wurden erstellt.
