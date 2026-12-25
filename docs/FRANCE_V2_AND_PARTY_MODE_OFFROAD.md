# Frankreich V2, frühe Expertenrennen und Offroad-Schub

## Zwei getrennte Strecken

![Fahrbahn und Zeitlinie aus den tatsächlichen Oberflächen](studio/france.svg)

Die Beschreibung war die Vorlage, eine separate Streckenskizze lag nicht vor.
Die neue POV-Variante verwendet kubische Bögen mit gemeinsamen Tangenten und
eine horizontale Gerade von (408,690) bis (768,690). Der obere rechte Zickzack
entfällt. Eine erste Fassung hatte links oben nur 31,31 Einheiten Abstand
zwischen nicht benachbarten Stützpunkten. Die verbreiterte Schleife bringt
diesen Prüfwert auf 54,07 (mindestens 26 Indizes Abstand). Die Mittellinie
misst 3322,20 statt 3824,33 Spieleinheiten. Die Zeitlinie beginnt am selben
Punkt, die Sektoranteile bleiben bei 38,26 und 64,51 Prozent. Die alte Boxenspur,
die Bettdeckenwelt und die 13 Startplätze bleiben erhalten.

Die beiden Originalexporte und historischen Zeichnungen bleiben bytegleich.
`npm run build:arcade-data` erzeugt zusätzlich `src/data/france-v2.js` über
`scripts/build-france-v2.js` und die reguläre Polygonvereinigung. `check:arcade-data`
prüft beide Ebenen. Neue Wochenenden setzen in Frankreich `circuit:2`.
Ohne Kennung bleiben Wiederaufnahme, Zurücksetzen und Qualifying-Wechsel bei V1.
Innen- und Außenkonfiguration müssen übereinstimmen. Die Signatur wird für das
konkrete Modell berechnet. Ergebnisse führen dieselbe optionale Kennung,
Archiv und Ergebnisdialog unterscheiden V1/V2. Die Stationsvorschau folgt
dem gespeicherten Wochenende bzw. Ergebnis, die Minimap der laufenden Oberfläche.

### Breitenversuch

`node scripts/measure-france-width.js`, Seed 42, Experte, Qualifying und drei
Runden, 13 Fahrzeuge. Offroad zählt Fahrzeug-Samples mit 30 Hz, Wand neue
Kontaktphasen, Kontakte die des Testpiloten im Rennen.

|Breite ab 29,79|Offroad|Wand|Kontakte|Siegerzeit s|
|---|---:|---:|---:|---:|
|34,26 (+15 %)|59|0|3|92,494|
|35,75 (+20 %)|46|0|0|92,560|
|37,24 (+25 %)|22|0|0|92,561|

Gewählt wurde +20 %, die schmalste getestete Variante ohne Spielerkontakt
in diesem Versuch. +25 % ließ mehr Fehler zu, rückte aber die Seilränder der
engen Rückführung näher zusammen. Ein einzelner Seed belegt kein Optimum.
[Touch-Ansichten](studio/mobile.webp) zeigen die Fahrhilfe und Bedienelemente.
Eine manuelle Abnahme der Lenkwechsel auf einem echten iPhone steht aus.

## Expertenplanung

Vergleich ab cef42b8. Die gemeldeten 31,959 s und 29,776 s unterbieten die alten
KI-Poles. Auch nach der Änderung bleiben diese Zeiten polefähig. Die alte
Bahrain-Referenz von 31,903 s wurde nicht als Zielzeit verwendet.
`scripts/line-trials.js` variiert Bremsreserve, Bremsausnutzung, Lenkvorhalt,
Kurvenziel und Linienbreite ohne Änderungen am Fahrzeug. In Kanada ergab eine
Breite von 12 bei unverändertem Basis-Bremsprofil 30,208 s. Ein zu hoher
Kurvenansatz (1,5, Vorhalt 2,2) kostete in Kanada Zeit und führte in Korea
im ersten Versuch zu 274 Kontaktphasen. Diese Variante wurde verworfen.

Nur neue Experten-Kampagnenwochenenden auf den drei frühen Strecken erhalten
`linePlan:2`, einschließlich Qualifying. Bahrain nutzt 5 Einheiten Bremsreserve,
0,90 Bremsausnutzung und 3,5 Vorhalt. In Kanada und Korea gelten 6, 0,85 und
1,2 mit etwas niedrigerem Kurvenziel 1,25. Die KI kann damit später verzögern,
ohne den Scheitelpunkt so häufig zu überfahren. Eigener Cache-Schlüssel, gleiche
Fahrerattribute, Racecraft 3 und RunProgression 1. Keine KI-Items. Frankreich
erhält ausschließlich die neue Fahrbahn.

### Reproduktion

```sh
node scripts/measure-expert.js 3 bahrain,canada,korea,france 42,4171 grid,solo
node scripts/measure-expert.js line2 bahrain,canada,korea,france 42,4171 grid,solo
node scripts/measure-expert.js line2 canada,korea,france 42,4171 rocket
node scripts/report-france.js
```

120 Hz, Eingaben 30 Hz, Mittel über beide Seeds. Alt und neu nutzen denselben
V4-Vergleichsbuild mit erstem Startangebot, ersten Eventangeboten und Redwood-
Beschleunigung pro Stufe. Schub ersetzt die Eventbelohnungen durch echte V2-
Raketen und zündet bei hohem Gas und kleinem Lenkwinkel. Das isoliert keine
einzelne Aktion. Der automatisierte Pilot ist in den Versuchen deutlich
schwächer als die berichtete menschliche Fahrt. Keine Hochrechnung auf Siegchancen.

Q = beste KI-Runde im Qualifying. Ziel = Zeit für P10/P8/P5. Feld und frei =
zweite KI-Runde im Verkehr bzw. isoliert. Zeiten in Sekunden. K = neu
registrierte Kontaktpaare, Ü = Positionswechsel gemäß Renndiagnose, D =
verschiedene Verteidiger innerhalb 60 Einheiten vor Redwood. Ausgang =
Geschwindigkeit in Spieleinheiten/s, Bremse = mittlerer Bremsbefehl am Eingang.
Positionen pro Seed bei Start, 5 s, Führungsrunde 1, 2 und Ziel.

|Test|Q|P1|Ziel|Δ13|Feld|K|Ü|D|Ausgang|Bremse|Frei|Positionen|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| bahrain alt | 32.172 | 97.859 | 104.815 | 8.021 | 33.181 | 85.000 | 8.500 | 1.000 | 97.624 | 0.093 | 32.369 | 8/9/11/11/11 · 10/11/11/12/13 |
| bahrain neu | 32.024 | 97.818 | 104.404 | 7.917 | 33.118 | 44.500 | 17.000 | 0.500 | 98.353 | 0.087 | 32.294 | 10/11/13/13/13 · 13/13/12/13/13 |
| canada alt | 29.897 | 91.142 | 94.649 | 6.342 | 30.514 | 84.500 | 26.500 | 1.000 | 103.308 | 0.070 | 30.140 | 13/13/13/13/13 · 13/13/11/13/13 |
| canada neu | 29.850 | 91.100 | 94.445 | 5.681 | 30.734 | 70.500 | 31.500 | 0.000 | 103.272 | 0.055 | 30.146 | 13/13/13/13/13 · 13/13/13/13/13 |
| canada Schub | 29.850 | 91.100 | 94.696 | 5.592 | 30.574 | 88.500 | 29.500 | 0.500 | 102.673 | 0.062 | – | 13/13/13/13/13 · 13/13/13/13/13 |
| korea alt | 34.222 | 106.194 | 112.020 | 8.850 | 36.200 | 100.500 | 23.500 | 1.000 | 92.763 | 0.093 | 34.926 | 11/9/13/13/13 · 11/9/10/13/13 |
| korea neu | 34.050 | 105.380 | 111.567 | 9.365 | 35.535 | 109.000 | 28.000 | 1.500 | 93.339 | 0.076 | 34.597 | 13/12/13/13/13 · 13/12/12/13/13 |
| korea Schub | 34.050 | 105.380 | 110.596 | 8.215 | 35.544 | 87.000 | 23.500 | 0.000 | 94.275 | 0.082 | – | 13/12/13/13/13 · 13/12/13/13/13 |
| france alt | 35.121 | 106.868 | 110.458 | 9.900 | 36.205 | 67.000 | 10.000 | 0.500 | 103.143 | 0.033 | 35.440 | 13/12/13/13/13 · 13/13/13/13/13 |
| france neu | 30.376 | 92.588 | 94.068 | 5.537 | 30.868 | 68.000 | 39.000 | 0.000 | 102.036 | 0.047 | 30.731 | 13/13/13/13/13 · 13/13/13/13/13 |
| france Schub | 30.376 | 92.588 | 93.999 | 5.682 | 30.884 | 73.000 | 45.500 | 0.500 | 101.800 | 0.049 | – | 13/13/13/13/13 · 13/13/13/13/13 |

Die Schwellen wurden in Bahrain um 0,411 s und Kanada um 0,204 s schneller.
Kanadas freie Runde blieb praktisch gleich, die Feldrunde wurde sogar langsamer.
Der Vorteil im Rennen fällt also kleiner und uneinheitlicher aus als der
Qualifying-Effekt. In Korea stieg die Kontaktzahl leicht. Diese drei Punkte
sind bei weiteren menschlichen Testfahrten besonders zu beobachten.

## Längswiderstand

Nur für Ausrüstung V2, Spieler vor Ziel und aktive Schubticks setzt
`SpecialRacing.drive` in einer lokalen Parameterkopie `offroadDrag` auf null.
Die Physik rechnet weiter mit 1,5 + 0,0015 × v² im Testprofil, daneben offroad
normalerweise 1,7 × |v|. Grip, Steuerung, Kollision, Bremsvorrang und Nachlauf
sind unverändert. V1 behält den alten Widerstand. Der 120-Hz-Geradentest in
`tests/unit/france-items-v2.test.js` verwendet dieselben Vollgasbefehle.

|Fahrt|0 s|0,5 s|1 s = Schubende|1,5 s|
|---|---:|---:|---:|---:|
|Asphalt ohne|80|100,600|110|110|
|Offroad ohne|80|50,168|38,482|33,808|
|Schub Asphalt oder Rückkehr nach 0,5 s|80|113,399|127,6|116,6|
|Schub offroad oder Verlassen nach 0,5 s|80|113,399|127,6|67,319|

Aktiv 120/60/0/0 Ticks, Cooldown 0/0/3000/2940. Der Nachlauf greift erst
nach dem Schub oberhalb 113,3, auf Asphalt auch nach 1,5 s, offroad dann
bereits nicht mehr. Die Asphaltspur ist im direkten V1/V2-Vergleich identisch.
