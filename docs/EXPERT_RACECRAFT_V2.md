# Experte im Dreirundenrennen

Der gemeldete menschliche Run erreichte P1, P1, P3 und P1 aus ungefähr dem Mittelfeld. Genaue Startplätze, Fahrer und Build fehlen. Der Vergleich untersucht mögliche Ursachen. Die historische Acht-Runden-Referenz aus PR 60 bleibt getrennt.

## Diagnose

* **A · freie Fahrt.** Bahrain, Seed 42, Runde 2, Mittel der zwölf Gegner. Der alte Planer fährt isoliert 32,43 s, im Feld nach dem Qualifying 33,55 s. Das Mittel der Qualifying-Zeiten beider Seeds liegt bei 32,48 s. Es gibt keinen Beleg für einen allgemeinen Motornachteil.
* **B · Verkehr.** Mit dem neuen Planer sind es 32,38 und 33,29 s. Der Anteil der KI-Befehle mit Grund `traffic` sinkt im Feld von 8,81 auf 7,09 %. Das alte Modell wechselte auch ohne konkreten Geschwindigkeitsüberschuss die Spur und korrigierte stark beim Zusammenlaufen zweier Linien. Die isolierte Kontrolle entfernt auch Zweikampf- und Kontaktwirkungen. Sie misst keinen einzelnen Parameter.
* **C · Duelle.** Zwei zusätzliche Starts auf P6 in Bahrain. Die fest registrierten Angriffe gegen Redwood sinken von 38 auf 22, die defensiven Spurentscheidungen von 3 auf 1. Die vollendeten Überholmanöver gegen Redwood steigen dabei von 2 auf 5. Der Spieler endet auf P9/P10 statt P7/P8. Über alle 16 Qualifying-Starts sinken Überholmanöver gegen Redwood von 24 auf 19. Die verbesserte Ausbeute im direkten Versuch gilt also nicht für jede Situation.
* **D · Start.** Bahrain, Seed 42, P7 nach fünf Sekunden früher P6, jetzt P7. Aus P13 früher P12, jetzt P13. Aus P1 beide P2. Nach absichtlichem Warten von 1,2 s aus P7 beide P10, im Ziel P13 bzw. P11. Im Hauptversuch über acht Kurse gewinnt Redwood bis zum ersten Rundendurchgang des Führenden im Mittel 0,06 bzw. −0,31 Plätze. Eine allgemeine Startschwäche im Ausmaß des menschlichen Berichts lässt sich nicht reproduzieren. Bei nur drei Runden macht ein Startverlust bereits einen großen Anteil der verfügbaren Aufholzeit aus.
* **E · Entwicklung.** Bahrain enthält keine Event- oder Werkstattboni. Mit Seed 42 endet Redwood dort aus P8 in beiden Versionen auf P11, mit Seed 4171 aus P10 früher auf P13 und jetzt P11. Ohne Aufholhilfe lautet das Ergebnis bei Seed 42 P7 → P10, ohne Windschatten P7 → P9. Beide Systeme bleiben unverändert. Kontrollzeiten für Items stehen unten.
* **F · Fahrgrenzen.** Mensch und KI behalten dasselbe Fahrzeugmodell. Bahrain, Seed 42, im Verkehr steigen die mittleren KI-Geschwindigkeiten vor/in/nach Kurven von 100,75/91,59/95,86 auf 101,69/93,18/96,34 in Simulationseinheiten pro Sekunde. Eingangsbremsbefehl 0,08 → 0,12, Gas am Ausgang 0,89 → 0,90, mittlerer Abstand zur geplanten Linie am Ausgang 2,96 → 2,67. Stichproben alle 0,2 s nach lokaler Richtungsänderung. Das ist keine Messung des maximal möglichen menschlichen Tempos.

## Modell und Spielstände

Neue Kampagnenwochenenden auf Experte speichern `driving.version=5` mit zusätzlicher Planerversion `driving.racecraft=2`. Ohne Zusatz gilt der veröffentlichte Plan. Qualifying, leichtere Stufen und bereits laufende Wochenenden behalten ihren Plan. Die Kennung ist Teil des Checkpoints und des separaten Plancaches. Fahrer, Startfähigkeiten aus PR 76, Fahrzeug-V2, Teamfähigkeiten und RunProgression V1 sind unverändert. Die vier Gegnerstufen hängen nur am Rennknoten.

Der Planer reduziert die Bremsreserve um eine Streckeneinheit, erhöht das Vertrauen in den Bremspunkt von 0,80 auf 0,83 und nutzt beim Überholen mindestens die eigene Kurvenplanung. Lenkvorhalt mindestens 1,25. Individuelle Bremspunktstreuung bleibt zu 60 %, die Abweichung der Kurvenwahl vom individuellen Tempo zu 65 % erhalten. Manöverbindung 80 %. Bei großem Geschwindigkeitsunterschied baut die KI den Überschuss vor dem Sicherheitsabstand ab. Bei gleichmäßigem Tempo kann sie dichter folgen. Zum Verteidigen prüft sie einen weiteren Bereich (52 statt 40 vor Fahrergewichtung), eine erkennbare Kurve, die tatsächliche Innenlinie und freien Raum. Die bestehende Sperre gegen wiederholtes Blockieren bleibt. Neben einem Gegner wird das Lenkziel um höchstens vier Einheiten korrigiert. Alle Änderungen wirken über Gas, Bremse und Lenkung.

## Messwerte

Mittel beider Seeds in Sekunden, bisher → neu. Q ist das unveränderte KI-Qualifying, Feld das Mittel der zwölf KI-Zielzeiten. Die Hürde ist die tatsächlich gefahrene Zeit für die erforderliche Position. Kontakte zählen neu begonnene Berührungen je Fahrzeugpaar, auch erneutes Berühren nach Trennung.

| Kurs | Q | Feld | Hürde | P1–P5 | P1–P13 | Kontakte |
|---|---:|---:|---:|---:|---:|---:|
| bahrain | 32.48 | 103.03 → 102.32 | P10 105.13 → 103.69 | 3.84 → 3.18 | 7.57 → 7.24 | 114.50 → 61.00 |
| canada | 30.19 | 95.52 → 94.77 | P8 96.54 → 95.10 | 3.41 → 1.09 | 7.42 → 5.20 | 105.50 → 65.00 |
| korea | 34.51 | 112.85 → 110.99 | P8 114.49 → 112.31 | 5.73 → 3.24 | 11.32 → 8.30 | 103.50 → 93.00 |
| france | 35.39 | 115.55 → 114.52 | P5 114.62 → 114.17 | 6.49 → 5.91 | 13.01 → 10.62 | 134.00 → 148.00 |
| england | 27.22 | 88.55 → 88.42 | P5 87.75 → 88.33 | 4.35 → 3.59 | 9.78 → 7.21 | 76.00 → 69.00 |
| russia | 37.60 | 116.76 → 115.67 | P5 116.35 → 115.18 | 3.37 → 1.87 | 7.13 → 5.57 | 30.50 → 29.00 |
| italy | 30.27 | 96.66 → 95.74 | P1 92.98 → 92.50 | 3.03 → 2.95 | 6.97 → 5.94 | 75.50 → 85.50 |
| japan | 39.02 | 126.31 → 125.00 | P1 119.91 → 119.93 | 5.88 → 5.23 | 11.54 → 8.96 | 110.00 → 83.00 |

Die mittlere Gegnerzeit fällt von 106,90 auf 105,93 s, die mittlere Siegerzeit steigt von 101,77 auf 102,14 s. P10 ist in allen 16 Paaren schneller, die tatsächliche Hürde in England und Japan im Mittel langsamer. Der Zeitanteil ohne anderes aktives Auto im Umkreis von 30 m entlang der Strecke auf ähnlicher Höhe fällt von 8,51 auf 4,32 %. Die Kontakte in Bahrain sinken von 229 auf 122. In Frankreich und Italien nehmen sie zu. Die Summe der KI-Stichproben abseits der Straße steigt im Schnitt je Rennen von 66 auf 91 bei 30 Hz. Das sind Beobachtungen mehrerer Fahrzeuge und keine 91 einzelnen Ausritte. Hier bleibt Spielraum für weitere Abstimmung.

Bahrain, Seed 42, zweite Runde in Wegdritteln (30-Hz-Abtastung, Sekunden). Redwood 11,27 / 10,87 / 12,27 → 11,13 / 11,17 / 11,70. Gegner t01 10,73 / 10,77 / 11,70 → 11,20 / 10,90 / 11,30.

### Kontrollfahrten

Spielerzeit mit festem Seed 42. Je Zelle ohne Werkstatt und Items / nur Werkstatt / Werkstatt und Events. Die Startfähigkeit ist immer aktiv.

| Kurs | bisher | neu |
|---|---|---|
| Kanada | 98,75 / 98,96 / 98,52 | 97,71 / 97,95 / 98,07 |
| England | 92,60 / 92,69 / 92,61 | 92,26 / 91,90 / 92,04 |
| Japan | 131,34 / 130,93 / 131,67 | 131,28 / 129,25 / 129,07 |

Im Feld können bereits kleine Tempoänderungen andere Zweikämpfe auslösen. Diese Daten belegen keinen systematisch zu starken Item-Bonus. Im separaten Eingabereplay startet Redwood auf P13 und wartet 5 s in Kanada bzw. 12 s in Korea, ohne Aufholhilfe und Windschatten. In ersten Versuchen mit geringerem Abstand führten abweichende Begegnungen in Korea zum Abbruch des starren Replays. Die getrennte Fahrt isoliert identische Eingaben und prüft keinen Nahkampf. Kanada 99,623 s in beiden Versionen, KI-Mittel 94,95 → 94,40. Korea 118,961 s in beiden Versionen, KI-Mittel 112,07 → 110,57.

### Reproduktion

Grundlage ist main nach PR 76 mit den sechs aktiven Startfähigkeiten. Vergleich 1 verwendet den bisherigen Fahrplan V5 ohne Zusatz, 2 den neuen Rennplan. Die Hauptläufe verwenden den ersten tatsächlich angebotenen Startbonus (42 Technikblick, 4171 Teamgeist), Redwood d012, die erste echte Eventoption je Knoten und pro vorheriger Stufe 0,75 % Werkstattbeschleunigung. Separate Stufenversuche mit den Pfaden A/B, AC/AD/BE und ACF/BEG, keine nachträglichen Platzierungen. Der Testpilot steuert das Spielerauto mit demselben alten Expertenregler ohne Gegnerprogression. Identische Eingabefolgen sind nur beim Replay garantiert. Native Schritte mit 120 Hz, Befehle mit 30 Hz.

```sh
for v in 1 2; do
  node scripts/measure-expert.js "$v"
  node scripts/measure-expert.js "$v" bahrain 42 front,mid,back,loss,solo,nohelp,nowake
  node scripts/measure-expert.js "$v" bahrain 42,4171 duel
  node scripts/measure-expert.js "$v" canada,korea 42 replay
  node scripts/measure-expert.js "$v" canada,england,japan 42 bare,noitems
done
node scripts/report-expert.js
```

[66 Einzelmessungen als komprimiertes JSON](expert-v2/races.json.gz). Jeweils Startliste über Qualifying oder feste Startposition, Reihenfolge nach fünf Sekunden und je Führungsrunde, Zieleinläufe, Zeiten an Streckendritteln, Bremspunkte, Runden, Verkehr und Überholungen nach acht Sekunden mit vollständigem Vorbeifahren. Nur die Duellläufe protokollieren konkrete Ziele bei Beginn des Manövers. Das Feld `defenders` zeigt lediglich räumliche Nähe. Zwei Seeds und der automatisierte Fahrer ersetzen keine menschliche Testfahrt. Die P10-Chance eines guten Menschen und die Seltenheit eines Sieges bleiben im Spiel zu prüfen.
