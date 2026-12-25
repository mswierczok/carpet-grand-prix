# Expert Racecraft V3

## Menschlicher Test auf V2

Redwood GP, S. Colbe, Schwierigkeit Experte. Der Spieler meldet viele Positionsgewinne in Runde eins und weitere Aufholmanöver im späteren Rennen.

| Kurs | Qualifying | Ergebnis | Rückstand | Ziel |
|---|---|---|---|---|
| Bahrain | 32,962 s · P13 | P6 (+7) | 3,073 s | P10 |
| Korea | 35,878 s · P13 | P5 (+8) | 4,931 s | P8 |
| Russland | 37,101 s · P1 | P1 | Sieger | P5 |
| Japan | 41,534 s · P13 | P3 (+10) | 1,131 s | P1, ausgeschieden |

Für diesen Run liegen weder die einzelnen Eingaben und Überholzeitpunkte noch Seed und vollständiger Build vor. Die folgenden Analysen untersuchen Mechanismen, die einen Teil des Effekts erklären können. Die genauen Ursachen der 25 gewonnenen Plätze bleiben offen.

## Diagnose und Entscheidungen

**Anfahren und erste Kurve.** Das Feld startet in zwei um zwölf Einheiten versetzten Spuren mit 16 Einheiten Reihenabstand. Bei identischer Anfangsgeschwindigkeit braucht es keinen zusätzlichen Motorbonus. Im Bahrain-Versuch ab P13 mit Seed 42 gibt V2 in der ersten Kurve wegen Verkehr Bremsbefehle, obwohl ein anderes Fahrzeug seitlich versetzt ist. Der alte Regler prüft die Belegung der aktuellen Spur und der Sollspur am Fahrzeug. Das Auto lenkt aber auf einen bis zu 35 Einheiten weiter vorne liegenden Punkt. Bei konvergierenden Linien kann der seitliche Korrekturwert für diesen Punkt bereits falsch sein.

V3 prüft für den Lenkbefehl die tatsächliche Lage des vorausliegenden Ziels im lokalen Straßenquerschnitt. Sie reserviert seitlichen Raum bis vier Einheiten vor und hinter voller Fahrzeuglänge. Die Mindesttrennung der Zielspuren steigt von 6,2 auf 6,6 bei fünf Einheiten Fahrzeugbreite. Der Korrekturweg bleibt auf vier Einheiten begrenzt. Ein seitlich überlappendes Fahrzeug entfällt als Längsblocker nur bei ausreichender aktueller Trennung (mindestens 6,5 und winkelabhängig mehr) und verbleibendem Abstand auf derselben Seite der korrigierten Linie (6,2). Hindernisumfahrung, Randvorschau und die reguläre Bremsreserve hinter einem echten Vordermann bleiben erhalten. So kann auch die äußere Spur am Kurvenausgang weiter beschleunigen. Ein Versuch mit pauschal größerem Folgeabstand erzeugte in den ersten Bahrain-Stichproben mehr Berührungen und wurde verworfen.

**Verteidigung.** V2 prüfte den ersten schnelleren Verfolger in Listenreihenfolge, nur bei freier Ideallinie, ohne vorausfahrendes Auto im Suchbereich, bei abgelaufener Haltezeit und ausreichender Kurve. In V3 bleibt die Erkennungsweite bei 52. Die KI priorisiert das Verhältnis von Überschuss zu verbleibendem Raum inklusive seitlichem Abstand. Sie verlangt mehr als acht Einheiten Abstand zwischen den Karosserien und mindestens 0,55 s bis zur möglichen Überlappung. Das Zeitfenster deckt mehrere Lenkreaktionen ab. Der Abstand zum Heck muss zugleich klein genug sein, um bis zur nächsten Kurve relevant zu werden. Die Grundreserve von 14–26 Einheiten und der Horizont von 0,70–1,15 s steigen mit der Defensivstärke.

Die Kurvenvorschau von 55–105 Einheiten orientiert sich am Tempo. Ein Richtungswechsel ab 0,22 rad und geringe eigene Schrägstellung erlauben eine einzelne Innenentscheidung. Bei einer besetzten Nachbarspur, einem direkten Hindernis oder einem unsicheren Wechselkorridor unterbleibt sie. Wer schon innen liegt, kann die Spur verbindlich halten. Eine Sekunde Bindung dient der Kurvendurchfahrt, drei Sekunden Sperre verhindern wiederholtes Reagieren. Die frühere gegnerspezifische Sperre bleibt bestehen. Nach dem Halten entscheidet wieder die freie Strecke über die Rückkehr zur Ideallinie.

**Gegenangriff.** Der Fahrer merkt sich Fahrzeuge, die mehr als eine Wagenlänge hinter ihm waren. Erst nachdem ein solches Auto vollständig vorbeigefahren ist, öffnet sich für diesen Gegner ein Zeitfenster von drei Sekunden. Es endet auch bei mehr als 75 Einheiten Entfernung, erfolgreichem Rücküberholen oder Ausscheiden aus dem aktiven Feld. Die KI wartet auf tatsächlichen Geschwindigkeitsüberschuss. Im erkannten Windschatten bleibt sie zunächst hinter dem Gegner. Zum Ausscheren vergleicht sie die vorhandenen drei Linien anhand der geplanten Fahrzeit über 120 Einheiten. Die teurere Alternative darf je nach Aggressivität höchstens 0,05 s kosten. Der reguläre Spurcheck bleibt Pflicht. Bei fehlender Gelegenheit greift wieder die normale Planung. Diese Logik gilt für alle Gegnerpaare. Präzision und Konstanz wirken weiterhin über die Abweichungen des Fahrermodells V5.

## Version und Kompatibilität

Neue Expertenwochenenden speichern `driving.version=5` mit `racecraft=3`. V2 bleibt über `racecraft=2` mit demselben Cache-Schlüssel verfügbar. Ohne Zusatz gilt die bisherige Planung. Qualifying reicht keine Racecraft-Kennung an den Regler weiter. Anfänger, Normal und Schwer behalten ihre Profile. Nur im V3-Rennen darf das Fahrergedächtnis den validierten Zustand `duel` mit vorheriger Reihenfolge, Konterziel und Restzeiten enthalten. Das Rennen speichert weder die Messdaten noch neue Leistungsparameter.

Die Referenz `tests/fixtures/expert-v2.json.gz` stammt aus dem unveränderten Laufzeitcode von `a3860ab` (PR 77). Seed 42, Bahrain, d012, erste Startoption, Diagnose aktiv, Vollgas geradeaus. Nach 165 Eingaben einschließlich Countdown folgen ab dem gespeicherten Zustand weitere 90 Schritte à 1/30 s. Der Regressionstest prüft den vollständigen Zustand vor und nach dem Laden. Fahrzeugmodell V2, RunProgression V1, Teamfähigkeiten, Gegenstände und Streckengeometrie bleiben unverändert.

## Kontrollierte Annäherungen

`node scripts/measure-defense.js` setzt reproduzierbare Eingabesituationen auf die reale Bahrain-Geometrie. Je Profil und Version werden 2.520 Annäherungen mit unterschiedlichen Spuren, Abständen, Überschüssen und Streckenpositionen sowie 480 Überlappungen geprüft. Die Sekunden bis zur Überlappung sind die geometrische Prognose zum Entscheidungszeitpunkt bei gleichbleibendem Tempo.

| Fahrerprofil | V2 Wechsel | V3 Wechsel | V3 bewusstes Halten | prognostizierte Zeit V2 → V3 |
|---|---:|---:|---:|---:|
| d014 · Defensive 37 | 460 | 763 | 342 | 3,58 → 4,04 s |
| d023 · Defensive 95 | 544 | 1.033 | 450 | 3,97 → 4,98 s |

Bei bestehender Überlappung gab es null neue Defensiventscheidungen. Die wiederholte identische Abfrage löste keinen zweiten Spurwechsel aus. Das ist eine kontrollierte Prüfung des Reglers. Die Aktivierung im echten Verkehr hängt zusätzlich vom freien Raum ab.

## Versuchsaufbau

```sh
sh scripts/compare-racecraft.sh 2
sh scripts/compare-racecraft.sh 3
node scripts/report-racecraft.js
node scripts/measure-defense.js
npm run build:offline
node scripts/benchmark-racecraft-mobile.js
```

Die V2-Messung lief aus einer Kopie des unveränderten PR-77-Laufzeitcodes. Die Befehle oben reproduzieren sie über den weiterhin verfügbaren V2-Deskriptor. Für getrennte Prozesse können die beiden unabhängigen Gruppen `a` und `b` als zweites Argument angegeben werden. V2 muss die Eingabespuren vor V3 schreiben. Das Startfeld und die Build-Erstellung stammen aus `measure-expert.js`, gemeinsam genutzt über `scripts/lib/expert-grid.js`. Die älteren Werkzeuge für Feld, Gegner- und Rennpace arbeiten mit anderen Referenzmodellen. Ihre Zeiten gehen nicht in diesen Vergleich ein.

* Je 47 native Dreirundenrennen pro Version. Simulationsfrequenz 120 Hz, Steuerung und Beobachtung 30 Hz. Gleiche Startreihenfolge pro Paar, Redwood mit S. Colbe, übrige Autos in Aufstellungsreihenfolge des Kaders. Keine erzwungenen Zieleinläufe. Der Spielerplatz erhält Eingaben eines festen Reglers ohne Racecraft-Zusatz. Er reagiert auf Verkehr und kann deshalb bei gleichem Start unterschiedliche Befehle senden.
* Seeds 42 und 4171 verwenden Technikblick beziehungsweise Teamgeist. Je zuvor absolvierter Stufe die erste tatsächliche Eventoption aus der gespeicherten Ziehung und 0,75 % Werkstattbeschleunigung. Die Testpfade folgen A/B, AC/AD/BE und ACF/BEG. Exakte IDs und tatsächlich aktive Effekte je Messung in den Rohdaten. Service gilt nur für das zugehörige Wochenende. Keine Änderungen an der KI-Entwicklung.
* Hauptvergleich mit 29 Paaren. Bahrain P13, P10 und P7 mit beiden Seeds, P1 zusätzlich mit Seed 42. Kanada/Korea P13 und P7, Frankreich/England/Russland P13, Italien/Japan P13 und P1 mit beiden Seeds.
* 18 zusätzliche Kontrollpaare mit Seed 42. Freie Fahrt auf allen acht Kursen. Bahrain ab P7 mit 1,2 s Verzögerung, ab P13 ohne Aufholhilfe oder ohne Windschatten und einmal mit allen 13 Fahrzeugen unter KI-Steuerung. Dabei steuert ein weiterer Expertenregler den technisch erforderlichen Spielersitz. In Stufe 3 entfallen separat die Items bei gleicher Werkstatt. Für Bahrain, Korea und Japan kommen Eingabereplays hinzu.

[Rohdaten](expert-v3/samples.json.gz) · [Einzelwerte als CSV](expert-v3/summary.csv)

### Auswertung

* `points` enthält pro Auto Position, Gewinn gegenüber dem Startplatz, Fortschritt, Tempo, Abstand zum unmittelbar Vorausfahrenden entlang der Strecke (Mitte zu Mitte), tatsächlichen Querversatz und logische Zielspur, Gas, Bremse, Manöver und Reglergrund. Das Startsignal zeigt den ruhenden Zustand vor dem ersten Fahrbefehl. Es folgen 2 und 5 s, Ein- und Ausgang der ersten Kurve, Sektor 1 sowie Runde 1 und 2 beim Durchgang des Führenden. Zieleinträge stammen vom jeweils eigenen Zieleinlauf. Für den Testpiloten gibt es keinen KI-Bremsgrund.
* Der Kurveneingang beginnt an der ersten Stelle ab Startlinie mit mindestens 0,18 absolutem Sinus der Richtungsänderung über 30 Einheiten. Ausgang bei Unterschreiten von 0,08 in derselben Richtung. Korea, England und Frankreich beginnen bereits im Bogen. Der erste Sektor verwendet die echte Streckenmarke. Die erste Runde wird getrennt als Zeit jedes Gegners ab Grün bis zur ersten komplett gezählten Runde gemessen. Sie enthält damit den Weg vom Startplatz zur Linie.
* `early` zählt 30-Hz-Befehle mit Grund Verkehr und mehr als 10 % Bremse vor Sekunde fünf. `side` zählt über das ganze Rennen solche Befehle bei weniger als einer Wagenlänge Längsversatz und mehr als 6,5 Einheiten seitlichem Abstand zum Blocker. Das sind Kandidaten für unnötiges Bremsen. Ein drohendes Zusammenlaufen kann Bremsen trotzdem rechtfertigen.
* `passes` zählt erst den Wechsel von einer vollen Wagenlänge Vorsprung zu einer vollen Wagenlänge Rückstand, ohne Überrundungen. Ein Verteidigungsversuch beginnt bei einem neuen Ziel. `holds` ist die Teilmenge mit bewusstem Halten der bisherigen Route. `held` verlangt danach drei Sekunden ohne vollendetes Überholen oder Berührung durch den Angreifer bei noch laufendem Rennen beider. Das sagt nicht, ob der Gegner ohne die Entscheidung überholt hätte.
* Vergleichbare Konter beider Versionen sind beobachtete Angriffsentscheidungen gegen das Fahrzeug, das in den letzten drei Sekunden vollständig vorbeifuhr. Wiederholungen gegen dasselbe Auto innerhalb von drei Sekunden zählen einmal. Erfolg verlangt das vollständige Rücküberholen in höchstens vier Sekunden und in diesem Fenster keinen Kontakt mit diesem Gegner. Ein spontanes Rücküberholen ohne registrierte Angriffsentscheidung zählt nur als Überholmanöver.
* `hits` zählt neu beginnende Kontakte je Paar im 120-Hz-Löser. `episodes` gruppiert erneute Berührungen desselben Paars im Abstand von höchstens 0,5 s. `openingHits` zählt diese Gruppen vor Sekunde fünf. `offroad` zählt Übergänge ins Abseits pro aktivem Fahrzeug bei 30 Hz. Die Kennzahlen zeigen keine Schuld und keine Schwere eines Kontakts an.

## Ergebnisse der 29 Hauptpaare

Jeweils V2 → V3. Zeiten in Sekunden als Mittel je Rennen, Feld für die zwölf KI-Autos, Abstände für das gesamte Ergebnis. Die übrigen Spalten zählen Beobachtungen über alle Läufe der Zeile. Die Spalten Start und Seite folgen den obigen Definitionen für Bremsbefehle. Die Gesamtzeile gewichtet jeden Lauf gleich.

| Kurs | Paare | Runde 1 | Feld | P1–P5 | P1–P13 | Start | Seite | Überholungen | Abwehr | gehalten | Konter | erfolgreich | Kontakte | abseits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Bahrain | 7 | 36.15→36.12 | 102.69→102.35 | 3.85→3.53 | 7.55→7.76 | 1047→504 | 1286→770 | 100→152 | 64→83 | 64→81 | 13→24 | 0→1 | 398→442 | 52→40 |
| Kanada | 4 | 33.22→33.09 | 94.88→94.20 | 2.54→2.51 | 5.81→5.96 | 687→612 | 1090→539 | 140→130 | 53→47 | 53→44 | 16→24 | 2→3 | 305→284 | 17→10 |
| Korea | 4 | 39.21→38.87 | 111.43→110.36 | 4.51→2.78 | 9.40→8.26 | 520→444 | 958→431 | 155→123 | 67→70 | 67→66 | 27→27 | 1→0 | 419→326 | 72→90 |
| Frankreich | 2 | 40.36→39.84 | 114.03→112.12 | 5.33→3.97 | 11.29→10.56 | 364→318 | 482→250 | 74→49 | 32→29 | 30→28 | 16→5 | 0→1 | 232→167 | 23→30 |
| England | 2 | 31.05→30.88 | 87.38→86.51 | 4.29→2.92 | 10.06→8.83 | 326→282 | 355→252 | 47→46 | 31→32 | 31→31 | 9→10 | 0→1 | 106→104 | 11→10 |
| Russland | 2 | 39.80→39.94 | 115.70→115.82 | 1.88→1.70 | 5.59→5.04 | 22→22 | 277→164 | 78→91 | 7→18 | 7→18 | 13→14 | 0→0 | 55→31 | 0→0 |
| Italien | 4 | 33.99→33.46 | 96.35→95.64 | 4.09→3.10 | 7.65→7.16 | 887→779 | 981→510 | 153→166 | 56→48 | 53→45 | 9→21 | 0→0 | 267→265 | 23→24 |
| Japan | 4 | 43.95→43.34 | 125.58→124.18 | 4.72→3.75 | 9.20→8.65 | 582→484 | 1391→771 | 187→158 | 97→38 | 94→38 | 26→20 | 3→1 | 396→434 | 47→13 |
| Gesamt | 29 | 37.14→36.87 | 105.72→104.93 | 3.91→3.12 | 8.10→7.70 | 4435→3445 | 6820→3687 | 934→915 | 407→365 | 399→351 | 129→145 | 6→7 | 2178→2053 | 245→217 |

**Rennpace.** In sieben der acht Streckenmittel sinkt die Zeit der ersten Runde. In Russland steigt sie um 0,14 s. Der Abstand von P1 zu P13 sinkt insgesamt um 0,40 s. Der Testpilot verliert bis zum ersten Führungsdurchgang insgesamt 27 → 34 Plätze, in Runde zwei 13 → 19, in Runde drei 11 → 12. Nach Kurve eins ist seine mittlere Position 9,52 → 9,66 und nach fünf Sekunden 9,38 → 9,59. Der Testpilot reproduziert die menschliche Aufholjagd bereits mit V2 nicht.

**Bahrain.** Am ersten Kurvenausgang steigt das mittlere KI-Tempo von 83,33 auf 98,52 Simulationseinheiten pro Sekunde, nach fünf Sekunden von 104,28 auf 106,97. Am Ende der Runde bleiben davon nur 0,03 s mittlerer Zeitgewinn. Die P10-Zeit ist bei beiden Versionen im Mittel 104,416 s. Der Start ist flüssiger, eine dauerhaft schwierigere P10-Hürde ist hier nicht belegt. Bei Losfahrt aus P13 mit Seed 42 entfallen unter V2 von 4.281 Befehlszeitpunkten mit mindestens einem schnelleren Verfolger nur 1.610 auf eine freie Manöverzeit auf Route null. Als Vergleichsfenster gilt ein Abstand von 18,8 bis 52 Einheiten bei über 2,5 Einheiten Geschwindigkeitsüberschuss. Das sind wiederholte Prüfungen derselben Angriffe. Weitere Sperren können auch diese Chancen ausschließen.

**Duelle.** Die standardisierten Proben zeigen früheres Erkennen. Im offenen Verkehr sinkt die Gesamtzahl aktiver Abwehrentscheidungen von 407 auf 365, davon gegen den Testpiloten von 32 auf 31. Der größte Unterschied liegt in Japan (97 → 38). Von den 365 Entscheidungen sind 17 bewusstes Halten der bisherigen Route. In Bahrain steigt die Zahl der erfolgreichen Verteidigungen von 64 auf 81. Auf allen Kursen zusammen ist eine bessere Abwehrquote nicht belegt. Die Zahl der beobachteten Gegenangriffe steigt, doch sechs gegenüber sieben sauberen Rücküberholungen sind zu wenig für eine belastbare Aussage zur Erfolgswahrscheinlichkeit.

**Sicherheit.** Insgesamt sinken die Kontaktgruppen von 968 auf 868. In den ersten fünf Sekunden steigen sie von 27 auf 36. Mit Spielerbeteiligung sind es über die volle Distanz 420 → 422 neu beginnende Kontakte. In Bahrain steigen die Kontaktgruppen von 175 auf 205, trotz weniger Gruppen am Start (5 → 3). Japan hat ebenfalls mehr Einzelkontakte. In Korea steigt die Zahl der Ausritte. Alle Autos erreichen das Ziel. Weder ein vollständiger Nachweis der Kollisionsfreiheit noch eine Aussage über die Fairness jeder Einzelberührung ist damit möglich.

## Kontrollen

Seed 42, ab P13 im Verkehr und mit isolierten Autos. Die letzte freie KI-Runde und das mittlere isolierte Rennergebnis stimmen in beiden Modellen auf allen acht Kursen überein. Die Differenz zur isolierten Fahrt enthält Startversatz, Windschatten, Aufholhilfe und Kontakte. Sie ist kein reiner Bremsverlust.

| Kurs | Freie letzte Runde, s | Feldzeit im Verkehr minus isolierte Feldzeit, s |
|---|---:|---:|
| Bahrain | 32,39 | 4,04 → 3,59 |
| Kanada | 30,13 | 3,34 → 2,28 |
| Korea | 34,87 | 5,31 → 3,79 |
| Frankreich | 35,42 | 7,10 → 4,08 |
| England | 27,36 | 4,89 → 3,36 |
| Russland | 37,58 | 1,76 → 1,82 |
| Italien | 30,36 | 3,17 → 3,00 |
| Japan | 39,50 | 4,87 → 3,20 |

**Bahrain.** Nach absichtlichem Warten endet der Testpilot auf P10 → P13. Ohne Aufholhilfe und separat ohne Windschatten bleibt er jeweils auf P13. Bei Steuerung aller Autos durch Expertenregler erreicht der Redwood-Platz P13 → P12. Die mittlere Rennzeit der zwölf übrigen Autos steigt dabei von 102,30 auf 102,49 s.

**Items.** V3-Spielerzeiten mit zwei echten Evententscheidungen gegenüber dem Kontrolllauf ohne Items, gleiche Startfähigkeit und Werkstatt. Frankreich 116,83 gegenüber 117,28 s, England 91,28 gegenüber 91,01 s und Russland 119,19 gegenüber 118,93 s. Die Verkehrssituation ändert sich schon mit kleinen Leistungsunterschieden. Eine zwingende Abhängigkeit von Items ist hier nicht belegt.

**Eingabespuren.** Für die ersten fünf Sekunden ab Grün werden die V2-Befehle unverändert in V3 abgespielt. Danach regelt der Testpilot wieder anhand des tatsächlichen Verkehrs. Die Eingaben stammen aus der Simulation. Für den menschlichen Run fehlt eine Aufzeichnung.

* Bahrain und Japan zeigen nach fünf Sekunden jeweils identischen Spielerfortschritt (170,66 und 203,19 Streckeneinheiten) ohne Spielerkontakte. Am Ende erreicht der Pilot in Bahrain P12 → P13, in Japan P13 → P13.
* Korea zeigt bei gleichen Eingaben P10 → P13 nach fünf Sekunden, 251,81 → 127,56 Streckeneinheiten und null → fünf Spielerkontakte. Im Ziel P13 → P12. Hier beeinflussen veränderte Fahrzeugbegegnungen den Verlauf deutlich. Der Platzunterschied kann nicht allein der Linienwahl zugeschrieben werden.

## Menschliche Nachprüfung

Mit S. Colbe und protokolliertem Startbonus in Bahrain mehrere Starts aus P10 bis P13 filmen. Bei Grün, am Kurvenausgang, nach fünf Sekunden und je Runde Platz sowie Kontaktseite notieren. Innen- und Außenangriffe getrennt fahren. In Korea besonders auf Kontaktketten beim Einordnen achten, in Japan auf frühe Verteidigung und Rückangriffe nach einem sauberen Überholen. Für den Vergleich Seed, Eventauswahl, Hilfen und Startplatz festhalten. Die Stichprobe erlaubt keine Schätzung, wie häufig ein Mensch P10 erreicht oder aus P13 aufs Podium fährt.

## Technische Prüfung

46 lokale Vitest-Fälle in acht Dateien bestanden, darunter V2-Referenz, Reload mit V3-Manövern, identisches Qualifying, Fahrerattribute, Schwierigkeit, Progression, Kontakthistorie, Teamfähigkeiten und ältere Modelle. Datenexport und Rennlängen geprüft, Offline-Build erstellt und die acht HTML-Dateien im ZIP geprüft. Der mobile Playwright-Test für den Offline-Betrieb mit 3D und 2D-Rückfall überschritt bei parallelen Simulationen das lokale Zeitlimit von 240 s. Nach dem Ende der Rennläufe bestand derselbe Test in 38,7 s.

Der separate Chromium-Test verwendet die unveränderten Offline-HTML-Bytes in Pixel-7-Emulation. Je Version nach dem Aufwärmen 810 Aufrufe von `advance` mit jeweils vier Physikschritten. Im ersten Durchlauf bei parallelen Tests betrugen Median und 95. Perzentil 1,6 / 4,0 ms (V2) und 1,6 / 4,3 ms (V3). Ohne laufende Tests waren es 1,3 / 2,6 ms und 1,2 / 2,9 ms. Das 95. Perzentil lag zweimal um 0,3 ms höher. Die Messung erfasst weder das Zeichnen von Frames noch das Verhalten auf echter Smartphone-Hardware. Eine unveränderte Bildrate auf iPhone oder Android ist damit nicht nachgewiesen.
