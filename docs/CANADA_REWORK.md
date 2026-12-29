# Kanada · Herbstwald und Flussfurt

Ausgangsstand ist [c10584e](https://github.com/mswierczok/carpet-grand-prix/commit/c10584e). Die neue Landschaft gilt für neu gestartete Kanada-Wochenenden. Ältere Spielstände behalten ihre gespeicherte Landschaft einschließlich des bisherigen Höhenprofils.

## Position und Linienführung

**Die Furt liegt auf der parallelen Gegengeraden**, im Bild rechts der Holzbrücke. Die Gerade direkt nach der Brücke bleibt trocken. Am Übergang bei Station 1632 fährt man nach Norden, auf der Brücke bei 2700 nach Süden. Die Mittelpunkte liegen bei (368,75 / 354,11) und (222,50 / 404,73). Der Richtungsunterschied beträgt rund 178 Grad.

| Blick | Vorher | Jetzt |
|---|---|---|
| Holzbrücke links, Gegengerade rechts | ![Alte Querung](world-v4/river-before/canada-river.jpg) | ![Beide Querungen](world-v4/river-after/canada-river.jpg) |
| Gesamte Runde | ![](world-v4/river-before/canada-overview.jpg) | ![](world-v4/river-after/canada-overview.jpg) |
| Anfahrt | ![](world-v4/river-before/canada-approach.jpg) | ![](world-v4/river-after/canada-approach.jpg) |
| Durchfahrt | ![](world-v4/river-before/canada-chase.jpg) | ![](world-v4/river-after/canada-chase.jpg) |
| Zwei Gegner voraus | ![](world-v4/river-before/canada-pack.jpg) | ![](world-v4/river-after/canada-pack.jpg) |
| Brücke | ![](world-v4/river-before/canada-bridge.jpg) | ![](world-v4/river-after/canada-bridge.jpg) |
| Hochformat | ![](world-v4/river-before/canada-mobile.jpg) | ![](world-v4/river-after/canada-mobile.jpg) |

Der Test [canada-ford.test.js](../tests/unit/canada-ford.test.js) vergleicht sämtliche Punkte der horizontalen Mittellinie und die Zeitnahmetore mit Landschaft 1. Außerhalb von Station 1540–1724 stimmen Höhe und Neigung im Abstand von zwei Spieleinheiten überein. Das schließt Kurve 1, beide Sweeper, den langen Bogen und die Holzbrücke ein. Die Brücke bleibt 14 Einheiten hoch.

## Fahren und Wasserwiderstand

Zwei weich gerundete Ufer heben die Straße um je 0,72 m über das Bett. Das ergibt eine Senke, ohne dass der Untergrund des Kinderzimmers die Straße schneidet. Die Wasserschicht über dem Asphalt beträgt in der Mitte rund 17 cm. Fahrzeug, Kamera und Fahrbahngitter folgen dem vorhandenen Höhenmodell.

Auf den zwölf Metern zwischen 1612 und 1652 steigt der Wasserwiderstand über die ersten 2,4 m an und fällt über die letzten 2,4 m wieder ab. Die Zusatzverzögerung ist proportional zur Geschwindigkeit. Bei Renntempo geht ein Teil des Antriebs im Wasser verloren. Bei niedriger Geschwindigkeit bleibt die Anfahrleistung erhalten. Es gibt keinen Timer und keinen Restzustand am Auto. Spieler und KI benutzen dieselbe Berechnung.

| Ausrollversuch | Ausfahrt trocken | Ausfahrt nass | Differenz |
|---|---:|---:|---:|
| 81 km/h | 75,36 | 65,55 | 9,80 km/h |
| 108 km/h | 101,00 | 91,14 | 9,87 km/h |
| 140,4 km/h | 131,52 | 121,85 | 9,67 km/h |

Die Differenzen stammen aus ungerundeten Messwerten. Der letzte Ausrollversuch startet absichtlich über dem normalen Teamlimit. Abhängig von Gas, Bremsen, Verkehr und Geschwindigkeit kann die tatsächliche Änderung abweichen.

Zwei vollständige Expert-Rennen mit demselben Kampagnenfeld, Startwert 4171 und automatisierten Spielereingaben liefen mit 30 Hz Eingaben und 120 Hz Physik. Alle 13 Wagen beendeten alle drei Runden. Unter den 39 Furtpassagen gab es keine gemessenen Wand- oder Randkontakte. Der Median der individuellen Verluste betrug **10,73 km/h** gegenüber 0,00 km/h zuvor. Das Spielerauto fuhr in Runde 3 mit 115,33 km/h ein, mit 104,38 km/h aus und erreichte an der Brücke wieder 114,95 km/h. Bis zum letzten Zieleinlauf vergingen 98,96 statt 97,62 Sekunden. [Rohdaten für alle Fahrzeuge](world-v4/canada-ford.json)

## Gestaltung und Kosten

Der Fluss schwenkt unter der Holzbrücke zur Furt und verbreitert sich am inneren Ufer. Tiefenfarben, bewegte Lichtmuster und blickwinkelabhängige Reflexe nutzen das vorhandene Wassermaterial mit einer vereinfachten Phong-Variante für Kanada und einem einzigen transparenten Durchgang. Die Straße dunkelt am Ufer ab. Die Reflexe sind eine Näherung ohne zweite Szenenberechnung. Steine, Schilf und Kontaktverschattung folgen der Uferlinie.

Die Laubkronen haben in der Nähe mehr Segmente, unterschiedliche Neigung und hellere obere Büschel. Geschwungene Stämme mit breiterem Fuß, zusätzliche Äste und gestaffelte Baumgruppen ergänzen den Herbstwald. Die Felsringe haben zwölf statt acht Seiten. Das Gelände steigt besonders im Norden und Osten an. Die bestehenden Normal- und Rauheitskarten, die Bodenschatten, Detailstufen und Instanzgruppen bleiben im Einsatz.

Die Spritzer verwenden analytische Flugbahnen mit seitlichem Auswurf, Schwerkraft und geschätzten vorherigen Radpositionen auf der kurzen Geraden. Der Pool fasst maximal 936 Tropfen und 52 Wellenringe. Die Anzahl sinkt mit Entfernung und Grafikstufe. [Der Partikeltest](../tests/unit/world-weather.test.js) prüft 13 gleichzeitige Durchfahrten auf allen drei Stufen und den leeren Pool nach der Furt.

## Renderingvergleich

Die erste CI-Messung am Start überschritt mit 94.422 Dreiecken die Grenze von 90.000. Kleinere Sichtbarkeitszellen, vereinfachte Fernkronen und geringere Entfernungen für die feinste Geometrie senkten die Zahl im lokalen WebGL-Nachtest auf 74.530 am Desktop und 66.286 in der mobilen Chromium-Emulation. Die Tabelle zeigt die anschließende Messung mit dem vereinfachten Wasser-Shader.

Chromium mit SwiftShader auf Stufe Mittel. Die Werte stammen aus den gleichen Kamerapositionen bei 122 Spieleinheiten/s. Die Kamerabilder verwenden reproduzierbar gesetzte Posen, beim Gruppenbild auch für zwei Gegner. Die Rennmessungen oben stammen separat aus der laufenden Simulation.

| Ansicht | Draw Calls vorher → jetzt | Dreiecke vorher → jetzt | Median je Bild vorher → jetzt |
|---|---:|---:|---:|
| Furt, 393 × 852 | 80 → 82 | 33.046 → 24.815 | 1.459 → 1.695 ms |
| Furt, 960 × 540 | 81 → 83 | 38.295 → 31.157 | 4.511 → 4.836 ms |
| Zwei Gegner im Wasser | 93 → 95 | 48.944 → 38.853 | – |
| Holzbrücke | 82 → 82 | 39.333 → 38.405 | – |
| Übersicht | 162 → 162 | 92.913 → 91.271 | – |

Das Hochformat ist ein mobiler Viewport in Chromium. Die Messung umfasst drei synchronisierte Einzelbilder mit WebGL-Auslesen auf einer geteilten CPU. Der Median stieg im Hochformat um rund 16 %, im Querformat um rund 7 %. Die Streuung ist groß. Allein im Querformat schwankten die neuen Messungen zwischen 3.746 und 6.887 ms. Das Ausblenden des Sprays ergab 4.188 ms im Median, sein isolierter Zeitanteil ist damit nicht belastbar messbar. 30 Tropfen beim Einzelwagen, 60 bei den zwei vorausfahrenden Wagen. Auf trockener Anfahrt und Brücke wurden keine Tropfen gemeldet. Flüssigkeit und Energieverbrauch auf Smartphone-Hardware, insbesondere iPhone Safari, bleiben offen.

[Rendering vorher](world-v4/river-before/canada.json) · [Rendering jetzt](world-v4/river-after/canada.json)

### Reproduktion

Die Server liefern unter `/carpet-grand-prix/` auf Port 8809 den Stand c10584e und auf Port 8808 den neuen Stand aus. Alle Skripte vom neuen Stand aus aufrufen.

```sh
node scripts/measure-canada.js
node scripts/measure-worlds.js 8809 river-before medium canada
node scripts/measure-worlds.js 8808 river-after medium canada
npm test -- tests/unit/canada-ford.test.js tests/unit/road-terrain.test.js tests/unit/world-weather.test.js
```
