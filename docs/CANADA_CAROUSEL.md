# Kanada – Karussell und Wasserfall

[Vorher](world-v4/river-after/canada-overview.jpg) · [Neue Übersicht](world-v4/maple/canada-overview.jpg)

Die Runde verläuft vom Start nach rechts. Die ersten 622 Stützpunkte bis hinter die Furt und die letzten 223 Punkte einschließlich der Holzbrücke bleiben identisch. Dazwischen verlängern sieben kubische Kurven die Runde von 3.269,52 auf 3.407,88 Streckeneinheiten. Neue Wochenenden verwenden Kanada V2. Bereits gespeicherte Wochenenden ohne diese Streckenversion behalten ihren Verlauf.

## Auf der Strecke

![Betonplatten aus der Verfolgerkamera](world-v4/maple/canada-chase.jpg)

* Nach der Furt führt die Gerade in eine überhöhte Linkskurve. Die Querneigung steigt zwischen Station 1.837 und 1.942 sanft auf 17° und fällt zwischen 2.120 und 2.233 wieder ab. Innen liegen helle Betonplatten mit radialen Fugen, außen bleibt ein Asphaltstreifen. Die gesamte Fahrbahn ist geneigt. Höhe und Neigung der Wagen folgen ihrer jeweiligen Linie. Der zusätzliche Querhalt beim Einlenken nach innen gilt für Spieler und KI.
* [Gegenschwung](world-v4/maple/canada-swoop.jpg) und [Bogen vor der Brücke](world-v4/maple/canada-bend.jpg) ersetzen den geraderen Rückweg. Die [Holzbrücke](world-v4/maple/canada-bridge.jpg) bleibt bei x 222,50 und z 404,73. Nur ihre Distanz vom Start steigt von 2.700 auf 2.838,36.
* Der Fluss fällt im Nordosten über gestufte Felsen, zieht zwischen Karussell und erster Kurvenfolge durch das Infield und quert die parallele Straße an der bisherigen Furt bei Station 1.632. Er fließt anschließend unter der Holzbrücke hindurch. Die Wasserbremsung bleibt auf die Furt begrenzt.

![Wasserfall](world-v4/maple/canada-falls.jpg)

## Prüfung

`node scripts/measure-canada.js --carousel` vergleicht beide Varianten mit 13 Autos über drei Runden auf Expert. Ein Fahrskript steuert den Spielerwagen. Bei 120 Hz Simulation und 30 Hz Abtastung lag die Laufzeit bis zum letzten Zieleinlauf bei 98,96 bzw. 101,10 Sekunden. In allen 39 Durchfahrten erreichte die gemessene absolute Fahrzeugneigung rund 17°. Keine Stichprobe zeigte einen Wandkontakt oder Randfahrt im stark geneigten Bereich (Steigung über 0,29). Dies ist kein menschlicher Fahrtest. [Messwerte](world-v4/canada-carousel.json)

`tests/unit/canada-ford.test.js` prüft die Anschlüsse, die Brückenposition, drei Linien mit Fahrzeugumriss, die Überhöhung und das Laden beider Streckenversionen.

[Mobile Ansicht](world-v4/maple/canada-mobile.jpg) · [Renderdaten](world-v4/maple/canada.json)

Die Aufnahmen stammen aus Chromium mit mittlerer Grafikqualität und fest gesetzten Kamerastationen. Die mobile Ansicht ist ein emuliertes Hochformat. Software-Rendering erlaubt hier keine Aussage über die Bildrate auf einem echten Smartphone.
