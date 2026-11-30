# Roguelite Difficulty Progression – Gegnerentwicklung Modell 1

Ausgangsstand: main nach PR #63, `b0af64af08ffcd48821b8c13b32cca0693584610`.
Der bisherige Stand bleibt als unveränderte Messquelle erhalten. Das neue Modell
verwendet Fahrzeug-V2 und Fahrer-/KI-Modell V5; deren bisherige Formeln und alle
39 Fahrerprofile werden nicht neu kalibriert. Gemeinsame Physikfunktion, Strecken, Renndistanzen,
Startampel, Aufholhilfe, Windschatten und Ausscheidungsziele bleiben unverändert.

## Verhalten im Spiel

`RunWeekend` leitet die Stufe ausschließlich aus dem aktuellen Rennknoten in
`run-map.js` ab: Bahrain 1; Kanada/Korea 2; Frankreich/England/Russland 3;
Italien/Japan 4. Ein neues Wochenende erhält `progression: {version: 1, level}`.
Die identische Kennung begleitet Qualifying, Startaufstellung und Rennen.
Im Pausenmenü steht die aktive Gegnerstufe; das normale Renn-HUD erhält keine
zusätzliche permanente Anzeige.

Stufe 1 gibt dieselben Parameter und Entscheidungsobjekte zurück wie bisher.
Alle 16 unveränderten Vergleichswochenenden wurden auf Stufe 1 exakt reproduziert:
nicht nur Bestzeiten, sondern auch Reihenfolgen, Rundenzeiten, Kontakte,
Überholbeobachtungen und Feldabstandsproben stimmen überein.

Ab Stufe 2 verbessern sich alle zwölf Gegner mit denselben Entwicklungsfaktoren.
Teamfokus und kleine technische V2-Unterschiede bleiben proportional erhalten.
Der manuell gesteuerte Spieler erhält weder technische Abschläge noch veränderte
Eingaben. Die 13 Fahrerzuordnungen und neun ursprünglichen Attribute bleiben
stabil. Ein Fahrer bleibt beispielsweise aggressiv und schwankend, auch wenn die
höhere Stufe seine Ausführung etwas präziser macht.

## Fahrkompetenz und technische Entwicklung

Die bestehende Schwierigkeitsstufe bleibt die Grundlage. Es gibt keinen neuen
Schwierigkeitsgrad. `RunProgression.planner` und `.decision` ergänzen den
unveränderten V5-Regler ausschließlich bei vorhandener Progressionskennung.
Konkrete Geometrie, freie Breite und bestehende Sicherheits-/Verkehrsregeln
werden weiterhin vom nativen Regler berücksichtigt.

| Stufe | Q-Planung additiv | Rennplanung additiv | Ausführungsskala e | Motor | Topspeed | Bremsen | Lenkreaktion | Grip | zusätzl. High-Speed-Grip |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | 0 | 1,00 | ×1 | ×1 | ×1 | ×1 | ×1 | 0 |
| 2 | 0,002 | 0,003 | 0,94 | ×1,015 | ×1,006 | ×1,020 | ×1,020 | ×1,020 | +0,005 |
| 3 | 0,004 | 0,006 | 0,88 | ×1,045 | ×1,021 | ×1,060 | ×1,050 | ×1,060 | +0,015 |
| 4 | 0,006 | 0,009 | 0,82 | ×1,060 | ×1,028 | ×1,070 | ×1,060 | ×1,070 | +0,020 |

Q-/Rennwerte sind additive Änderungen eines Fahrplanungsfaktors, **keine**
Zeitkorrekturen oder zugesicherten Prozentgewinne pro Runde. Für ursprüngliche
V5-Basis `b`, Kurvenausführung `c` und den jeweiligen Tabellenwert `a` gilt:

```
paceScale'   = b + a
cornerScale' = clamp(b + a + (c − b) × e, 0,90, 1,055)
brakeLead'   = brakeLead × e
lineOffset'  = lineOffset × e
Fehlerpuls'  = Fehlerpuls × e
```

Der vorhandene Seed, die Vorzeichen der Ausführungsphasen und die tatsächlichen
Fahrerattribute bleiben erhalten. Es entsteht kein neues Laufzeit-Zufallsfeld.
Qualifying Pace und Race Pace werden weiterhin getrennt ausgewertet.
Für `i = level − 1` nutzt die Fahrplanung zusätzlich:

- Bremsreserve `max(2, bisherige Reserve − i)`;
- Bremszuversicht `min(0,95, bisheriger Wert + 0,025 × i)`;
- Kurvenzuversicht `bisheriger Wert + 0,02 × i`, Überholroute `+0,025 × i`;
- Lenkpräzision `p + (1 − p) × 0,15 × i`, Lenkvorwegnahme `+0,05 × i`;
- allgemeine Reglerstreuung `×(1 − 0,1 × i)`;
- Reaktionsabstand und Manöverhaltezeit `×(1 − 0,02 × i)`, Angriffserkennung
  `×(1 + 0,02 × i)`.

Die Planung erzeugt ausschließlich normale Gas-, Brems- und Lenkbefehle. Ein
zu optimistischer Plan hebt weder Untersteuern noch Kollisionen auf; entsprechende
Zeitverluste erscheinen in den Messungen. Verteidigungsregeln und belegte
Fahrspuren dürfen weiterhin nicht durch diese Faktoren übergangen werden.

`VehiclePerformance.develop` ist ein gemeinsamer Baustein für explizite technische
Modifikatoren: Motor verändert `acceleration`, Topspeed `maxSpeed`, Bremsen
`braking`, Handling beide Lenkreaktionsparameter, Grip
`maxLateralAcceleration`; High-Speed-Grip wird addiert. Der Geschwindigkeitsbezug
für Aero skaliert mit Topspeed. Alle Grenzen werden anschließend durch dieselbe
`Physics.step`-Funktion wie beim Menschen ausgeführt. Kein KI-exklusiver Schub.
Die KI berechnet ihre Tabellen und Bremspunkte aus den tatsächlich entwickelten
Parametern ihres jeweiligen Autos. Statische Profile werden vorab gecacht.

Die Stammdaten bleiben unverändert: Redwood 64 und Vespera 72 im Kampagnenkontext;
historische Werte bleiben eigenständig. `developmentPotential` erzeugt weiterhin
keinen unmittelbaren Bonus. Spielerupgrades, Training, Items und Crew-Effekte
werden hier noch nicht angeboten oder aktiviert.

## Messprotokoll und Aussagegrenzen

111 vollständige native Wochenenden mit 13 Teilnehmern:

| Datensatz | Umfang |
| --- | ---: |
| Unveränderter Ausgangsstand: acht Strecken × zwei Seeds | 16 |
| Stufen 1–4 auf jeder derselben acht Strecken × zwei Seeds | 64 |
| Tatsächliche Run-Stufen und Baseline ohne Aufholhilfe, mit Windschatten | 16 |
| Normal/Schwer: unverändertes Bahrain und Finale Italien | 8 |
| Nur Fahrkompetenz bzw. nur Technik, Bahrain/Italien | 4 |
| Korea: zusätzliche technische Kontrollstufen 2–4 | 3 |

Hauptmatrix: Experte, Windschatten und bestehende Aufholhilfe, native Seeds 4171
und 9011. Die Kontrollläufe verwenden Seed 4171. Die Seeds benennen
`driving.seed`; im tatsächlichen Run wird dieser aus gespeichertem Run-Seed und
Strecke abgeleitet. Die Streckeneignung wählt die tatsächlichen Gegnerfahrer.
Jedes Qualifying fährt dieselbe Anfahrt und genau eine gewertete Runde. Alle
Rennen verwenden die unveränderten Standarddistanzen. Auf den acht Strecken liegt
die unveränderte Qualifying-Startposition für alle getesteten Stufen bei −220
Welteinheiten; niemand erhält Anfangsgeschwindigkeit oder einen Anfahrtsboost.

Die Redwood-Referenz D. Kluszic wird durch einen unveränderten V5-Testfahrregler
über normale Eingaben gefahren. Sie ist **keine menschliche Fahrt**. Insbesondere
können seine schwankenden KI-Attribute nicht die manuelle Leistung des Spielers
repräsentieren. Die neue menschliche Run-Meldung enthält Positionen, aber keine
Q-/Rennzeiten und keinen nachprüfbaren Schwierigkeits-/Hilfebeleg. Deshalb werden
keine hypothetischen menschlichen Platzierungen erfunden. Frühere 31,903 s in
einem freien Rennen mit historischem Redwood 72 sind ebenfalls keine direkt
vergleichbare Kampagnen-64-Zeit.

Die Fahrkompetenz-/Technik-Kontrollen deaktivieren jeweils nur einen
Konfigurationsbaustein im separaten Messprozess. Sie sind ausdrücklich
Forschungskontrollen, keine zusätzlichen Spielmodi oder gespeicherten Nutzer-
Checkpoints. Alle Fahrzeuge bewegen sich weiterhin mit nativer Physik.

Quellenhashes stehen in jedem JSON-Bericht. Die Baselinehashes werden gegen den
Ausgangscommit geprüft, die aktuellen gegen den tatsächlich gemessenen Quellcode.
Rohwerte: [Messverzeichnis](roguelite-progression/),
[ausgewertete Daten](roguelite-progression/summary.json),
[Tabellen](roguelite-progression/tables.md).

## Ergebnisse der tatsächlichen Run-Stufen

Alle Zeitwerte sind Sekunden; Haupttabellen mitteln zwei Seeds. KI-Spannen
beziehen sich auf die zwölf Gegner. Das vollständige 13er-Feld einschließlich
unveränderter Referenz wird zusätzlich unten angegeben.

| Strecke | Stufe | Q-Median alt / neu (s) | Mittlere KI-Rennzeit alt / neu (s) | KI P1–P5 alt / neu (s) | KI-Feldspanne alt / neu (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bahrain | 1 | 32.476 / 32.476 | 267.793 / 267.793 | 7.632 / 7.632 | 17.057 / 17.057 |
| Kanada | 2 | 30.462 / 30.207 | 188.911 / 186.879 | 5.314 / 5.145 | 9.982 / 10.580 |
| Russland | 3 | 38.467 / 37.606 | 196.934 / 192.183 | 4.926 / 3.942 | 9.642 / 8.202 |
| Korea | 2 | 34.696 / 34.500 | 184.449 / 183.777 | 6.787 / 4.748 | 17.326 / 14.709 |
| Frankreich | 3 | 36.340 / 35.388 | 193.518 / 189.190 | 8.033 / 8.061 | 19.597 / 19.231 |
| Japan | 4 | 39.967 / 39.008 | 168.867 / 166.481 | 5.454 / 4.790 | 15.450 / 11.551 |
| England | 3 | 27.925 / 27.233 | 176.943 / 172.525 | 6.352 / 5.232 | 16.500 / 13.349 |
| Italien | 4 | 30.986 / 30.272 | 196.463 / 190.658 | 6.967 / 6.217 | 14.697 / 11.983 |

| Strecke | Pflichtziel | KI-Q-Grenze alt / neu (s) | KI-Renngrenze alt / neu (s) |
| --- | ---: | ---: | ---: |
| Bahrain | P10 | 32.652 / 32.652 | 272.784 / 272.784 |
| Kanada | P8 | 30.563 / 30.342 | 190.757 / 188.254 |
| Russland | P5 | 38.371 / 37.508 | 196.407 / 191.381 |
| Korea | P8 | 34.785 / 34.601 | 187.174 / 185.878 |
| Frankreich | P5 | 36.240 / 35.328 | 191.026 / 186.756 |
| Japan | P1 | 39.596 / 38.716 | 161.141 / 160.073 |
| England | P5 | 27.853 / 27.171 | 174.891 / 170.366 |
| Italien | P1 | 30.692 / 30.029 | 187.944 / 183.313 |

Die Grenzzeit ist die tatsächliche Zeit desjenigen KI-Gegners, den ein zusätzlich
eingeordneter Spieler für das Pflichtziel schlagen muss: beispielsweise der fünfte
Gegner für P5, der schnellste für den Finalsieg. Sie beschreibt diese nativen
Referenzläufe, keine garantierte menschliche Platzierung bei anderem Verkehr.
Die Q-Grenze ist nur ein Vergleichswert; im Qualifying gibt es kein Ausscheiden.

| Strecke | Überholvorgänge alt / neu | Nach Rennhälfte alt / neu | Kontakte alt / neu | KI-Alleinfahrt >30 m alt / neu | Verteidigungssekunden alt / neu |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bahrain | 12.5 / 12.5 | 3.0 / 3.0 | 141.0 / 141.0 | 24.6 / 24.6 % | 224.8 / 224.8 |
| Kanada | 37.5 / 27.5 | 15.5 / 6.5 | 144.5 / 78.5 | 8.7 / 7.2 % | 162.9 / 166.4 |
| Russland | 13.0 / 6.0 | 5.5 / 2.0 | 20.0 / 19.5 | 13.0 / 11.1 % | 138.9 / 101.9 |
| Korea | 17.5 / 20.5 | 1.0 / 5.5 | 94.5 / 47.5 | 40.3 / 27.7 % | 104.0 / 151.0 |
| Frankreich | 31.5 / 31.5 | 10.5 / 10.0 | 157.0 / 146.0 | 33.2 / 32.3 % | 144.6 / 182.6 |
| Japan | 16.0 / 32.0 | 3.5 / 8.5 | 70.0 / 92.5 | 42.5 / 20.0 % | 118.3 / 167.7 |
| England | 17.5 / 24.0 | 3.0 / 4.5 | 94.5 / 127.5 | 33.1 / 27.1 % | 175.8 / 138.9 |
| Italien | 35.0 / 40.5 | 12.5 / 22.0 | 118.5 / 140.5 | 21.3 / 16.4 % | 215.4 / 195.4 |

| Strecke | Q-Median L1 | L2 | L3 | L4 | Rennmittel L1 | L2 | L3 | L4 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bahrain | 32.476 | 32.185 | 31.629 | 31.393 | 267.793 | 265.490 | 262.128 | 260.937 |
| Kanada | 30.462 | 30.207 | 29.664 | 29.472 | 188.911 | 186.879 | 183.697 | 183.127 |
| Russland | 38.467 | 38.201 | 37.606 | 37.346 | 196.934 | 195.427 | 192.183 | 191.131 |
| Korea | 34.696 | 34.500 | 34.286 | 34.242 | 184.449 | 183.777 | 181.728 | 181.984 |
| Frankreich | 36.340 | 36.020 | 35.388 | 35.226 | 193.518 | 191.151 | 189.190 | 187.775 |
| Japan | 39.967 | 39.675 | 39.109 | 39.008 | 168.867 | 168.611 | 166.680 | 166.481 |
| England | 27.925 | 27.692 | 27.233 | 27.178 | 176.943 | 175.578 | 172.525 | 171.148 |
| Italien | 30.986 | 30.877 | 30.372 | 30.272 | 196.463 | 194.664 | 191.203 | 190.658 |

Bahrain ist in allen Messgrößen exakt unverändert. Auf jeder tatsächlich
verwendeten späteren Stufe verbessern sich Q-Mittel, Q-Grenze, mittlere KI-Zielzeit
und die entscheidende Renngrenze. In England wird die Top-5-Grenze beispielsweise
um 4,525 s schneller. Die erste KI-Fünfergruppe bleibt auf Frankreich mit
+0,028 s praktisch gleich; auf den übrigen späteren Run-Stufen wird sie kleiner.
Die KI-Gesamtspanne bleibt in den Zweiermitteln unter 20 s. Kanada wächst dabei
von 9,982 auf 10,580 s; eine Verkleinerung jeder einzelnen Lücke wird nicht behauptet.
Kontakte, Verteidigung und Fahrerphasen erzeugen weiterhin echte Unterschiede.

![Native Vergleichsmessungen](roguelite-progression/comparison.png)

## Ganze Felder, Nachbarabstände und Fahrerstreuung

| Strecke | 13er-Feld P1–P5 alt / neu | P1–P13 alt / neu | Nachbarmedian alt / neu | Mittlere Fahrer-Rundenstreuung alt / neu |
| --- | ---: | ---: | ---: | ---: |
| bahrain | 7.632 / 7.632 | 17.057 / 17.057 | 0.514 / 0.514 | 0.574 / 0.574 |
| canada | 5.314 / 5.145 | 10.424 / 11.326 | 0.449 / 0.436 | 0.614 / 0.534 |
| russia | 4.926 / 3.942 | 10.108 / 10.720 | 0.375 / 0.370 | 0.456 / 0.409 |
| korea | 6.787 / 4.748 | 18.129 / 15.251 | 0.771 / 0.593 | 1.413 / 0.929 |
| france | 8.033 / 8.061 | 19.898 / 20.148 | 0.542 / 0.523 | 1.215 / 1.088 |
| japan | 5.454 / 4.790 | 15.864 / 12.746 | 0.859 / 0.552 | 1.347 / 1.032 |
| england | 6.352 / 5.232 | 17.114 / 14.670 | 0.768 / 0.670 | 0.933 / 0.665 |
| italy | 6.967 / 6.217 | 14.697 / 12.770 | 0.362 / 0.321 | 0.744 / 0.461 |

Überholbeobachtungen verlangen vollständige Fahrzeuglängen-Freigabe; Startphase,
Überrundungen und bereits fertige Wagen werden ausgeschlossen. Das ist keine
offizielle FIA-Überholstatistik. Kontakte zählen neue physische Paar-Episoden im
gesamten Feld, nicht eindeutige Unfälle. In der unveränderten Baseline sind deren
Paar-IDs nicht verfügbar (JSON `null`); Zeiten und Anzahlen sind gültig. Die
aktuelle Matrix ordnet Paar-IDs über die tatsächliche Startliste zu. Eine erneute
Bahrain-Level-1-Fahrt bestätigt die vollständige numerische Identität nach dieser
reinen Diagnosekorrektur.
Überhol-IDs sind unabhängig davon vollständig erfasst. Angriffe/Verteidigung
werden als tatsächliche Taktiksekunden beobachtet; sie beweisen keine garantierte
Positionsverbesserung. Die JSON-Daten enthalten auch KI-Überholvorgänge gegen die
unveränderte Referenz. Das sind keine gemessenen Manöver gegen einen Menschen.

Nachbarabstände stammen aus echten Passageproben; bei fehlender Passage wird
kein Abstand erfunden. Alleinfahrt bedeutet kein aktives Auto innerhalb 30 m
entlang der Strecke auf passender Höhe. „Spät“ bei Alleinfahrt beginnt ab Runde 4;
späte Überholvorgänge beginnen nach der halben tatsächlichen Siegerzeit.
Rundenstreuung enthält realen Verkehr und ist daher kein isoliertes Konstanzrating.

## Warum beide Mechanismen?

Die isolierten Bausteinkontrollen zeigen begrenzten Spielraum durch Planung
allein. Beispiel Seed 4171, gleiche Strecke, stärkste Stufe:

| Strecke | Baustein | Schnellste KI-Q | KI-Siegerzeit | KI-Feldspanne |
| --- | --- | ---: | ---: | ---: |
| bahrain | Bisherig | 32.172 | 258.505 | 16.315 |
| bahrain | Nur Fahrkompetenz | 32.010 | 258.127 | 16.282 |
| bahrain | Nur Technik | 31.246 | 251.289 | 13.784 |
| bahrain | Kombination | 31.129 | 251.411 | 16.962 |
| italy | Bisherig | 30.693 | 187.278 | 15.562 |
| italy | Nur Fahrkompetenz | 31.006 | 188.993 | 12.716 |
| italy | Nur Technik | 29.789 | 181.185 | 15.375 |
| italy | Kombination | 30.041 | 183.141 | 12.093 |

Planung allein erzeugt hier nicht zuverlässig die nötige zusätzliche Rennpace.
Die technische Entwicklung liefert den größeren Zugewinn. Die Kombination
kann gleichzeitig engere Gruppen erzeugen, auch wenn deren Spitzenzeit wegen
mehr Verkehr langsamer als bei „nur Technik“ ausfällt. Eine bessere Planung wird
nicht durch nachträgliche Zeitboni scheinbar schneller gemacht.

Windschatten und Aufholhilfe bleiben unverändert. Die Kontrolldaten ohne Hilfe
und bei Normal/Schwer liegen separat bei. Nur die Läufe mit deaktivierter Hilfe
messen exakt null. Normal/Schwer behalten ihre konfigurierte Hilfe; deren
beobachtetes Maximum liegt hier bei 0,007121. In der Kampagnenbedingung bleibt
die vorhandene Obergrenze 0,012. Es gibt keine
zusätzliche rangabhängige Entwicklung, keine Anpassung an menschliche Zeiten
und kein neues Rubberbanding.

Die benachbarten Schwierigkeitsstufen behalten ebenfalls unverändertes Bahrain.
Italien wird auf Normal und Schwer schneller; diese Ein-Seed-Kontrolle ersetzt
keine umfassende Kalibrierung dieser Stufen.

| Schwierigkeit | Italien-Q-Median bisher / Stufe 4 | Mittlere KI-Zielzeit bisher / Stufe 4 | KI-Feldspanne bisher / Stufe 4 |
| --- | ---: | ---: | ---: |
| Normal | 31,838 / 31,151 | 198,421 / 194,767 | 15,209 / 14,020 |
| Schwer | 31,244 / 30,884 | 197,402 / 193,862 | 12,206 / 10,480 |

## Offene Balancing-Punkte

- Die Gegenproben sind nicht überall streng monoton: Koreas hypothetische
  Stufe 4 hat eine um 0,256 s langsamere mittlere Rennzeit als Stufe 3, trotz
  schnellerem Qualifying. Korea verwendet im Run ausschließlich Stufe 2.
  Bessere Grenzwerte garantieren keinen Zeitgewinn in jeder Verkehrssituation.
- Auch Japans schnellster Gegner ist auf Stufe 4 langsamer als auf Stufe 3,
  während das Feldmittel nochmals schneller und die Gruppe enger wird. Beide
  Finalsiegerzeiten liegen gegenüber der tatsächlich bisherigen Balance vorn.
- Kontakte nehmen auf England, Japan und Italien zu. Alle 13 Fahrzeuge beenden
  jeden gemessenen Lauf; das ist kein Nachweis, dass jeder Kontakt spielerisch
  angenehm ist. Ein weiterer menschlicher Test ist erforderlich. Es gibt keine
  Seil-Wandtreffer in den Hauptmessungen; Rand-/Offroad-Proben sind trotzdem
  vorhanden und in den Rohdaten separat erfasst.
- Frankreich bleibt am weitesten aufgefächert. Mit Aufholhilfe sinkt der
  Alleinfahrt-Anteil nur leicht von 33,2 auf 32,3 %. Ohne Hilfe steigt er im
  Kontrolllauf von 38,4 auf 40,8 %, bei rund 17,86 s KI-Feldspanne. Dieses
  Problem ist nicht vollständig gelöst. Es wird keine künstliche
  Feldzusammenführung eingebaut.
- Die erste interne Stufe-3-Kalibrierung verbesserte auf England zwar die
  mittlere Feldzeit, machte die Top-5-Grenze aber um 0,467 s langsamer. Sie wurde
  verworfen. Die finale Technikstufe wurde anschließend auf allen acht Strecken
  und in allen Kontrollen neu gemessen. Die Ergebnisgrenze wird nun ausdrücklich
  zusätzlich zum Feldmittel geprüft.
- Zwei Seeds in der vollständigen Matrix und ein Seed in den Kontrollen
  ermöglichen reproduzierbare Gegenproben, aber keine Aussage über jede Route
  und jeden menschlichen Fahrstil. Ein „extrem unwahrscheinlicher“ Finalerfolg
  ohne Upgrades lässt sich ohne weitere menschliche Zeiten nicht statistisch
  beweisen. Physikalisch herausgefahrene Siege bleiben erlaubt.

## Technische Kontrollfahrten aller Teams

Diese Tabelle vergleicht die gerade Strecke bei Stufe 1 mit Stufe 4: normale
Gas-/Bremsbefehle, native 120-Hz-Physik, keine Aufholhilfe und kein Windschatten.
Tempo wird nach 15 s Vollgas gemessen; der Bremsversuch beginnt nach normalem
Beschleunigen auf mindestens 100 km/h. Die 120-Hz-Abtastung kann diesen Start
leicht überschreiten; die exakte Ausgangsgeschwindigkeit steht im JSON.
Redwood ist hier das unveränderte Spielerauto. Die vollständigen Parameter
aller Teams auf allen Stufen stehen in den `profiles`-Feldern der Rohdaten.

| Team | Stärke | Fokus | Tempo nach 15 s alt / Finale (km/h) | 0–100 alt / Finale (s) | Bremsweg ab 100 alt / Finale (m) |
| --- | ---: | --- | ---: | ---: | ---: |
| Vauclair Motorsport | 87 | power | 117.1 / 120.4 | 1.983 / 1.850 | 8.520 / 7.938 |
| Alderwick Racing | 86 | aero | 116.9 / 120.1 | 1.992 / 1.867 | 8.470 / 7.953 |
| Falkenheim GP | 85 | power | 116.9 / 120.2 | 1.983 / 1.858 | 8.484 / 7.962 |
| Scuderia Bellarossa | 84 | handling | 116.5 / 119.8 | 2.000 / 1.875 | 8.449 / 7.937 |
| Eisenbach Motorsport | 76 | power | 116.1 / 119.3 | 2.017 / 1.892 | 8.547 / 8.038 |
| Orange | 67 | handling | 114.9 / 118.2 | 2.067 / 1.933 | 8.578 / 8.035 |
| Ragos Racing | 69 | handling | 115.1 / 118.4 | 2.058 / 1.925 | 8.561 / 8.015 |
| Mugan | 78 | power | 116.3 / 119.5 | 2.017 / 1.883 | 8.584 / 8.015 |
| Lincoln | 65 | power | 115.0 / 118.3 | 2.067 / 1.933 | 8.676 / 8.127 |
| Panther Racing | 70 | handling | 115.2 / 118.4 | 2.058 / 1.925 | 8.580 / 8.033 |
| Rivage Racing | 74 | aero | 115.7 / 119.0 | 2.042 / 1.908 | 8.587 / 8.031 |
| Scuderia Vespera | 72 | handling | 115.4 / 118.6 | 2.050 / 1.917 | 8.562 / 8.012 |
| Redwood GP (Spieler) | 64 | power | 115.0 / 115.0 | 2.067 / 2.067 | 8.658 / 8.658 |

## Spielraum für spätere Spielerentwicklung

Das generische Parameterwerkzeug kann später auch explizite Spielerupgrades
anwenden. Aktuell wird es automatisch ausschließlich für Gegner benutzt.
Die folgende Rechnung vergleicht unverändertes Redwood 64 mit dem jeweils
höchsten einzelnen technischen Attribut der zwölf finalen Gegner. Kein einzelnes
Gegnerauto besitzt zwingend alle diese Maxima gleichzeitig.

| Attribut | Benötigte Veränderung für rein technischen Gleichstand zum Feldmaximum |
| --- | ---: |
| Motor/Beschleunigung | +10.1 % |
| Topspeed | +4.7 % |
| Bremsen | +9.6 % |
| Lenkreaktion | +9.0 % |
| Kurvengrip | +9.8 % |
| High-Speed-Grip | Gesamtparameter 0.028 |

Damit liegt der nötige technische Aufholraum etwa bei 5 % Topspeed und 9–10 %
bei den übrigen Kernparametern. Für späteres Build-Design ist etwas Reserve über
diesem Gleichstand sinnvoll, etwa ein Bereich von 10–15 % für gewählte Kernwerte
und 5–7 % Topspeed, abhängig von Nachteilen und Synergien. Das ist ein
Planungsspielraum, **keine** beschlossene Itemliste oder Gewinnzusage.
Fahrkompetenz, menschliche Linienwahl und Verkehr bleiben entscheidend.

Der Baustein prüft begrenzte Multiplikatoren und erstellt gecachte native
Fahrzeugparameter. Ein späteres Upgrade-System muss seine Gesamtmodifikatoren
bewusst zusammenstellen; es wird hier nicht implementiert. Die derzeitigen
Startfähigkeiten und Events bleiben als Platzhalter ohne Effekt gekennzeichnet.

## Speicherung und Erweiterung

`progression` ist ein optionales, streng validiertes Untermodell im nativen
Wochenende und Session-Config; die Root-Speicherschlüssel ändern sich nicht.
Modell 1 ist an Kampagnen-Fahrzeugmodell V2 und Fahrer-/KI-Modell V5 gebunden.
Unbekannte Versionen, abweichende äußere/innere Kennungen und zum Run-Knoten
unpassende Stufen werden zurückgewiesen. Capture und Import dürfen die Kennung
innerhalb desselben gespeicherten Wochenendes weder entfernen noch ändern.

Ein begonnenes altes Wochenende ohne Kennung bleibt ohne Progression, auch nach
Reload und bestätigtem Neustart. Erst wenn im Run ein wirklich neues Wochenende
ohne native Session entsteht, wird dessen feste Stufe übernommen. Ein älterer
Run kann somit am nächsten Grand Prix bewusst auf Modell 1 wechseln; die
vorherigen Ergebnisse bleiben unverändert. Freies Rennen, POV-Meisterschaft und
Kompatibilitätskampagne bekommen keine automatische Progression.

Weitere Phasen sind nicht implementiert. Ein späteres Phasenmodell kann eine
neue Progressionsversion mit eigenem Stufen-/Phasenbezug ergänzen. Diese vier
Stufen sind die Definition des jetzigen Modells, keine neue globale Begrenzung
der künftigen Run-Länge. Bestehende Kennungen und Formeln müssen erhalten bleiben.

## Reproduktion und Prüfungen

```
# Baseline-Pfad zuerst einmalig aus dem unveränderten Git-Stand erstellen
git worktree add --detach /tmp/cgp-progression-baseline b0af64af08ffcd48821b8c13b32cca0693584610
node scripts/measure-run-progression.js --root=/tmp/cgp-progression-baseline --levels=0 --output=docs/roguelite-progression/baseline.json
# Hauptmatrix in den beiden vom Auswerter gelesenen Dateien
node scripts/measure-run-progression.js --tracks=bahrain,canada,korea,france --levels=1,2,3,4 --output=docs/roguelite-progression/levels-a.json
node scripts/measure-run-progression.js --tracks=england,russia,italy,japan --levels=1,2,3,4 --output=docs/roguelite-progression/levels-b.json
# Reale Knotenstufen ohne Aufholhilfe
node scripts/measure-run-progression.js --levels=0,1,2,3,4 --route-only --conditions=natural --seeds=4171 --output=docs/roguelite-progression/natural-control.json
# Analysieren; Plot benötigt optional Python/matplotlib, das Spiel nicht
node scripts/summarize-run-progression.js
python3 scripts/plot-run-progression.py
```

Der Baseline-Pfad muss den oben genannten Git-Stand enthalten; keine aktive
Entwicklung darin. `--resume` akzeptiert nur dieselben Modell-/Quellhashes.
`--component=skill` beziehungsweise `technical` sind ausschließlich getrennte
Messprozess-Kontrollen. Die Hauptmatrix verwendet immer beide Bausteine. Der Auswerter liest die
benannten JSON-Dateien im Messverzeichnis, keine beliebigen `dist`-Ausgaben.

Neue Unit-Prüfungen schützen alle Stufen, identische Level-1-Bewegungen,
15 native Wiederherstellungen, identische manuelle Fahrzeugbewegungen,
Modellwechsel-/Import-Schutz und die Knotenableitung. Die Messdaten selbst
werden gegen Quellhashes, vollständige 13er-Ergebnisse, Renndistanzen und
unveränderte Baseline geprüft. Bestehende native Referenzen schützen
Fahrzeugmodelle V1/V2 und Fahrer-/KI-Modelle V1–V5. Der bisherige Source-Guard
prüft weiterhin alle alten Fahrzeugformeln bytegleich; nur die ausdrücklich
angehängte technische Entwicklungsfunktion ist neu.

Die Browserprüfungen fahren echtes Qualifying, übernehmen alle 13 Ergebnisse,
starten das Rennen und prüfen Reload, alte Wochenenden, Modellfehler und
bestätigten Rückweg. Die neue Stufe wird online und in der vollständig
eingebetteten Offline-Datei geprüft. Die Browserfälle verkürzen ausschließlich
in der Testkopie über die öffentliche Option die Distanz auf eine Runde;
die 111 Messwochenenden verwenden unveränderte Standarddistanzen.
Desktop und mobiles Chromium werden geprüft; online im Hochformat und offline
zusätzlich mit 844 × 390 im Querformat, einschließlich scrollfreier Fahransicht
und vollständig sichtbarer Touchbuttons. Kein physisches iPhone/Safari.

### Abschließende lokale Abnahme · 30.11.2026

- 102 Unit-/Integrationstests in 18 Dateien bestanden: neue Progression und
  Messdaten, alte Fahrzeug-/Fahrermodelle, Windschatten, Aufholhilfe,
  Boxengasse/Startampel, Seilkontakte, Daten/HUD/Countdown und Speicherschutz.
- 18 Browserfälle bestanden: 14 neue Progressionsfälle, zwei bestehende
  Mehrfinger-/Fokus-/Pausefälle und zweimal der vollständige Vier-Wochenenden-
  Ablauf über Bahrain → Kanada → England → Italien, einschließlich Events,
  verbindlicher Finaleentscheidung, vier Ergebnisarchiven und erneutem Laden.
- 111 native Standarddistanz-Wochenenden vollständig ausgewertet; alle 13
  Teilnehmer mit tatsächlichem Qualifying und tatsächlichem Zieleinlauf.
- `check:arcade-data`, `check:race-formats`, `check:arcade3d-engine`,
  `check:driver-art`, `check:arcade-boundaries`, `build:offline` und
  `git diff --check` bestanden.

Der vollständige UI-Regressionslauf verwendet Anfänger, den normalen
Ein-Runden-Testparameter und einen Testfahrregler. Sein Finalergebnis ist eine
Ablaufprüfung, **keine** menschliche Leistungs- oder Experte-Balancingreferenz.
Die oben getrennt ausgewerteten Standarddistanz-Messungen verwenden Experte.
Ein echter iPhone-/Safari-Test und weitere menschliche Run-Fahrten stehen aus.

![Desktop: gespeicherte Gegnerstufe im Pausenmenü](roguelite-progression/desktop-menu.png)
![Mobil: dieselbe Stufe nach Qualifying- und Speicherintegration](roguelite-progression/mobile-menu.png)

![Mobil quer: gespeicherte Stufe im Offline-Paket](roguelite-progression/mobile-landscape-menu.png)

![Desktop: vier echte UI-Wochenenden und gespeicherte Finaleentscheidung, Ein-Runden-Test](roguelite-progression/desktop-run-result.png)
![Mobil: vollständiger UI-Regressionslauf und Archiv, Ein-Runden-Test](roguelite-progression/mobile-run-result.png)
