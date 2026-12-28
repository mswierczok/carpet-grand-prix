# Miniature World V4.1

Ausgangspunkt ist [V4 auf main](https://github.com/mswierczok/carpet-grand-prix/tree/7a12f18f61bdb70d93c8811c0d5ac58cc531bd87). Der Renderer liest die bestehenden Fahrzeugposen und Zeitstempel. Sand und Wasser ändern weder Bodenhaftung noch Kollisionen. Fahrweg, Höhenprofile, Kamera, Bewegungsfilter, KI und Items bleiben unverändert.

## Nahbereich und Licht

- Die bestehende Sichtprüfung schaltet pro 48er-Geländezelle zusätzliche Dreiecke zu. Neue Stützpunkte greifen die lokale Höhe beziehungsweise die Felsnormale auf. Die Außenkanten bleiben gleich, damit in der Ferne keine Risse entstehen. Die Distanz beträgt auf Mittel 125, auf Hoch 195 Spieleinheiten mit 24 Einheiten Reserve beim Wegfahren. Niedrig behält das Grundnetz.
- Baumstämme verjüngen sich. Drei versetzte, unregelmäßige Blattgruppen ersetzen in der Nähe die einzelne Fernkrone. Die Kronenteile wechseln gemeinsam mit dem Stamm. Felsbrocken und Büsche an den Dünen und Bergflanken haben eigene Nahmodelle. Fensterbänke, Gesimse, Brückenkappen und Mauerabschlüsse werden zellenweise als Instanzen zugeschaltet. Die Fassaden bleiben handgezeichnete Atlanten.
- Die vorhandenen Normalen- und Rauheitskarten bleiben aktiv. Eine beim Aufbau gemalte Kontaktkarte (768 × 768) verschattet das Gelände unter Häusern, Felsen, Pflanzen und Brückenzufahrten. Die maximale Abdunklung beträgt auf Niedrig 28 %, sonst 43 %, nachts 33 %. Fensterlaibungen und Sockel erhalten lokale Schatten. Die Fahrzeugkontaktmaske hat eine stärkere Kernzone. Auf Hoch nutzt der vorhandene Tiefenpass dieselben acht AO-Abtastungen mit höherer Gewichtung und einer Obergrenze von 29 %. Kein zusätzlicher Vollbildpass.

## Vergleich der acht Strecken

Je Paar links V4 und rechts V4.1. Die Vorschaubilder führen zu den Originalaufnahmen. Die Kamera blickt aus einer reproduzierbaren Rennpose mit etwa 132 km/h. Unterschiedliche Ausschnitte zwischen Hoch- und Querformat sind beabsichtigt.

| Strecke | Mobil 393 × 852 | Desktop 960 × 540 |
|---|---|---|
| Bahrain | [<img alt="bahrain mobile base" width="85" src="world-v4/v41-base/bahrain-mobile.jpg">](world-v4/v41-base/bahrain-mobile.jpg) [<img alt="bahrain mobile final" width="85" src="world-v4/v41-final/bahrain-mobile.jpg">](world-v4/v41-final/bahrain-mobile.jpg) | [<img alt="bahrain chase base" width="194" src="world-v4/v41-base/bahrain-chase.jpg">](world-v4/v41-base/bahrain-chase.jpg) [<img alt="bahrain chase final" width="194" src="world-v4/v41-final/bahrain-chase.jpg">](world-v4/v41-final/bahrain-chase.jpg) |
| Kanada | [<img alt="canada mobile base" width="85" src="world-v4/v41-base/canada-mobile.jpg">](world-v4/v41-base/canada-mobile.jpg) [<img alt="canada mobile final" width="85" src="world-v4/v41-final/canada-mobile.jpg">](world-v4/v41-final/canada-mobile.jpg) | [<img alt="canada chase base" width="194" src="world-v4/v41-base/canada-chase.jpg">](world-v4/v41-base/canada-chase.jpg) [<img alt="canada chase final" width="194" src="world-v4/v41-final/canada-chase.jpg">](world-v4/v41-final/canada-chase.jpg) |
| Korea | [<img alt="korea mobile base" width="85" src="world-v4/v41-base/korea-mobile.jpg">](world-v4/v41-base/korea-mobile.jpg) [<img alt="korea mobile final" width="85" src="world-v4/v41-final/korea-mobile.jpg">](world-v4/v41-final/korea-mobile.jpg) | [<img alt="korea chase base" width="194" src="world-v4/v41-base/korea-chase.jpg">](world-v4/v41-base/korea-chase.jpg) [<img alt="korea chase final" width="194" src="world-v4/v41-final/korea-chase.jpg">](world-v4/v41-final/korea-chase.jpg) |
| Frankreich | [<img alt="france mobile base" width="85" src="world-v4/v41-base/france-mobile.jpg">](world-v4/v41-base/france-mobile.jpg) [<img alt="france mobile final" width="85" src="world-v4/v41-final/france-mobile.jpg">](world-v4/v41-final/france-mobile.jpg) | [<img alt="france chase base" width="194" src="world-v4/v41-base/france-chase.jpg">](world-v4/v41-base/france-chase.jpg) [<img alt="france chase final" width="194" src="world-v4/v41-final/france-chase.jpg">](world-v4/v41-final/france-chase.jpg) |
| England | [<img alt="england mobile base" width="85" src="world-v4/v41-base/england-mobile.jpg">](world-v4/v41-base/england-mobile.jpg) [<img alt="england mobile final" width="85" src="world-v4/v41-final/england-mobile.jpg">](world-v4/v41-final/england-mobile.jpg) | [<img alt="england chase base" width="194" src="world-v4/v41-base/england-chase.jpg">](world-v4/v41-base/england-chase.jpg) [<img alt="england chase final" width="194" src="world-v4/v41-final/england-chase.jpg">](world-v4/v41-final/england-chase.jpg) |
| Russland | [<img alt="russia mobile base" width="85" src="world-v4/v41-base/russia-mobile.jpg">](world-v4/v41-base/russia-mobile.jpg) [<img alt="russia mobile final" width="85" src="world-v4/v41-final/russia-mobile.jpg">](world-v4/v41-final/russia-mobile.jpg) | [<img alt="russia chase base" width="194" src="world-v4/v41-base/russia-chase.jpg">](world-v4/v41-base/russia-chase.jpg) [<img alt="russia chase final" width="194" src="world-v4/v41-final/russia-chase.jpg">](world-v4/v41-final/russia-chase.jpg) |
| Italien | [<img alt="italy mobile base" width="85" src="world-v4/v41-base/italy-mobile.jpg">](world-v4/v41-base/italy-mobile.jpg) [<img alt="italy mobile final" width="85" src="world-v4/v41-final/italy-mobile.jpg">](world-v4/v41-final/italy-mobile.jpg) | [<img alt="italy chase base" width="194" src="world-v4/v41-base/italy-chase.jpg">](world-v4/v41-base/italy-chase.jpg) [<img alt="italy chase final" width="194" src="world-v4/v41-final/italy-chase.jpg">](world-v4/v41-final/italy-chase.jpg) |
| Japan | [<img alt="japan mobile base" width="85" src="world-v4/v41-base/japan-mobile.jpg">](world-v4/v41-base/japan-mobile.jpg) [<img alt="japan mobile final" width="85" src="world-v4/v41-final/japan-mobile.jpg">](world-v4/v41-final/japan-mobile.jpg) | [<img alt="japan chase base" width="194" src="world-v4/v41-base/japan-chase.jpg">](world-v4/v41-base/japan-chase.jpg) [<img alt="japan chase final" width="194" src="world-v4/v41-final/japan-chase.jpg">](world-v4/v41-final/japan-chase.jpg) |

## Bahrain

Die Düne reicht über die beiden vorhandenen Kuppen von 1380 bis 1670. Der Straßen-Shader ersetzt die Asphaltfarbe mit Sand, Windrillen und einem dunkleren Rand. Außerhalb liegen drei windverformte Flecken bei 625, 2180 und 2970. Die Staubprobe nutzt die Reifenpositionen und dieselbe Grundform. Feines Bildrauschen am Übergang wird bei der Probe angenähert.

| Verwehung vorher | Verwehung nachher |
|---|---|
|[<img alt="bahrain deposit base" width="345" src="world-v4/v41-base/bahrain-deposit.jpg">](world-v4/v41-base/bahrain-deposit.jpg) | [<img alt="bahrain deposit final" width="345" src="world-v4/v41-final/bahrain-deposit.jpg">](world-v4/v41-final/bahrain-deposit.jpg) |

Die vier Aufstandspunkte folgen den Modellachsen bei −4,03 und +3,14 und den Seitenabständen ±2,1. Die Neigung verkürzt die horizontale Projektion. Die interpolierten Radzentren werden zwischen Bildern verbunden. Bei Sprüngen ab 35 Einheiten wird keine falsche Verbindung gezeichnet. Die Spurtiefe entsteht durch die Deckung der Rillen und den Helligkeitsunterschied benachbarter Texel. Die vier Weltbereiche teilen eine Alphamaske in einer Canvas-Textur. Niedrig nutzt 512 × 256, Mittel 1024 × 512 und Hoch 2048 × 1024. Die Größe hängt weder von Rundenzahl noch Fahrzeit ab.

Die [Testfahrt](world-v4/v41-final/dunes.json) verwendet 13 Fahrzeuge, Experte, 30 Hz Eingaben und 120 Hz Physik. Die Aufnahmen zeigen dieselbe pausierte Prüfpose vor dem Start und nachdem das letzte Auto im jeweiligen Umlauf die Dünen verlassen hat. Der Zeitpunkt liegt jeweils vor dem nächsten Zielstrich. Der Test prüft die zunehmende Summe aller Alpha-Werte, Pause und Zurücksetzen beim Rennwechsel.

| Vor dem Start | Erste Durchfahrt |
|---|---|
|[<img alt="dunes 0 final" width="345" src="world-v4/v41-final/dunes-0.jpg">](world-v4/v41-final/dunes-0.jpg) | [<img alt="dunes 1 final" width="345" src="world-v4/v41-final/dunes-1.jpg">](world-v4/v41-final/dunes-1.jpg) |
| Zweite Durchfahrt | Dritte Durchfahrt |
|[<img alt="dunes 2 final" width="345" src="world-v4/v41-final/dunes-2.jpg">](world-v4/v41-final/dunes-2.jpg) | [<img alt="dunes 3 final" width="345" src="world-v4/v41-final/dunes-3.jpg">](world-v4/v41-final/dunes-3.jpg) |

**Grenze der Wiederherstellung** Die Maske bleibt beim Pausieren und Fortsetzen im selben Renderer erhalten. Eine neue Rennzeit löscht die Maske. Nach einem vollständigen Neuladen startet die Grafik ohne alte Spuren. Der Spielstand enthält keine vier Radpfade pro Fahrzeug. Die Grafik schreibt auch keine zusätzliche Textur in den knapp bemessenen Browserspeicher.

## Japan

Das Himmelslicht steigt von 1,52 auf 2,08. Die Fassaden erhalten etwas mehr Eigenlicht und farbige Lichtanteile aus der jeweiligen Reklame. Die Spiegelungen auf nassem Asphalt und die Tunnellampen bleiben erhalten. Sprühnebel und Tropfen starten an den Hinterreifen. Der Vektor der Fahrzeugbewegung bestimmt die Richtung, die Geschwindigkeit die Länge, Dichte und seitliche Ausdehnung. Der nächste Leuchtkasten färbt die Partikel. Die Öffnung des Sprühfächers folgt näherungsweise der Pfützenform. Unter dem Tunneldach stoppt der Regen, das Spray bleibt aktiv. Maximal 936 wiederverwendbare Partikelplätze decken alle 13 Fahrzeuge ab. Ferne Autos erhalten weniger Partikel, jenseits 170 Einheiten keine. Die Spurmaske in Bahrain gilt auch außerhalb des Sichtfelds.

| Prüfpose | V4 | V4.1 | Spray V4 → V4.1 |
|---|---|---|---|
| 38 km/h | [<img alt="japan slow base" width="240" src="world-v4/v41-base/japan-slow.jpg">](world-v4/v41-base/japan-slow.jpg) | [<img alt="japan slow final" width="240" src="world-v4/v41-final/japan-slow.jpg">](world-v4/v41-final/japan-slow.jpg) | 12 → 20 |
| 104 km/h | [<img alt="japan medium base" width="240" src="world-v4/v41-base/japan-medium.jpg">](world-v4/v41-base/japan-medium.jpg) | [<img alt="japan medium final" width="240" src="world-v4/v41-final/japan-medium.jpg">](world-v4/v41-final/japan-medium.jpg) | 12 → 32 |
| 184 km/h | [<img alt="japan fast base" width="240" src="world-v4/v41-base/japan-fast.jpg">](world-v4/v41-base/japan-fast.jpg) | [<img alt="japan fast final" width="240" src="world-v4/v41-final/japan-fast.jpg">](world-v4/v41-final/japan-fast.jpg) | 12 → 46 |
| 240 km/h mit aktiver Rakete | [<img alt="japan boost base" width="240" src="world-v4/v41-base/japan-boost.jpg">](world-v4/v41-base/japan-boost.jpg) | [<img alt="japan boost final" width="240" src="world-v4/v41-final/japan-boost.jpg">](world-v4/v41-final/japan-boost.jpg) | 12 → 54 |
| Tunnel | [<img alt="japan tunnel base" width="240" src="world-v4/v41-base/japan-tunnel.jpg">](world-v4/v41-base/japan-tunnel.jpg) | [<img alt="japan tunnel final" width="240" src="world-v4/v41-final/japan-tunnel.jpg">](world-v4/v41-final/japan-tunnel.jpg) | 0 → 36 |

### Grafikprofile im Hochformat

Jeweils links Niedrig und rechts Hoch. Beide Profile behalten die nasse Fahrbahn. Außerhalb des Tunnels sind 205 bzw. 530 Regenelemente aktiv. Die Zusatzaufnahmen liefen separat von den Zeitvergleichen. Einzelwerte stehen in den JSON-Dateien für [Japan niedrig](world-v4/v41-low/japan.json), [Japan hoch](world-v4/v41-high/japan.json), [Bahrain niedrig](world-v4/v41-low/bahrain.json) und [Bahrain hoch](world-v4/v41-high/bahrain.json).

| Japan, aktive Rakete | Bahrain, Dünen |
|---|---|
| <img src="world-v4/v41-low/japan-boost.jpg" width="145" alt="Niedrig"> <img src="world-v4/v41-high/japan-boost.jpg" width="145" alt="Hoch"> | <img src="world-v4/v41-low/bahrain-mobile.jpg" width="145" alt="Niedrig"> <img src="world-v4/v41-high/bahrain-mobile.jpg" width="145" alt="Hoch"> |

## Renderaufwand

Chromium mit SwiftShader auf einem Cloud-Rechner, Profil Mittel, DPR 1. Keine iPhone- oder Safari-Messung. Jede Zeile stellt V4 → V4.1 dar. Angegeben ist der Median von drei synchronisierten Einzelbildern inklusive WebGL-Readback und Browsersteuerung. Die beiden Messreihen auf Mittel liefen nacheinander ohne parallelen Testlauf. Die Last des Cloud-Rechners kann trotzdem schwanken. Diese Zahlen sind keine Vorhersage der Bildrate auf dem Smartphone. Die verlinkten JSON-Dateien enthalten je Ansicht auch Textur- und Meshzahlen, Partikel sowie Einzelzeiten für CPU und verstrichene Zeit.

| Strecke | Ansicht | Draw Calls | Dreiecke | ms | Rohdaten |
|---|---|---:|---:|---:|---|
| Bahrain | mobile | 74 → 74 | 35000 → 41016 | 663.5 → 601 | [V4](world-v4/v41-base/bahrain.json) · [V4.1](world-v4/v41-final/bahrain.json) |
| Bahrain | chase | 77 → 77 | 37671 → 44011 | 878.6 → 1027.6 | [V4](world-v4/v41-base/bahrain.json) · [V4.1](world-v4/v41-final/bahrain.json) |
| Bahrain | deposit | 90 → 90 | 41341 → 41525 | 855.1 → 905.9 | [V4](world-v4/v41-base/bahrain.json) · [V4.1](world-v4/v41-final/bahrain.json) |
| Kanada | mobile | 77 → 79 | 20698 → 30756 | 671.4 → 680.7 | [V4](world-v4/v41-base/canada.json) · [V4.1](world-v4/v41-final/canada.json) |
| Kanada | chase | 78 → 80 | 24969 → 32975 | 972.5 → 1076.5 | [V4](world-v4/v41-base/canada.json) · [V4.1](world-v4/v41-final/canada.json) |
| Korea | mobile | 140 → 141 | 53156 → 66098 | 713.7 → 754.7 | [V4](world-v4/v41-base/korea.json) · [V4.1](world-v4/v41-final/korea.json) |
| Korea | chase | 180 → 181 | 73318 → 89343 | 1359.2 → 1382.4 | [V4](world-v4/v41-base/korea.json) · [V4.1](world-v4/v41-final/korea.json) |
| Frankreich | mobile | 78 → 81 | 23260 → 25498 | 667.1 → 648.6 | [V4](world-v4/v41-base/france.json) · [V4.1](world-v4/v41-final/france.json) |
| Frankreich | chase | 154 → 157 | 68317 → 72743 | 1075.7 → 1122.2 | [V4](world-v4/v41-base/france.json) · [V4.1](world-v4/v41-final/france.json) |
| England | mobile | 78 → 80 | 21533 → 33375 | 704.8 → 687.2 | [V4](world-v4/v41-base/england.json) · [V4.1](world-v4/v41-final/england.json) |
| England | chase | 96 → 98 | 36903 → 49967 | 1182.3 → 1107.8 | [V4](world-v4/v41-base/england.json) · [V4.1](world-v4/v41-final/england.json) |
| Russland | mobile | 82 → 85 | 38318 → 37190 | 544.6 → 624.3 | [V4](world-v4/v41-base/russia.json) · [V4.1](world-v4/v41-final/russia.json) |
| Russland | chase | 80 → 83 | 45271 → 43103 | 1037 → 1263.3 | [V4](world-v4/v41-base/russia.json) · [V4.1](world-v4/v41-final/russia.json) |
| Italien | mobile | 70 → 72 | 13999 → 14795 | 597.1 → 614.5 | [V4](world-v4/v41-base/italy.json) · [V4.1](world-v4/v41-final/italy.json) |
| Italien | chase | 77 → 80 | 23569 → 25931 | 975.9 → 1040.9 | [V4](world-v4/v41-base/italy.json) · [V4.1](world-v4/v41-final/italy.json) |
| Japan | mobile | 72 → 73 | 21711 → 25111 | 532.8 → 595.5 | [V4](world-v4/v41-base/japan.json) · [V4.1](world-v4/v41-final/japan.json) |
| Japan | chase | 71 → 72 | 22280 → 25442 | 913.3 → 1239.4 | [V4](world-v4/v41-base/japan.json) · [V4.1](world-v4/v41-final/japan.json) |
| Japan | boost | 76 → 77 | 27409 → 30037 | 807.6 → 972 | [V4](world-v4/v41-base/japan.json) · [V4.1](world-v4/v41-final/japan.json) |
| Japan | tunnel | 148 → 150 | 59979 → 62119 | 809.3 → 991.3 | [V4](world-v4/v41-base/japan.json) · [V4.1](world-v4/v41-final/japan.json) |

In den acht Hochformat-Posen steigt die Zahl der Aufrufe um null bis drei. Die Zeit stieg vor allem in Russland (+14,6 %) und Japan (+11,8 %). In der Desktop-Verfolgeransicht lag Japan bei +35,7 %, mit Boost bei +20,4 %. Die kleinen Stichproben erlauben keine Aussage über dauerhaft erreichbare FPS. Gerade diese Szenen sollten auf echter mobiler Hardware nachgemessen werden.

### Prüfgrenzen

In der separaten Startprüfung mit 13 Fahrzeugen (Chromium, 640 × 360) zeichnete Russland zunächst 90.332 Dreiecke. Zwei ineinanderliegende Kegel ersetzen jetzt in der Ferne die sechs Teilformen pro verschneiter Tanne. Derselbe Start benötigte danach 88.292 Dreiecke bei 162 Zeichenaufrufen. Das Projektlimit liegt bei weniger als 90.000 Dreiecken und höchstens 190 Aufrufen in der geprüften Startansicht. Die Werte sind keine Obergrenze für beliebige Kamerawinkel und Hoch.

Die Szenen bleiben stilisiert. Der Nahbereich verwendet zusätzliche Geometrie, weiter entfernte Kronen und Dächer bleiben vereinfacht. Die Kontaktkarte nähert lokale Umgebungsverdeckung an und simuliert keinen vollständigen Lichttransport. Der Wettertest misst die Sprühinstanzen an fest gewählten Posen. Er ersetzt keine Langzeitmessung mit 13 dicht aufeinanderfolgenden Autos auf echter Hardware.

## Nachstellen

Jeweils den V4- und V4.1-Checkout unter dem URL-Präfix `/carpet-grand-prix/` lokal bereitstellen. Die Skripte von V4.1 gegen beide Server ausführen. Die Prüfposen simulieren Geschwindigkeiten im Renderer, einschließlich des aktiven Raketenstatus. Die Sandfahrt nutzt dagegen das echte Rennwochenende mit automatisierter Steuerung. Beobachter laufen ausschließlich in der Testseite.

```sh
node scripts/measure-worlds.js 8766 v41-base
node scripts/measure-worlds.js 8767 v41-final
node scripts/measure-worlds.js 8767 v41-low low japan,bahrain
node scripts/measure-worlds.js 8767 v41-high high japan,bahrain
node scripts/measure-sand.js 8767
npm test -- tests/unit/world-weather.test.js
```
