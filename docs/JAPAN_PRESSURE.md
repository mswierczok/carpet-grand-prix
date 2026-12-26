# Japan V3 und Expertenplan 4

## Japan

Die Linie aus V2 bleibt 4394,70 Streckeneinheiten lang. Die Reihenfolge
ist umgedreht. Vom neuen Start oben geht es nach links. Die beiden
Zeitkontrollen liegen bei 1554,35 und 2614,35. Die Startboxen, der letzte
sichere Rücksetzpunkt und die KI-Linien folgen der neuen Laufrichtung.
Die durchgehenden äußeren Begrenzungen von V2 passen geometrisch weiter.
Asphaltbreite und Auslaufzone ändern sich innerhalb dieser Begrenzungen.

| Abschnitt | Breite in Spieleinheiten |
|---|---:|
| Normal | 41,09 |
| Erste Engstelle | 36,29 |
| Tunnel | 34,69 |

Ohne separate Markierung wurde die mittlere rechte Kurvenfolge gewählt.
Ab ca. 2882 geht es 145 Einheiten bergab, auf 214 Einheiten unter dem Dach
durch den Bogen und über 145 Einheiten wieder hinauf. Der Höhenunterschied
beträgt 16 Einheiten (4,8 Modellmeter). Die Hangkomponente wirkt in
Fahrtrichtung auf das Ausrollen, auch rückwärts. Reifenhaftung, Motor und
Raketenregeln ändern sich dadurch nicht. Der türkise Abschnitt der
Streckenkarte zeigt den Tunnel, der Pfeil die Richtung.

![Einfahrt mobil](japan-v3/entry.webp)
![Kurve mobil](japan-v3/passage.webp)
![Innenansicht am Desktop](japan-v3/interior.webp)

Die Aufnahmen stammen aus Chromium mit WebGL. In beiden Browsergrößen
erreichten alle 13 Wagen nach einer gerenderten Runde das Ziel.
Die mobile Startansicht hatte 148 Draw Calls und 68 923 Dreiecke.
Das mobile Qualifying wurde zusätzlich im 2D-Fallback gefahren.
Eine Fahrt auf einem echten iPhone steht aus.

## Überholen und Balance

Der bisherige Rennplan startete den regulären Angriff erst bei weniger
als 42 Einheiten und verlangte beim Angriff aus einer versetzten Linie
einen deutlichen Geschwindigkeitsüberschuss. Die Rückkehr zur Ideallinie
konnte ein laufendes Duell zu früh beenden. Im neuen Plan prüft die KI
bis 58 Einheiten, hält ihren gewählten Weg bei seitlicher Überlappung
und kann beim Herausbeschleunigen auch über die freie Ideallinie angreifen.
Eine überlappende Nachbarspur bleibt geschützt. Die Hindernisvermeidung,
das Bremsen hinter einem blockierten Vordermann, die Kontaktdynamik und
die Sperre gegen mehrfaches Blocken bleiben aktiv.

Das gilt für neue Expertenwochenenden in Bahrain, Korea und Japan.
England nutzt dieselbe Qualifying-Linie wie bisher und eine mildere
Angriffsabstimmung (46 Einheiten). Kanada bleibt bei Plan 3.
Qualifying und Rennen nutzen in den drei Schwerpunktstrecken dieselben
Grundlinien. Bahrain lässt an den zwei stärksten Bremsstellen Platz zum
Beschleunigen und nutzt dazwischen mehr Fahrbahnbreite. Eine Ausweitung
auf 15 Einheiten verursachte im Einzeltest Offroad-Zeit und wurde verworfen.
Korea nutzt mehr Kurvenvorschau beim Einlenken und kürzere Wege am Scheitel.
Japan erhält für die Gegenrichtung eine eigene Brems- und Lenkplanung.

## Messung

Je zwei Seeds (42 und 4171), drei Runden, 120 Hz, Eingaben mit 30 Hz.
Der automatisierte Redwood-Pilot (S. Colbe) behält seinen bisherigen
Regler. Der Vergleich nutzt die festen Builds des Messwerkzeugs
(Run-Format 4, ohne Rakete), identisch pro Streckenpaar.
Die Fahrbefehle reagieren auf den Verkehr. Die Zeitwerte in Sekunden
sind Mittelwerte der besten KI-Qualifikation und der Siegerzeit aus
der echten Startaufstellung. England wird gesondert mit Redwood auf P1 geprüft.

| Strecke | Q vorher | Q neu | Rennen vorher | Rennen neu |
|---|---:|---:|---:|---:|
| Bahrain | 32,024 | 31,613 | 97,801 | 96,456 |
| Korea | 35,504 | 34,017 | 107,691 | 103,442 |
| Japan V3, alter gegen neuen Plan | 39,748 | 38,405 | 120,697 | 116,374 |
| England, Start von vorn | unverändert | unverändert | 82,711 | 82,712 |

Bei vorgegebenem Start von P1 fiel der Pilot in Bahrain von zweimal P6
im alten Plan auf P13 und P8 im neuen. Die Angriffsepisoden aller
KI-Wagen stiegen von 69 auf 74,5 je Rennen, die Verteidigungsepisoden
von 8,5 auf 11,5. Die Zahl neuer Kontaktphasen im Feld sank von 89 auf 83.
Mit Start nach dem Qualifying stieg sie in Bahrain von 48,5 auf 53,
in Korea von 28,5 auf 38. In England stieg sie beim P1-Test von 126 auf 151.
Kontaktphasen zählen auch erneute Berührungen desselben Paars.
In Korea kam der Testpilot von P1 in beiden neuen Rennen ohne Wand-
oder Offroad-Frames auf P13. Auch zuvor holte das Feld ihn dort ein.
Nicht jede Attacke endet mit einem Überholmanöver. Kontakte können
den Verlauf verändern. Der Pilot ist kein Ersatz für menschliche Runden.

Bahrain liegt 0,346 s unter der früher gemeldeten 31,959 s.
Der angestrebte Abstand von 0,7 bis 0,8 s ist damit noch nicht belegt.
Für die aktuellen Varianten in Korea und Japan fehlen vergleichbare
menschliche Runden für die Prüfung der 0,5 s. Das Spiel verwendet
keine Spielerzeit als Zielvorgabe. Für die nächste Abnahme bitte
Startplatz, Zeiten, Items und Position nach jeder Runde festhalten.

~~~sh
node scripts/measure-expert.js line3 bahrain,korea,japan 42,4171 grid,front
node scripts/measure-expert.js reverse japan 42,4171 grid
node scripts/measure-expert.js pressure bahrain,korea,japan 42,4171 grid,front
node scripts/measure-expert.js line3 england 42,4171 front
node scripts/measure-expert.js pressure england 42,4171 front
node scripts/report-pressure.js
~~~

## Versionen und Stellschrauben

- Neue Japan-Wochenenden speichern circuit 3. Alte Wochenenden und
  Archivdaten bleiben über ihre ursprüngliche Signatur unterscheidbar.
  Die POV-Angabe circuit 2 innerhalb des Modells wählt nur das identische
  V2-Grenzpolygon. Die Vorschau folgt der Wochenendversion.
- In src/racing/ai-difficulty.js steuern pressureLines, look, pathBias,
  sweep und brakeDistance den Fahrweg. pullOut, closingScale, holdScale,
  sideHold, defenseRoom und defenseHold steuern Duelle. Die neue
  Kennung linePlan 4 trennt Caches und Checkpoints von alten Rennen.
  Für weitere Änderungen neue Planversion vergeben.
- In scripts/pacific-circuits.js steuern center, half, ramp, depth und
  throats die Japan-Variante. Eine neue Variante separat versionieren und
  mit node scripts/build-france-v2.js exportieren.
