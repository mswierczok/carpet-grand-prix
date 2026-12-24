# Racing Balance V3 – KI-Fahrermodell V5 auf Fahrzeugmodell V2

**Historischer PR-59-Bericht:** Die folgenden damaligen menschlichen
Referenzvergleiche bleiben als Messbeleg erhalten. Für weiteres Balancing
gelten seit 29. November die neuen freien Bestzeiten 31,903 s / 256,261 s,
deren Fahrzeugkontext separat geprüft wird:
[aktuelle Referenz und Kontextvergleich](HUMAN_PERFORMANCE_REFERENCE.md).
Die alten hypothetischen Platzierungen sind keine aktuellen Zielwerte.

Ausgangscommit: `1760fc07d0ce5d4e480fbdbe662aaf92e3063d45` (PR #58).
Fahrzeug-V2, Stammdaten, alle 39 Attributprofile, Strecken, Rundenzahlen,
Windschatten, Aufholhilfe, manuelle Eingaben und Run-Regeln bleiben unverändert.

## Menschliche Referenz und Annahmen

Die gemeldeten 32,635 s im Bahrain-Qualifying und 260,773 s im Acht-Runden-Rennen
sind menschliche Referenzen. Sie werden ausschließlich nach abgeschlossenen
Messfahrten mit deren echten KI-Zeiten verglichen; kein Spielmodul liest diese
Werte oder passt Zeiten/Platzierungen daran an.

Die Einstellung des aktuellen menschlichen Tests ist nicht durch einen
exportierten Spielstand belegt. Frühere Angaben nennen Experte; das beweist
nicht die Einstellung dieses Tests. Vorläufige Kalibrierung: Experte, mit und
ohne vorhandene Aufholhilfe. Normal und Schwer werden separat verglichen.
Die hypothetische Rennplatzierung ersetzt keinen menschlichen Nachtest:
Startplatz, Verkehr, Duelle und Fahrt unterscheiden sich.

## Analyse

- Die bisherigen Fahrerabschläge reduzieren vorwiegend Kurvenziele. Konstanz
  wirkt dabei auch als dauerhafter vorsichtigerer Anteil.
- Kleine Bremspunktunterschiede verschwinden häufig im 5-Einheiten-Raster;
  die Auswahl des kleineren alten/neuen Tabellenwerts erlaubt kaum eine
  echte positive Ausführungsphase.
- Überholrouten folgen bisher dem Streckenmittelpunkt statt der Rennlinie.
  Zudem werden in engen Kurven Innen- und Außenroute gemeinsam zusammengeführt,
  obwohl nur die innere Route ihren Lenkradius verliert.
- Feste seitliche Abstände berücksichtigen gedrehte Fahrzeugkörper schlecht.
- Ein/Aus-Pedale bremsen kleine Überschreitungen des Kurvenziels mit voller
  Bremskraft ab. Eine feste 40er-Korrektur kann zusätzliche Zeit verschenken.

## Versionierte Ausführung

Die bisherigen neun Attribute und ihre 39 Werte bleiben bytegleich.
Qualifying und Rennen lesen weiterhin unterschiedliche Pace-Werte.
Neue Entscheidungen tragen `driving.version: 5`; die alten Implementierungen
V1/V2/V3 und die bereits gespeicherte Entwicklungsfassung V4 bleiben erhalten.
V4 ist mit Commit `3046a6c0278631079bb4b501ac00d1bd783f25a3` als eigene native
Referenz eingefroren. V5 korrigiert die Sättigungsasymmetrie der Konstanz und
die Rückkehr auf eine freie schnellere Rennlinie, ohne V4-Spielstände umzustellen.

Ein FNV-Hash mit anschließendem 32-Bit-Avalanche-Mischer erzeugt feste
Stützwerte aus Fahrer, Seed, Sessionart, Strecke und Zellenindex. Kubische
Interpolation verbindet sie glatt. Die Rennphase kombiniert 60 % Runden-
und 40 % Abschnittsfeld; elf Abschnitte pro Runde wiederholen sich nicht
zwischen den Runden. Kein Laufzeit-`Math.random`, keine neuen technischen Grenzen.

Für Konstanz `C`, Pace `P`, Phase `w` und den vorhandenen Affinitätsabschlag `a`:

```
Amplitude Qualifying = (1 − C/100)^1,5 × 0,025
Amplitude Rennen = 0,006 × (1 − C/100) + 0,20 × (max(0, 85 − C)/85)^0,65
Basis Qualifying = 1 − (100 − P) × 0,00016
Basis Rennen = 1 + (P − 65) × 0,00065
cornerScale = clamp(Basis − a + w × Amplitude − 0,055 × Fehlerpuls, 0,90, 1,055)
brakeLead = clamp((100 − Precision) × 0,012 + (100 − P) × 0,004
                  − w × Amplitude × 120 + Fehlerpuls × 4, −8, 8)
```

Die Chance eines kleinen Ausführungspulses pro Abschnitt ist
`0,18 × (1 − C/100)²`, ausschließlich im Rennen. Sein glatter Sinus-Quadrat-Puls
ist auf 0–1 begrenzt und schwächt nur die normale Kurvenplanung bzw. verschiebt
den Bremspunkt. Auf einer freien Vollgasgeraden bleibt der Sollwert am eigenen
Fahrzeuglimit. Positive Phasen können physikalische Grenzen nicht überschreiten.
Es gibt keinen pauschalen Zeitabzug und keine garantierte Zeitstrafe pro Puls.

V4/V5 interpolieren die fahrzeugeigene Bremstabelle kontinuierlich und erlauben
beide Richtungen der Bremspunktverschiebung. Ausführung wird vor Verkehrs-,
Rand-, Einordnungs- und Bergungsgrenzen angewendet, damit sie diese nicht aufhebt.
Dosierte Pedale gleichen Zielabweichung und normale Widerstände über den
30-Hz-Eingabeschritt aus. Nur ein normales physikalisches Gas-/Bremssignal
wird erzeugt. Bei Topspeed bleibt der normale Vollgasregler einschließlich
bestehendem Windschatten und Hilfe erhalten.

Für mäßige Richtungsfehler auf der nahen Linie begrenzt V4 die Korrektur auf
`clamp(sqrt(eigener Grip × Zielentfernung × 0,85 / (2 × |sin(Winkelfehler)|)), 40, 65)`.
Große Richtungsfehler, größere Linienabstände und vorherige Sicherheitsgrenzen
bleiben vorsichtig. Bahrain-Experte verwendet genauer vorberechnete Linien
(2400 statt 1200 Iterationen) und Lenkvorwegnahme 3; Schwer dort 1,2.
Andere alte Profile werden nicht geändert.

V5 verwendet auf einer bereits am Fahrzeuglimit liegenden Vollgasplanung im
Rennen nur den jeweiligen Pace-/Affinitäts-Grundfaktor. Die symmetrische
Konstanzphase bleibt für tatsächlich variable Kurven- und Bremsziele aktiv.
Damit wird eine schlechte Phase nicht nur deshalb einseitig bestraft, weil
eine gute Phase an derselben Stelle unmögliche zusätzliche Motorleistung bräuchte.
V4 bleibt unverändert; im Qualifying ist die neue Sättigungsregel nicht aktiv.
Die tatsächlichen Mittelwerte können durch reale Brems-/Lenkfehler weiterhin
abweichen; die kontrollierten Messungen weisen dies aus.

## Verkehr

V4 verwendet Überholwege relativ zur Rennlinie innerhalb der vorhandenen
Fahrbahnränder. Nur die innere Route wird dort zurückgeführt, wo der Lenkradius
dies erfordert. Eine Außenroute bleibt bestehen, sofern Platz vorhanden ist.
Kosten vergleichen dieselben 120 Einheiten Streckenfortschritt statt dieselbe
Weglänge auf unterschiedlichen Radien. Racecraft und der Schwierigkeitsgrad
bestimmen, ob diese vorausschauende Wahl verwendet wird.

Angriffe berücksichtigen tatsächliche Annäherung und Aggression. Die
Sicherheitsprüfung verwendet das reale seitliche Ziel der Route sowie die
auf die Straße projizierten Ausmaße beider gedrehten Fahrzeugkörper.
Seitliches Kreuzen, Hindernisumfahrung und die einmalige Verteidigung bleiben
abgesichert. Der Reaktionsanteil beträgt in V4 0,055 statt 0,035 Sekunden.
Es werden keine Positionen vertauscht, Fahrzeuge zurückgesetzt oder Abstände korrigiert.

V5 darf auch bei einem weiterhin weiter vorausfahrenden Gegner auf die freie
normale Rennlinie zurückkehren. Die vollständige Korridorsicherung bleibt aktiv;
ein tatsächlich zeitgünstigeres noch laufendes Manöver wird nicht abgebrochen.
Der Vergleich verwendet dieselbe geometrische Zeitkostenplanung. So bleibt ein
Auto nicht allein wegen eines Gegners innerhalb der Angriffsentfernung dauerhaft
auf einer längeren Nebenroute.

## Speichervertrag

- Ein wirklich neues Kampagnen-/Run-Wochenende erhält Fahrer-V5 und Fahrzeug-V2.
- Vorhandene Wochenenden behalten ihre Fahrer-V1/V2/V3/V4 und Fahrzeug-V0/V1/V2,
  auch nach Reload, Import, Pause, Fortsetzung und Neustart.
- Fehlendes `driving` bleibt die bisherige KI, insbesondere in freien Rennen,
  POV-Meisterschaft und technischen Fahrtests. Keine neue Fahrerzuordnung dort.
- Erst der nächste neue Grand Prix eines älteren Runs erhält V5. Route, Events,
  Auswahl, Platzierungsziele und historische Ergebniszeiten werden nicht migriert.
- Kein neuer Root-Speicherschlüssel. Unbekannte Versionen oder widersprüchliche
  Modell-/Fahrerkennungen werden abgelehnt. V4/V5-Diagnosewerte sind optional,
  werden streng validiert und erscheinen nicht als zusätzliche HUD-Elemente.
- Die Routen-/Plan-Caches unterscheiden V4, V5 und alte Profile. Der begrenzte
  Ausführungscache ist rein abgeleitet; sein kalter Zustand nach Reload
  verändert keine Entscheidung und gehört nicht in den Spielstand.

## Messungen

Die abschließenden Tabellen werden aus den nativen Messdateien erzeugt.
Baseline ist der unveränderte PR-58-Stand. Alle 32 Vergleichswochenenden wurden
erneut gefahren und gegen die veröffentlichten Ergebnisse und Quellhashes geprüft.
Neue Messungen verwenden dieselben 13 Fahrer, Seeds, acht Strecken, Standardrennen
und beide Hilfebedingungen. Alle Ergebnisse stammen aus echten 120-Hz-Bewegungen
mit normalen 30-Hz-Eingaben. Der Spielerreferenzregler ist eine KI-gefahrene
D.-Kluszic-Referenz, keine nachgespielte menschliche Fahrt.

<!-- BEGIN MEASUREMENTS -->
## Gemessene Wirkung

32 gepaarte Standardwochenenden je Version: acht Strecken × zwei Seeds × Windschatten ohne/mit bestehender Aufholhilfe. Alle 13 Teilnehmer beenden jedes Qualifying und Rennen. Die Baseline reproduziert die veröffentlichten PR-58-Bewegungs-/Timingdaten exakt. 104 technische Solofahrten und sämtliche 13 Fahrzeugprofile bleiben identisch; Bahrain-Streuung 0.564 s.

| Strecke | Schnellste KI-Q vorher / nachher | KI-Q-Median vorher / nachher | Fliegende KI-Rennrunde vorher / nachher | KI-Runden-SD im Verkehr vorher / nachher |
| --- | ---: | ---: | ---: | ---: |
| Bahrain | 32.499 / 32.173 s | 33.013 / 32.476 s | 33.724 / 33.112 s | 0.846 / 0.368 s |
| Kanada | 30.193 / 30.127 s | 30.721 / 30.462 s | 31.701 / 30.979 s | 0.557 / 0.395 s |
| Russland | 38.281 / 38.063 s | 38.851 / 38.467 s | 39.688 / 38.918 s | 0.413 / 0.235 s |
| Korea | 34.565 / 34.396 s | 35.032 / 34.696 s | 36.297 / 35.953 s | 1.042 / 0.929 s |
| Frankreich | 36.533 / 36.005 s | 36.944 / 36.340 s | 38.058 / 37.952 s | 1.000 / 0.956 s |
| Japan | 39.888 / 39.596 s | 40.394 / 39.967 s | 41.246 / 41.563 s | 0.789 / 0.665 s |
| England | 28.097 / 27.671 s | 28.496 / 27.925 s | 29.509 / 28.936 s | 0.998 / 0.654 s |
| Italien | 30.935 / 30.692 s | 31.349 / 30.986 s | 32.472 / 32.312 s | 0.765 / 0.536 s |

Diese Tabelle verwendet die zwölf tatsächlichen Gegner. Die erste Rennrunde ist für den reinen Rundenpace-/SD-Vergleich ausgeschlossen; vollständige gültige Runden bleiben in den Rohdaten erhalten. Im Verkehr enthält die Streuung auch Zweikämpfe und Kontakte.

| Strecke | P1–P5 vorher / nachher | P1–P13 vorher / nachher | Allein ab Runde 4 vorher / nachher | Überholen vorher / nachher | Kontakte vorher / nachher |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bahrain | 9.850 / 7.639 s | 25.247 / 16.261 s | 89.9 % / 33.0 % | 28.250 / 12.750 | 245.250 / 125.750 |
| Kanada | 7.891 / 4.704 s | 18.642 / 10.805 s | 59.9 % / 17.4 % | 32.250 / 40.000 | 333.250 / 133.250 |
| Russland | 6.307 / 5.122 s | 15.023 / 9.989 s | 56.1 % / 18.1 % | 34.250 / 15.250 | 122.000 / 29.250 |
| Korea | 9.184 / 6.637 s | 23.994 / 18.084 s | 84.1 % / 69.8 % | 28.250 / 19.500 | 268.500 / 106.000 |
| Frankreich | 7.378 / 8.212 s | 20.932 / 19.686 s | 90.8 % / 59.2 % | 19.250 / 29.750 | 209.500 / 152.750 |
| Japan | 7.402 / 7.553 s | 20.303 / 16.497 s | 97.7 % / 60.7 % | 8.500 / 25.750 | 228.750 / 101.000 |
| England | 9.745 / 6.670 s | 22.538 / 17.175 s | 83.1 % / 55.5 % | 20.000 / 18.000 | 299.750 / 100.000 |
| Italien | 7.808 / 7.552 s | 18.245 / 14.322 s | 60.8 % / 29.6 % | 34.000 / 36.500 | 348.250 / 120.000 |

Werte je Strecke sind Mittel der vier unveränderten Bedingungen; Überholen/Kontakte daher mittlere Anzahlen, keine gerundeten erfundenen Rennen.

![Feldabstände](racing-balance-v3/field-gaps.svg)

### Rennen im Detail: Zweikämpfe, Rangfolge und Qualität

| Kennzahl | Vorher | Nachher |
| --- | ---: | ---: |
| Mittlerer P1–P13-Zielabstand | 20.616 | 15.352 |
| Mittlerer finaler Nachbarabstand | 1.424 | 1.159 |
| Live-Nachbarmedian bei vollständigem Feld | 0.956 | 0.534 |
| Später Live-Nachbarmedian | 1.281 | 0.926 |
| Alleinanteil je Lauf | 47.8 % | 24.1 % |
| Alleinanteil ab Runde 4 | 77.8 % | 42.9 % |
| Spätes Nahfahren innerhalb 10 m | 8.7 % | 27.2 % |
| Späte Angriffsabsicht | 10.8 % | 19.4 % |
| Späte Verteidigungsabsicht | 1.6 % | 5.0 % |
| Qualifying-/Renn-Rangkorrelation | 0.891 | 0.890 |
| Tatsächlich genutzter Windschatten | 5.4 % | 9.9 % |
| Mittlere vorhandene Hilfe | 0.1 % | 0.0 % |

Gesamtzahlen: Überholen **819 → 790**, davon nach zeitlicher Rennhälfte **140 → 264**; Kontaktanfänge **8221 → 3472**. Mehr späte Kämpfe bedeutet hier keine höhere Gesamtzahl erfolgreicher Überholungen. Angriffs-/Verteidigungsabsichten sind keine automatisch erfolgreichen Manöver.

Alle Gesamtmittel gewichten die 32 Rennen gleich. Innerhalb eines Rennens werden Zeitanteile über aktive Fahrzeugsekunden gewichtet. Frühere PR-58-Gesamtraten waren teilweise über alle Fahrzeugsekunden gewichtet; die Rohdaten sind nachweislich unverändert. Fehlende Passagezeiten bleiben fehlend. „Allein“ zählt wie zuvor keinen aktiven Gegner innerhalb 30 m auf derselben Ebene; nahe Überrundete zählen zur räumlichen Nähe, aber nicht zu erfolgreichen Paarüberholungen.

| Qualitätsgrenze | Vorher | Nachher |
| --- | ---: | ---: |
| Offroad-Samples bei 30 Hz | 117 | 3885 |
| Anteil an aktiven Fahrzeug-Snapshots | 0.0 % | 0.2 % |
| Seil-/Wand-Samples bei 30 Hz | 0 | 0 |

**Offroad nimmt zu.** Das ist ein offener Präzisionsbefund der weiteren Außen-/Spurwechselwege, kein bewusst erzeugter Unfall. 30-Hz-Samples sind keine vollständige 120-Hz-Ereigniszählung. Native Fahrzeugkontakte werden dagegen bei 120 Hz beobachtet; ihre Anzahl ist keine Aussage über Unfallschwere. Kontakt-Schließgeschwindigkeiten in den Rohdaten sind Messungen vor dem Impuls, keine garantierte Schadens-/Schwereklassifikation.

### Bahrain nach Runde 1/3 und im letzten Drittel

| Seed / Hilfe / Phase | Feldspanne vorher / nachher | Live-Nachbarmedian vorher / nachher |
| --- | ---: | ---: |
| 4171 / aus / lap1 | 259.744 / 143.614 m | 0.469 / 0.399 s |
| 4171 / aus / lap3 | 451.273 / 263.340 m | 1.170 / 0.388 s |
| 4171 / aus / lastThird | 644.836 / 350.600 m | 1.477 / 0.620 s |
| 4171 / an / lap1 | 259.472 / 160.731 m | 0.491 / 0.409 s |
| 4171 / an / lap3 | 478.557 / 264.040 m | 1.140 / 0.350 s |
| 4171 / an / lastThird | 711.635 / 364.563 m | 1.529 / 0.733 s |
| 9011 / aus / lap1 | 227.044 / 144.244 m | 0.320 / 0.269 s |
| 9011 / aus / lap3 | 444.698 / 272.541 m | 1.326 / 0.436 s |
| 9011 / aus / lastThird | 682.065 / 378.304 m | 1.565 / 1.150 s |
| 9011 / an / lap1 | 234.938 / 148.313 m | 0.373 / 0.268 s |
| 9011 / an / lap3 | 455.620 / 269.639 m | 1.255 / 0.324 s |
| 9011 / an / lastThird | 674.103 / 376.798 m | 1.527 / 0.777 s |

Die Feldspanne ist tatsächlicher ununterbrochener Streckenfortschritt in Metern, kein erfundener Zeitabstand. Der Nachbarmedian stammt aus der nächstliegenden echten 2-Sekunden-Passagesample; deren Zeitpunkt und die tatsächlich führenden fünf Fahrer bleiben in `bahrainMilestones` gespeichert. Die letzte Phase beginnt bei zwei Dritteln der Renndistanz.

### Menschliche Referenzen, ausschließlich nachträglicher Vergleich

| Seed / Hilfe | Qualifying: schnellste / Median / langsamste KI | 32,635 s → Platz vorher / nachher | Rennen: schnellste / Median / langsamste KI | 260,773 s → Platz vorher / nachher |
| --- | --- | ---: | --- | ---: |
| 4171 / aus | 32.172 / 32.481 / 32.760 s | P3 / P9 | 258.505 / 268.552 / 273.835 s | P1 / P2 |
| 4171 / an | 32.172 / 32.481 / 32.760 s | P3 / P9 | 258.505 / 268.061 / 274.821 s | P1 / P2 |
| 9011 / aus | 32.175 / 32.470 / 32.759 s | P3 / P10 | 258.421 / 268.050 / 274.022 s | P1 / P3 |
| 9011 / an | 32.175 / 32.470 / 32.759 s | P3 / P10 | 258.421 / 268.717 / 276.221 s | P1 / P3 |

Die zwölf KI-Zeiten ersetzen die KI-gefahrene Spielerreferenz durch die externe menschliche Zeit. Unterschiedlicher Startplatz und Verkehr verhindern eine Prognose der echten nächsten Fahrt. Die entsprechenden vollständigen Vorherwerte stehen in `summary.json`; keine Zeit wird in der Rennengine angepasst.

![Bahrain-Referenzen](racing-balance-v3/bahrain-reference.svg)

### Konstanz im identischen Fahrzeug

Alle 39 Identitäten fahren dasselbe Redwood-V2-Fahrzeug ohne Verkehr/Hilfen, je drei Seeds, ein Qualifying-Versuch und acht komplette Rennrunden. SD ist die mittlere innerhalb eines Rennens gemessene Streuung, nicht die Streuung unterschiedlicher Fahrzeuge.

| Fahrer | Q vorher / nachher | Rennmittel vorher / nachher | Renn-SD vorher / nachher | Schnellste / langsamste neue Runde |
| --- | ---: | ---: | ---: | ---: |
| Marcello Robin · d001 | 33.136 / 32.750 s | 33.183 / 32.684 s | 0.020 / 0.003 s | 32.678 / 32.695 s |
| V. Romi · d002 | 33.221 / 32.735 s | 33.192 / 32.682 s | 0.034 / 0.003 s | 32.672 / 32.686 s |
| Thi Wu · d003 | 33.143 / 32.735 s | 33.318 / 32.688 s | 0.033 / 0.044 s | 32.598 / 32.779 s |
| Alvaro Savic · d004 | 33.031 / 32.724 s | 33.176 / 32.680 s | 0.028 / 0.005 s | 32.670 / 32.688 s |
| M. Callivaro · d005 | 33.261 / 32.735 s | 33.134 / 32.683 s | 0.026 / 0.043 s | 32.598 / 32.763 s |
| Malik Salvaro · d006 | 33.137 / 32.746 s | 33.149 / 32.678 s | 0.027 / 0.005 s | 32.669 / 32.687 s |
| R. Dénes · d007 | 33.343 / 32.754 s | 33.576 / 32.795 s | 0.058 / 0.107 s | 32.625 / 32.951 s |
| N. O'Conner · d008 | 33.267 / 32.743 s | 33.221 / 32.683 s | 0.033 / 0.009 s | 32.625 / 32.694 s |
| N. Miguel · d009 | 33.299 / 32.732 s | 33.510 / 32.743 s | 0.038 / 0.127 s | 32.575 / 32.953 s |
| Dylon Hutton · d010 | 33.380 / 32.741 s | 33.382 / 32.701 s | 0.037 / 0.094 s | 32.581 / 32.945 s |
| A. Parelli · d011 | 33.450 / 32.787 s | 33.554 / 32.726 s | 0.045 / 0.059 s | 32.653 / 32.860 s |
| S. Colbe · d012 | 33.495 / 32.747 s | 33.770 / 32.867 s | 0.074 / 0.121 s | 32.621 / 33.086 s |
| Dukuzuremyi · d013 | 33.237 / 32.738 s | 33.456 / 32.701 s | 0.026 / 0.037 s | 32.637 / 32.800 s |
| Y. Francais · d014 | 33.346 / 32.744 s | 33.327 / 32.694 s | 0.024 / 0.004 s | 32.686 / 32.702 s |
| F. Aristi · d015 | 33.462 / 32.763 s | 33.718 / 32.897 s | 0.055 / 0.110 s | 32.662 / 33.053 s |
| S. Evans · d016 | 33.353 / 32.771 s | 33.361 / 32.685 s | 0.026 / 0.074 s | 32.590 / 32.889 s |
| L. Anderson · d017 | 33.336 / 32.767 s | 33.654 / 32.835 s | 0.039 / 0.088 s | 32.654 / 33.050 s |
| G. A. Montoya · d018 | 33.335 / 32.753 s | 33.423 / 32.693 s | 0.029 / 0.040 s | 32.611 / 32.785 s |
| Valentino · d019 | 33.419 / 32.780 s | 33.416 / 32.694 s | 0.036 / 0.091 s | 32.545 / 32.919 s |
| Di Luccio · d020 | 33.340 / 32.740 s | 33.454 / 32.727 s | 0.024 / 0.016 s | 32.672 / 32.746 s |
| Li Young · d021 | 33.253 / 32.736 s | 33.359 / 32.680 s | 0.032 / 0.058 s | 32.580 / 32.816 s |
| Bezetti · d022 | 33.432 / 32.741 s | 33.521 / 32.751 s | 0.030 / 0.026 s | 32.705 / 32.779 s |
| Janssen · d023 | 33.345 / 32.735 s | 33.352 / 32.688 s | 0.030 / 0.026 s | 32.632 / 32.755 s |
| H. Mokahashi · d024 | 33.259 / 32.759 s | 33.497 / 32.745 s | 0.027 / 0.020 s | 32.685 / 32.763 s |
| Kuno · d025 | 33.227 / 32.714 s | 33.133 / 32.675 s | 0.021 / 0.006 s | 32.665 / 32.687 s |
| Solim · d026 | 33.234 / 32.757 s | 33.149 / 32.679 s | 0.030 / 0.020 s | 32.615 / 32.752 s |
| Zacharias · d027 | 33.185 / 32.734 s | 33.269 / 32.682 s | 0.028 / 0.035 s | 32.608 / 32.766 s |
| Elfinso · d028 | 33.042 / 32.729 s | 33.078 / 32.670 s | 0.025 / 0.005 s | 32.662 / 32.683 s |
| Sven N. · d029 | 33.339 / 32.754 s | 33.314 / 32.694 s | 0.027 / 0.004 s | 32.685 / 32.702 s |
| E. Pastelli · d030 | 33.339 / 32.743 s | 33.370 / 32.674 s | 0.026 / 0.044 s | 32.589 / 32.787 s |
| Felix N. · d031 | 33.150 / 32.737 s | 33.254 / 32.760 s | 0.045 / 0.092 s | 32.603 / 32.910 s |
| Budi · d032 | 33.268 / 32.722 s | 33.366 / 32.687 s | 0.027 / 0.033 s | 32.603 / 32.781 s |
| Kolwero · d033 | 33.311 / 32.765 s | 33.219 / 32.688 s | 0.023 / 0.026 s | 32.623 / 32.775 s |
| Z. H. Kung · d034 | 33.352 / 32.779 s | 33.373 / 32.710 s | 0.038 / 0.092 s | 32.548 / 32.879 s |
| D. Kluszic · d035 | 33.534 / 32.763 s | 33.807 / 32.908 s | 0.077 / 0.177 s | 32.667 / 33.321 s |
| Levio · d036 | 33.349 / 32.765 s | 33.356 / 32.689 s | 0.023 / 0.022 s | 32.628 / 32.763 s |
| Josuah · d037 | 33.372 / 32.775 s | 33.562 / 32.699 s | 0.043 / 0.057 s | 32.556 / 32.841 s |
| P. d. Grosso · d038 | 33.216 / 32.759 s | 33.381 / 32.719 s | 0.038 / 0.107 s | 32.564 / 32.950 s |
| Mika Hartmann · campaign-veteran-001 | 33.472 / 32.821 s | 33.468 / 32.746 s | 0.025 / 0.019 s | 32.680 / 32.762 s |

### Isolierte Konstanz und Fehlerpuls-Ablation

Nur Kluszics Konstanz wird in temporären Datenkopien geändert; alle übrigen Attribute und die Fahrzeugphysik bleiben identisch. Produktivwerte werden nicht überschrieben.

| Konstanz | Rennmittel | SD | Schnellste / langsamste Runde | Mittlerer Linienabstand | Angewendete Fehlerpulse über 24 Runden |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 32.755 s | 0.037 s | 32.694 / 32.836 s | 0.669 WU | 0 |
| 90 | 32.751 s | 0.037 s | 32.693 / 32.850 s | 0.667 WU | 1 |
| 65 | 32.820 s | 0.120 s | 32.610 / 33.028 s | 0.681 WU | 2 |
| 42 | 32.908 s | 0.177 s | 32.667 / 33.321 s | 0.685 WU | 5 |

Fehlerpuls-Abschaltung, gleiche übrige Entscheidungen/Seeds, tatsächliche Differenz über acht Runden:

- Seed 4171: -0.064 s (aktiv 263.111 s, ohne Pulse 263.175 s).
- Seed 9011: 0.001 s (aktiv 263.481 s, ohne Pulse 263.480 s).
- Seed 24017: 0.068 s (aktiv 263.209 s, ohne Pulse 263.141 s).

Diese Differenzen entstehen aus geänderten Fahrbefehlen und Folgetrajektorien; sie werden nie als Strafe auf die Uhr addiert. **Negative Werte bedeuten eine tatsächlich schnellere Fahrt mit Puls.** Das Teilmodell verursacht derzeit nur kleine gemischte Effekte und ist noch kein zuverlässig kalibriertes Fehlerverlustmodell. Die spürbare Rundenstreuung stammt überwiegend aus der symmetrischen Brems-/Kurvenausführung. Die geometrische Korrekturepisoden-Zählung ist nur ein Linienindikator: normale enge Kurven können ebenfalls über den Schwellen liegen. Sie ist keine Unfall- oder Fehlerzählung. Vollständige Werte und Kurvengeschwindigkeiten liegen in den Rohdaten.

![Konstanz](racing-balance-v3/consistency.svg)

### Benachbarte Schwierigkeiten

| Schwierigkeit / Seed | KI-Q-Median vorher / nachher | KI-Rennmedian vorher / nachher | P1–P13 vorher / nachher | Kontakte vorher / nachher |
| --- | ---: | ---: | ---: | ---: |
| beginner / 4171 | 34.939 / 34.287 s | 288.970 / 281.391 s | 24.279 / 18.544 s | 119 / 44 |
| normal / 4171 | 34.055 / 33.562 s | 281.673 / 275.988 s | 23.389 / 16.763 s | 209 / 100 |
| normal / 9011 | 34.086 / 33.554 s | 281.563 / 275.498 s | 23.430 / 17.202 s | 124 / 49 |
| hard / 4171 | 33.433 / 32.853 s | 276.160 / 270.034 s | 21.862 / 16.272 s | 210 / 63 |
| hard / 9011 | 33.453 / 32.845 s | 276.444 / 270.417 s | 24.806 / 15.098 s | 191 / 38 |

Vollständige native Startlisten, Ergebnisse, Rundenzeiten, Positionswechsel, Überholereignisse, Kontakte, Abstände nach Führungsrunde 1/3, spätes Nahfahren, Windschatten- und Hilfenutzung: [summary.json](racing-balance-v3/summary.json), [Baseline](racing-balance-v3/before.json.gz), [V5](racing-balance-v3/after.json.gz), [isoliert vorher](racing-balance-v3/solo-before.json.gz), [isoliert nachher](racing-balance-v3/solo-after.json.gz), [Kontrollfahrten](racing-balance-v3/controls.json.gz), [Nachbarstufen](racing-balance-v3/neighbors.json.gz), [unveränderte Technik](racing-balance-v3/technical.json.gz). Gzip enthält verlustfreies JSON.

<!-- END MEASUREMENTS -->

## Grenzen und Abnahme

Die Kalibrierung ist teilweise erreicht. Die menschliche Qualifying-Referenz
entspricht nun hypothetisch P9/P10 statt P3. Die Rennreferenz entspricht jedoch
weiterhin P2/P3 statt der gewünschten P8–P10. Das ist ein offenes Balancing-Ziel,
kein nachgewiesenes physikalisches Unvermögen. Tatsächlicher menschlicher
Startplatz und Verkehr verändern den Vergleich zusätzlich.

Bahrains P1–P5-Abstand sinkt im Mittel auf 7,639 s und liegt damit weiterhin
über „wenigen Sekunden“. Die Rangkorrelation Qualifying/Rennen steigt dort
von 0,802 auf 0,905: größere Ergebnisvielfalt ist nicht nachgewiesen. Viele
aktuelle Gegner besitzen bereits hohe Konstanz; die niedrigen Redwood-Werte
werden im kontrollierten gleichen Auto deutlich sichtbarer als im Gesamtfeld.
Die Profile werden nicht neu ausgewürfelt.

Die Gesamtzahl abgeschlossener Überholmanöver fällt (819 auf 790), während
Überholungen nach halber Renndistanz von 140 auf 264 steigen. Mehr Dichte
bedeutet also nicht automatisch mehr erfolgreiche Überholungen. Kontakte
sinken deutlich; dennoch steigen die 30-Hz-Offroad-Samples von 117 auf 3885
über alle 32 Läufe. Dies betrifft mehrere Gegner und ist eine verbleibende
Linienpräzisionsverschlechterung. Alle 13 Teilnehmer beenden sämtliche Läufe;
null erfasste Seil-Samples beweisen keine vollständige Kontaktfreiheit zwischen
Samples. Ein künftiger Präzisionsauftrag sollte diese offenen Befunde gezielt
prüfen, ohne heimliche Fahrzeugboni oder neue Aufholmechaniken einzuführen.

Die Fehlerpuls-Ablation zeigt schwache und gemischte Zeitwirkungen. Die größere
Konstanzstreuung ist messbar, aber kein garantierter Zeitverlust je Fehlerpuls.
Es werden keine Strafen nachträglich addiert. Bei niedrigem C bleibt auch nach
Beseitigung der Vollgas-Asymmetrie ein realer mittlerer Verlust; eine perfekte
Gleichheit persönlicher Mittelwerte wird nicht behauptet.

## Reproduktion und Prüfbelege

Unveränderte Laufzeitquellen: Baseline `1760fc07d0ce5d4e480fbdbe662aaf92e3063d45`,
V4 `3046a6c0278631079bb4b501ac00d1bd783f25a3`, finale V5
`bb82d4fdb0df152075f18aafca19108ae612b8d9`. Keine dieser Quellen nachträglich
für Messungen verändern. Die Git-Commits müssen für die native Reproduktion
erhalten bleiben (beim Merge die Feature-Commits erhalten).

Beispiel für die Hauptmatrix (separate unveränderte Checkouts, jeweils alle
acht Strecken; Messwerkzeuge schreiben keine Spielzustände in Produktionsslots):

```sh
node scripts/measure-racing-balance.js --root=/tmp/pr58 --driving-version=3 --seeds=4171,9011 --conditions=natural,campaign --output=/tmp/before.json
node scripts/measure-racing-balance.js --root=/tmp/final-v5 --driving-version=5 --source-commit=bb82d4fdb0df152075f18aafca19108ae612b8d9 --seeds=4171,9011 --conditions=natural,campaign --output=/tmp/after.json
node scripts/measure-racing-consistency.js --root=/tmp/final-v5 --driving-version=5 --seeds=4171,9011,24017 --output=/tmp/solo.json
node scripts/build-racing-balance-report.js
python scripts/plot-racing-balance.py
```

Der Reportgenerator liest standardmäßig die im Werkzeug genannten aufgeteilten
`/tmp/cgp-racing-v3-*`-Dateien. Pfade lassen sich über seine Optionen anpassen;
die veröffentlichten Gzip-JSON-Dateien bewahren sämtliche fertigen Messungen.
Native Fixtures werden zusätzlich erzeugt und niemals über alte geschrieben:
`node scripts/capture-racing-v3-reference.js --source-root=/tmp/final-v5 --source-commit=bb82d4fdb0df152075f18aafca19108ae612b8d9`.

Lokale Prüfungen: 28 Kern-/Versions-/Attributtests; anschließend 11 native
Referenz-/Messdatentests; vier Browserfälle mit tatsächlichem Qualifying,
Neuladen, Rennen und Archiv beziehungsweise altem V1/KI3-Spielstand. Die
Browserfälle verwenden Anfänger und eine verkürzte Testrenndistanz in einer
temporären Testkopie. Sie ersetzen nicht die Expert-Standardrennen der Messmatrix.
Die bestehenden Touch-Tests prüfen 320/375/390/430 Pixel sowie Querformat.
Ein physischer iPhone-/Safari-Test ist hier nicht verfügbar.

Tatsächliche Browser-Screenshots der funktionalen V5-Wochenendprüfung:

![Desktop, funktionaler Rennen-/Archivtest](racing-balance-v3/screenshots/desktop-v5-result.png)
![Chromium-Mobilformat, funktionaler Rennen-/Archivtest](racing-balance-v3/screenshots/mobile-v5-result.png)
