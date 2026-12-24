# Historische menschliche Referenz und Redwood-Kontextvergleich

Dieser Bericht dokumentiert die frühere Acht-Runden-Version. Für die heutige Kampagne gilt [Experten-KI V2](EXPERT_RACECRAFT_V2.md).

Stand: 29. November 2026. Ausgangscommit: gemergter PR #59,
`57844a7881e55d9dd04cf7c96b0786f48e1a5005`.

## Verbindliche Referenz

| Eigenschaft | Spielerangabe |
| --- | --- |
| Strecke | Bahrain |
| Team / angezeigter Fahrer | Redwood GP / S. Colbe (t13 / d012) |
| Modus | Rennen fahren, freies Rennen |
| Qualifying | **31,903 s** |
| Acht-Runden-Rennen | **4:16,261 min = 256,261 s** |
| Bewertung | Nach Einschätzung des Spielers jeweils nahezu perfekt |
| Ursprung | Ausdrücklich bestätigt: neu gestartetes Wochenende nach dem Update |

Diese Werte ersetzen 32,635 s / 260,773 s als aktuelle menschliche
Kalibrierungsreferenz. Die Einschätzung ist keine vermessene physikalische
Obergrenze. Alte Berichte und Rohdaten bleiben historische Belege;
ihre hypothetischen Platzierungen sind keine aktuellen Abnahmeziele mehr.
Maschinenlesbar: [bahrain-reference.json](human-reference/bahrain-reference.json).

Die Gegnerzeiten und Platzierungen der zugehörigen freien Rennen sind
**keine Schwierigkeitsevidenz für die Kampagne**. Das Werkzeug liest keine
Screenshot-Ergebnisse ein. Schwierigkeit, Hilfe-/Windschatten-Einstellung und
Eingabeverlauf der menschlichen Fahrt sind nicht geliefert und werden nicht
erfunden. Die Bestätigung eines neuen Wochenendes ordnet das Fahrzeug anhand
des aktuellen Einstiegspfads V2/historical zu; ein exportierter Checkpoint
liegt nicht vor.

## Getrennte Kontexte und faire Vergleiche

`arcade-main.js` startet freie neue Wochenenden über `RaceWeekend` mit
`VehiclePerformance.current.historical`. Redwood verwendet historisch Stärke
**72**. `CampaignWeekend`, auch über `RunWeekend`, fordert dagegen
`current.campaign` an: Das unveränderte Overlay liefert Stärke **64**.
Vesperas umgekehrtes Overlay bleibt erhalten. Stammdaten werden nicht geändert.

Freie Rennen haben kein gespeichertes `driving`-Profil. Dort ist S. Colbe eine
stabile Präsentationsidentität aus `RacePresentation`, kein angewendetes
KI-Fahrerprofil. Neue Kampagnenwochenenden nutzen dagegen gespeicherte
V5-Identitäten. Beide Systeme verändern keine menschlichen Fahrbefehle.

Der Vergleich trennt deshalb Fahrzeugleistung und Fahrerentscheidungen:
Ein identischer technischer Expert-Regler fährt beide Profile ohne
Fahrerattribute. Eine zweite Versuchsreihe verwendet in beiden Kontexten
das gleiche Colbe-V5-Profil mit drei gleichen Seeds. Dieses kontrollierte
Experiment stellt das freie Spiel nicht auf Kampagnen-KI um.

## Tatsächliche Vergleichsmessungen

<!-- BEGIN MEASUREMENTS -->
### Physikalische V2-Profile

| Messwert | Freies Rennen / historisch | Kampagne |
| --- | ---: | ---: |
| Basisstärke | 72,000 | 64,000 |
| Motorbeschleunigung (WU/s²) | 51,674 | 50,985 |
| Technisches Geschwindigkeitslimit (km/h) | 115,695 | 114,951 |
| Bremsparameter (WU/s²) | 140,064 | 139,055 |
| Lenkreaktion | 3,864 | 3,836 |
| Kurvengrip (WU/s²) | 202,723 | 200,970 |
| 0–80 km/h (s) | 1,567 | 1,592 |
| 0–100 km/h (s) | 2,033 | 2,067 |
| Bremsweg ab etwa 100 km/h (m) | 8,586 | 8,658 |
| Zweite technische Solorunde (s) | 32,667 | 32,826 |

Beide: Power, Entwicklungspotenzial 93, zusätzlicher Aero-Grip 0. Eine Welteinheit (WU) entspricht 0,3 m. Das Entwicklungspotenzial ist kein Leistungsbonus. Der Prüfstand beschleunigt normal; bei der Bremsprüfung ist die Anfangsgeschwindigkeit der erste echte 120-Hz-Schritt über 100 km/h. Die geringfügig verschiedenen exakten Werte stehen in den Rohdaten.

### Identische Testfahrer

| Regler / Seed | Q historisch / Kampagne | Q-Differenz | 8 Runden historisch / Kampagne | Renndifferenz | Erste Q-Zielpassage historisch / Kampagne |
| --- | ---: | ---: | ---: | ---: | ---: |
| Technisch / ohne Zufall | 32,629 / 32,849 s | +0,220 s | 262,651 / 264,262 s | +1,611 s | 115,695 / 114,951 km/h |
| Colbe V5 / 4171 | 32,617 / 32,893 s | +0,276 s | 262,628 / 264,259 s | +1,630 s | 115,695 / 114,951 km/h |
| Colbe V5 / 9011 | 32,460 / 32,666 s | +0,205 s | 262,821 / 264,381 s | +1,560 s | 115,695 / 114,951 km/h |
| Colbe V5 / 24017 | 32,534 / 32,682 s | +0,149 s | 262,555 / 264,085 s | +1,530 s | 115,695 / 114,951 km/h |

Beide Q-Anfahrten beginnen bei s = −220 aus dem Stand, beide isolierten Rennstarts bei s = −22 aus dem Stand. Q umfasst genau eine gültige schnelle Runde; die Rennzeit umfasst Anfahren ab Grün und acht vollständige Runden. Der Countdown zählt nicht. Zielpassagen werden lesend im echten 120-Hz-Timing beobachtet. Kein Verkehr, Windschatten oder Aufholhilfe. Die übrigen isolierten Teilnehmer liefern keine Kalibrierungsplatzierungen.

Mittlere Colbe-Kontextdifferenz über drei Seeds: **+0,210 s Q**, **+1,573 s Rennen**. Dies sind KI-Kontextdifferenzen, keine nachgespielten menschlichen Fahrten und keine universellen Umrechnungsfaktoren.

### Aktuelle Kampagnen-Baseline, separat gemessen

Vier vollständige native Wochenenden mit Kampagnen-V2, KI-V5 und Colbe als KI-gefahrener Spielerreferenz. Experte ist eine feste Testeinstellung, keine Behauptung über die menschliche Fahrt. Die zwölf Gegner verwenden ihre tatsächlichen Kampagnenfahrer. Keine Screenshot-Ergebnisse werden eingelesen.

| Seed / Hilfe | KI-Q schnellste / Median / langsamste | KI-Rennen schnellste / Median / langsamste | P1–P5 / P1–P13 | Überholen / nach Halbzeit | Kontakte | Allein ab Runde 4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4171 / aus | 32,172 / 32,481 / 32,760 s | 258,505 / 268,926 / 274,806 s | 8,290 / 16,301 s | 16 / 3 | 106 | 33,810 % |
| 4171 / an | 32,172 / 32,481 / 32,760 s | 258,505 / 268,046 / 275,127 s | 7,850 / 16,622 s | 13 / 2 | 137 | 31,875 % |
| 9011 / aus | 32,175 / 32,470 / 32,759 s | 258,421 / 268,355 / 274,920 s | 7,251 / 16,498 s | 14 / 0 | 102 | 37,041 % |
| 9011 / an | 32,175 / 32,470 / 32,759 s | 258,421 / 268,477 / 275,454 s | 7,306 / 17,032 s | 14 / 4 | 106 | 44,737 % |

Zeittabellen: zwölf Gegner; Feldabstände: alle 13 Fahrzeuge. Überholungen, Kontakte und Nähe verwenden unverändert das PR-59-Messverfahren. Angriffs-/Verteidigungsabsichten werden zusätzlich gespeichert, aber nicht als erfolgreiche Manöver ausgegeben. Die Baseline ersetzt keinen menschlichen Kampagnentest.

<!-- END MEASUREMENTS -->

## Interpretation für das weitere Balancing

Die neuen Ziele für unverändertes Kampagnen-Redwood sind:

- Nahezu perfekte Fahrt: ungefähr P5–P8.
- Gute Fahrt mit kleinen Fehlern: ungefähr P8–P10.
- Mehrere größere Fehler: hohes Ausscheidungsrisiko.

Dies sind Designziele, keine Regeln zur Ergebniszuweisung. Die bestehenden
Run-Grenzen P10/P8/P5/P1 bleiben unverändert. Dieses Messpaket führt keine
KI-, Physik-, Positions-, Zeit-, Motor- oder Aufholänderungen ein. Die
Referenzdatei dient ausschließlich der Entwicklungsdiagnose; kein Spielmodul
lädt sie.

Die kontrollierten Läufe quantifizieren den kleinen technischen Nachteil des
Kampagnenfahrzeugs. Sie ergeben **keine exakte menschliche Kampagnenzeit**:
Lenk-/Gas-/Bremsverlauf und Reaktionen auf das schwächere Fahrzeug fehlen.
Verkehr, Startplatz, Windschatten und Rennen verändern den Zusammenhang
zusätzlich. Weder 72/64 noch achtmal eine einzelne Q-Differenz sind eine
belastbare Umrechnung der menschlichen Rennzeit. Es wird keine angeblich
gemessene Kampagnen-Bestzeit oder Referenzplatzierung ausgegeben.

Die separat gespeicherte Kampagnen-Baseline zeigt die aktuelle V5-Leistung
und Felddichte. Die Ziele P5–P8/P8–P10 sind hiermit **noch nicht als erreicht
nachgewiesen**. Ein unmittelbarer menschlicher Vergleich mit Stärke 64 oder
ein aufgezeichneter Eingabeverlauf wäre die belastbarste weitere Kalibrierung.
Weitere technische KI-Verbesserungen müssen aus echten Manövern entstehen
und gleichzeitig Nähe, späte Angriffe, Verteidigung, Gegenangriffe und Kontakte
prüfen. Rangkorrekturen sind ausgeschlossen. Die offenen Renn-/Offroad-Befunde
aus PR #59 bleiben offen.

## Reproduktion und Grenzen

```sh
node scripts/measure-redwood-contexts.js --controller=technical --output=/tmp/cgp-human-technical.json
node scripts/measure-redwood-contexts.js --controller=colbe-v5 --output=/tmp/cgp-human-colbe.json
node scripts/measure-racing-balance.js --tracks=bahrain --driver=d012 --seeds=4171,9011 --conditions=natural,campaign --driving-version=5 --source-commit=57844a7881e55d9dd04cf7c96b0786f48e1a5005 --output=/tmp/cgp-human-campaign-field.json
node scripts/build-human-reference-report.js
```

Alle Laufzeitquellen werden gegen den unveränderten Ausgangscommit geprüft.
Die isolierten Vergleichsdaten speichern Hashes sämtlicher aktiver JavaScript-
Quelldateien. Wiederaufnahme mit `--resume` prüft Quellen, Modelle und Datensätze.
Kein Messlauf schreibt Browser-Spielstände. Bei anderer Ausgabe lassen sich
die Eingangspfade des Reportgenerators über `--technical`, `--colbe`, `--field`
angeben. Solange die Laufzeit unverändert bleibt, können die Messungen auch
nach späteren reinen Dokumentationscommits reproduziert werden.

Verlustfreie native Rohdaten:
[technischer Vergleich](human-reference/technical.json.gz),
[Colbe / drei Seeds](human-reference/colbe.json.gz),
[vier Kampagnenwochenenden](human-reference/campaign-field.json.gz),
[Zusammenfassung](human-reference/summary.json).

Automatisierte Verträge prüfen die Millisekundenreferenz, beide Einstiegspfade,
unveränderte Laufzeitdateien, vollständige Runden und die Trennung von Messwerten,
menschlichen Angaben und Designzielen. Browserprüfungen kontrollieren die
tatsächlichen Startpfade auf Desktop und Chromium-Mobilformat.
Kein echter iPhone-/Safari-Test wird behauptet.

Ausgeführt: vier Unit-/Datenintegritätstests erfolgreich sowie zwei echte
Browser-Kontextprüfungen (Desktop und mobiles Chromium) erfolgreich. Letztere
starten in beiden Modi das Qualifying über den tatsächlichen Bildschirmbutton
und prüfen die physikalischen Profile erneut. Sie ersetzen keine menschlichen
Kampagnenfahrten. Die vollständigen Q-/Acht-Runden-Läufe sind native Simulationen;
die Browserprüfung fährt keine vollständigen zusätzlichen Rennen.
