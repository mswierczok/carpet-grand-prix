# Japan und Korea V2 · Expertenrennen zum Kampagnenstart

![Links ursprüngliche Geometrie, rechts neue Strecken. Rot markiert Start und Ziel, Türkis die beiden Sektorgrenzen.](pacific.svg)

Die Grafik zeigt die tatsächlich abgetastete Mittellinie in Spieleinheiten.
Japan führt nach rechts über die lange obere Passage, durch den östlichen
Wendebogen und eine direkte Innenverbindung zur unteren Rückführung. Im
Westen bleibt nur ein enger Einstieg in die Startgerade. Der Zukunftstunnel
bleibt Teil der Spielmatte. Korea beginnt rechts, führt unten unter der
Brücke hindurch und nach der Schleife in 24 Einheiten Höhe darüber.
Es folgen die lange Diagonale, der kompakte Innenteil und das abgerundete
Rechteck. Die Zeitlinie liegt außerhalb der Brückenrampen. Drei Runden bleiben
auf beiden Strecken Pflicht.

## Versionen und Feinabstimmung

- `scripts/pacific-circuits.js` enthält die kubischen Kurven. Die benannten
  Endpunkte first und second setzen die Sektorlinien. under und over bestimmen
  die Kreuzung nach gemessener Bogenlänge. `scale` skaliert das Layout,
  `roadScale` die Fahrbahnbreite. Nach Änderungen
  `npm run build:arcade-data` und `npm run check:arcade-data` ausführen.
  Der bisherige Zusatzexport für Frankreich enthält auch diese beiden Modelle.
  Die historischen Daten und Frankreichs Signatur bleiben erhalten.
- Neue Wochenenden starten mit `circuit:2`. Ohne Versionsfeld werden
  gespeicherte Wochenenden auf dem alten Kurs fortgesetzt. Die Streckenkarte
  liest das aktuelle Wochenende oder Ergebnis. Die Zeitnahme, Minimap,
  Berechnung der KI-Linien und das Zurücksetzen über den letzten sicheren
  Streckenmeter verwenden dieselbe Oberfläche. Es gibt keine separate
  Liste fester Respawnpunkte.
- Nur neue Expertenwochenenden in Bahrain, Kanada und Korea verwenden
  `linePlan:3`. Im Qualifying wird weiter mit Plan 2 gefahren. Für die
  Rennplanung bleiben Racecraft 3, Fahrermodell 5 und RunProgression 1 aktiv.
  Frühere Pläne bleiben separat abrufbar. Nach Veröffentlichung neue
  Parameterstände immer mit eigener Planversion und eigenem Cache-Schlüssel
  einführen.
- In `src/racing/ai-difficulty.js` bestimmt `openingRace` die Startphase.
  `mergeSpeed` steuert den Übergang von der aktuellen Spur zur Ideallinie im
  Pulk. `launchDistance` begrenzt diese Phase. `launchGap` und `followingGap`
  sind die geschwindigkeitsabhängigen Teile des Abstands. Der Bremsweg bei
  Geschwindigkeitsüberschuss bleibt erhalten. `brakeDistance` und
  `brakeConfidence` steuern die Bremsplanung je Strecke.
- `defenseLook`, `defenseRoom` und `defenseHold` steuern Kurvenvorschau,
  fahrerabhängige Reichweite und Haltedauer der Innenlinie. Die Sperrzeit
  und Freiraumprüfung bleiben aktiv. `errorRate` reduziert die Fehlerchance
  zusätzlich abhängig von der Rennstärke des Fahrers. `brakeVariation` und
  `cornerVariation` dämpfen Schwankungen. Keine Änderung der Motorleistung,
  der Spielersteuerung, der Items oder der Positionswertung.

## Messungen

Ausgangsstand 6a89449. Zwei Seeds, 13 Fahrzeuge, 120 Hz, Eingaben mit 30 Hz.
Der reproduzierbare Vergleich nutzt dieselbe Redwood/S.-Colbe-Teststrategie
mit dem ersten Startangebot, ab Stufe 2 dem ersten Ereignisangebot im
Format-4-Vergleichsbuild und den Werkstattverbesserungen für Beschleunigung.
Zusätzlich läuft die Variante rocket im aktuellen Format 6.
Die alten Strecken lassen sich explizit mit Plan 2 nachfahren.

```sh
node scripts/measure-expert.js line2 bahrain,canada,korea,japan 42,4171 grid
node scripts/measure-expert.js layout2 korea 42,4171 grid
node scripts/measure-expert.js line3 bahrain,canada,korea,japan 42,4171 grid
node scripts/measure-expert.js line3 canada,korea,japan 42 rocket
node scripts/report-pacific.js
```

line2 bezeichnet den Ausgangsstand. layout2 nutzt Korea V2 mit alter KI,
line3 den neuen Stand, in Japan ausschließlich das neue Layout. Mittelwerte
in Sekunden. Ziel entspricht P10, P8 bzw. P1. R1 vorn ist die erste Rundenzeit
des Führenden am Rundenende. R1/R2 sind KI-Mittel. Kontakte zählen neu
berührende Paare im gesamten Feld, Defensive die Episoden je KI-Fahrzeug.
Abstand misst P1 bis P13.

|Variante|Q|P1|Ziel|R1 vorn|R1|R2|Kontakte|Defensive|Abstand|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| bahrain line2 | 32.024 | 97.818 | 104.404 | 32.766 | 34.264 | 33.118 | 44.500 | 0.667 | 7.917 |
| bahrain line3 | 32.024 | 97.801 | 103.747 | 32.698 | 34.315 | 32.759 | 48.500 | 0.875 | 7.836 |
| canada line2 | 29.850 | 91.100 | 94.445 | 30.260 | 31.029 | 30.734 | 70.500 | 0.917 | 5.681 |
| canada line3 | 29.850 | 90.910 | 94.133 | 30.118 | 31.141 | 30.485 | 50.000 | 1.250 | 6.410 |
| korea line2 | 34.050 | 105.380 | 111.567 | 35.409 | 37.194 | 35.535 | 109.000 | 1.167 | 9.365 |
| korea layout2 | 35.504 | 107.817 | 110.254 | 35.813 | 36.540 | 35.779 | 41.000 | 1.375 | 4.847 |
| korea line3 | 35.504 | 107.691 | 110.142 | 35.522 | 36.394 | 35.885 | 28.500 | 1.625 | 5.278 |
| japan line2 | 38.723 | 119.435 | 119.435 | 39.762 | 41.483 | 40.050 | 86.500 | 1.208 | 8.288 |
| japan line3 | 39.767 | 120.879 | 120.879 | 40.224 | 40.447 | 39.949 | 68.500 | 1.167 | 5.479 |

Die Zeitgrenze sank in Bahrain um 0,657 s, in Kanada um 0,312 s und auf
demselben neuen Korea-Kurs um 0,112 s. Die Führung fuhr in allen drei
Vergleichen die erste Runde schneller. Das gesamte KI-Feld war in Bahrain
und Kanada in Runde eins etwas langsamer. In Bahrain stiegen die
Kontaktphasen um vier pro Rennen. Eine engere Startabstimmung mit 77
Kontaktphasen im Mittel wurde verworfen. In Kanada und Korea gab es weniger
Kontakte. In den acht neuen Vergleichsrennen wurden keine Wandkontaktframes
gemessen. Der Testpilot erreichte P12 oder P13. Damit lässt sich das
gewünschte menschliche P5–P10-Fenster nicht bestätigen. Für die nächste
menschliche Abnahme bitte Startplatz, Position nach der ersten Runde,
Endplatz und eingesetzte Items festhalten.

Die lokalen mobilen Chromium-Läufe prüfen beide Qualifyings, die
Startaufstellung und jeweils eine echte gerenderte Rennrunde mit 13
Zieleinläufen. Die Dreirundenmessungen verwenden die native Simulation.
Eine Fahrt auf physischer iPhone-Hardware steht aus.
