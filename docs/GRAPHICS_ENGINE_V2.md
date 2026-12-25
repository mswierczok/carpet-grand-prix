# Studio V2 – Miniaturwelt in WebGL 2

Die 22 Welten behalten die lokalen Three.js-Module 0.187.0 und ihre gebündelten
Kulissen. Der neu erzeugte IIFE-Build ist 612117 Bytes groß. Die HTML-Anzeigen
liegen außerhalb der Bildverarbeitung. Der 2D-Pfad benötigt keine Renderziele.
Der Renderer liest interpolierte Posen und Simulationszeiten. Die Änderungen an
Frankreich, Expertenplanung und Ausrüstung sind separat dokumentiert.

![Referenz links, Studio Hoch rechts](studio/worlds.webp)

Von oben nach unten sind Bahrain, Frankreich, Kanada, Korea, Russland,
Japan, England, Party-Modus und der bestätigte Ripper-Treffer zu sehen.
[Detailvergleich](studio/materials.webp) · [Ausrüstung](studio/equipment.webp) ·
[Mobile Steuerung](studio/mobile.webp)

## Implementierungsstand

|Technik|Niedrig|Mittel|Hoch|
|---|---|---|---|
|Prozedurales Noise|sechs periodische Oktaven für Materialdaten|zusätzliche Farbvariation|wie Mittel|
|Normal Mapping|Tangentendetails der Metallteile|auch Textil, Holz, Fahrbahn, Reifen und bemalte Kulissen|wie Mittel|
|Roughness Maps|PBR an Naben und Ausrüstung|wie Niedrig|wie Niedrig|
|Ambient Occlusion|gebackene Mikrohorizonte und vorhandene Kontaktschatten|wie Niedrig|zusätzlich acht lokale Tiefenproben|
|Weiche gerichtete Schatten|nur Kontaktschatten|statisches PCF 1024/2048|PCF 2048/4096, durch Hardware begrenzt|
|Subsurface Scattering|aus|Transmission für markierte Blattflächen|wie Mittel|
|Planare Spiegelung|aus|aus|ein russischer Modellteich, 256²|
|Kaustik|aus|aus|animierter flacher Teichgrund|
|Fresnel|Metallkanten und erhitzte Rakete|wie Niedrig|wie Niedrig|
|Volumetrischer Nebel|nur Distanznebel|nur Distanznebel|acht Integrationsschritte in Kanada, England, Schweden, Belgien|
|Bloom|aus|aus|HDR-Helligkeitsauszug, Viertelbreite und -höhe, acht Nachbarn|
|ACES Filmic|direkte Ausgabe|direkte Ausgabe|einmal im letzten Pass|

Automatisch startet mit dem mittleren Direktpfad. Nach mindestens zwei Sekunden
und einem Überschuss langsamer Frames (>33 ms) von 1,5 s sinkt das Pixelbudget.
Ein zweites unabhängiges langsames Fenster schaltet auf Niedrig mit 30-Hz-
Zeichengrenze. Keine automatischen Wechsel zurück innerhalb der Fahrt.
Hoch ist bewusst manuell. Ohne EXT_color_buffer_float wird Mittel verwendet.
Die Auswahl bleibt in den vorhandenen POV-Einstellungen gespeichert.

## Wartung

- `materials3d.js` berechnet beim Aufbau zwei kachelbare 128²-Datentexturen
  samt Mipmaps. Rot enthält die aus vier Höhenrichtungen gebackene Mikro-AO,
  Grün die Rauheit und Blau die Körnung. Die zweite Textur codiert
  normalisierte Gradienten. Farbatlanten bleiben sRGB. Die überwiegenden
  Phong-Flächen behalten ihre individuellen Glanzwerte. Nur ausgewählte
  Metallteile verwenden Standardmaterial. Die 3D-Anbauten behalten beim
  Zusammenfassen ihre UVs. Fresnel hängt vom Skalarprodukt aus Normale
  und Blickrichtung ab, die Düsen erhalten beim Schub einen heißen Saum.
- `illustrated-kit3d.js` verarbeitet markierte Kronen und Palmwedel innerhalb
  der bestehenden Batches. Rückseitiger Lichteinfall, gerichtete Lichtfarbe
  und Blickrichtung steuern eine dünne Streunäherung. Figuren bleiben opak.
  Statische Schatten werden nach Qualitätswechsel oder Kontextwiederherstellung
  erneuert. Bewegte Fahrzeuge behalten die bisherigen Kontaktschatten.
- `studio3d.js` blendet den Teich beim Rendern der gespiegelten, beschnittenen
  Kamera aus (Three Reflector, Frustumprüfung). Das gemeinsame Wellenfeld
  moduliert Spiegelkoordinaten und Lichtbündelung auf dem virtuellen Teichbett.
  Andere Teiche bleiben bemalte Modelle. Der Nebel integriert orts-, zeit- und
  höhenabhängige Dichte bis zur rekonstruierten Szenentiefe mit gerichteter
  Streuung. Keine Mehrfachstreuung. SSAO ist eine lokale Tiefennäherung.
- Linearer Halbfloat-Farbpuffer plus Tiefe, dann Helligkeitsschwelle 1,55,
  räumlicher Filter und Beimischung 0,24 im Ausgabepass. Schwelle und Stärke
  sind Uniforms. Die letzte Stufe wandelt mit ACES (Belichtung 0,92) und
  der sRGB-Ausgabe um. Ohne Postprocessing übernimmt Three diese Schritte.
  Größen folgen dem tatsächlichen Zeichenpuffer. Beim Verlassen von Hoch
  werden Spiegel, Vollbildgeometrie, Materialien und Renderziele freigegeben.
  Keine zusätzliche WebGL-Instanz.

## Vergleichsmessung

`SPECIAL=2 node scripts/measure-special.js B A C` erzeugt lokale Teststände.
Je einen Testserver mit `CGP_TEST_PORT` aus cef42b8 und dem neuen Checkout starten.
Danach im aktuellen Checkout diese zwei Aufrufe mit lokalem Chromium ausführen.

```sh
node scripts/measure-studio.js 4298 before boost hit bahrain france russia canada korea japan england
node scripts/measure-studio.js 4299 high boost hit bahrain france russia canada korea japan england
```

Chromium/SwiftShader, 480 × 270, ein Bild pro requestAnimationFrame mit
synchronem Pixel-Readback. Drei Aufwärmbilder, dann sieben Messungen,
Median in ms. CPU bezeichnet die beobachtete Zeit im draw-Aufruf, inklusive
möglicher Treiberwartezeit. Vergleichsaufnahme mit 13 Autos in Bahrain,
Kulissendetails auf den anderen Strecken sowie identischen eingefrorenen
Simulationsbildern für Schub und Treffer. Frankreich hat ein geändertes
Layout. Diese kurzen Messreihen unter geteilter CPU-Last eignen sich zur
Funktionsprüfung. Weder GPU-Speicher noch iPhone-Bildraten sind daraus
ableitbar. Hoch benötigt zusätzlich 480 × 270 Farbe und Tiefe, 120 × 68 Bloom
und in Russland 256 × 256 für die Spiegelung. Die übrigen Profile zeichnen direkt.

|Szene|Frame alt/hoch|CPU alt/hoch|Draw Calls alt/hoch|Dreiecke alt/hoch|Texturen alt/hoch|
|---|---:|---:|---:|---:|---:|
|bahrain|702/550|5/6|162/164|74503/74507|25/31|
|france|420/341|2/4|17/20|22552/17968|25/31|
|canada|315/269|1/2|16/18|15072/15076|24/30|
|korea|293/249|2/2|15/17|17870/17874|24/30|
|russia|180/270|1/2|15/33|10711/21428|24/31|
|japan|169/256|1/3|14/16|13674/13678|25/31|
|england|279/379|2/2|20/22|16822/16826|25/31|
|boost|304/427|3/4|65/67|20634/20638|25/31|
|hit|497/500|3/5|104/120|34970/35010|25/31|

[Frankreich auf dem Desktop](studio/desktop.webp)
