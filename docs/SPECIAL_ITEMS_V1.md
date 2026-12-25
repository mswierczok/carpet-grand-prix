# Spezial-Items V1

Neue Runs verwenden Format 5. Alle Wege durch die sieben Events bieten dieselben drei Familien an. Die thematische Station, die Strecken und die Ziele bleiben erhalten. Nach drei Entscheidungen hat man entweder einen Spezialisten oder eine Kombination. Nur Redwood ist regulär freigeschaltet.

![Auswahl und Ausbau](special-items-v1/offers.webp)

## Fahren

**Party-Modus** zündet mit E oder der Raketentaste. Ein Impuls genügt. Die Rakete startet in jeder neuen fahrbaren Session bereit, auch im Pflichtqualifying. Ein laufender Schub sperrt weitere Zündungen. Erst danach zählt die Pause. Halten wiederholt den Befehl nicht. Am Ziel verschwindet die Taste.

| Stufe | Dauer / Abklingzeit in Sekunden | Aufbau |
|---|---|---|
| Basis | 1 / 25 | Eine Rakete |
| + | 2 / 25 oder 1 / 20 | Zwei nebeneinander |
| ++ | 3 / 25, 2 / 20 oder 1 / 15 | Dreieck |

Der Ausbau verändert jeweils nur eine Größe. Schub addiert die Hälfte der aktuellen Motorbeschleunigung bei Vorwärtsfahrt zur Gasanforderung. Die Höchstgeschwindigkeit steigt währenddessen um 16 %. Die Begrenzung oberhalb von 103 % fällt danach mit 40 % des Beschleunigungsparameters pro Sekunde zurück. Beim Auslaufen über dieser Schwelle greift der temporäre Begrenzer vor dem Windschattenregler. Bremsen hat Vorrang. Boxenlimit, Fahrbahngrenzen und begrenzte Querbeschleunigung gelten weiter. Ein später Zündzeitpunkt kann den Kurveneingang kosten.

**Blechwalzen** sind einmal erhältlich. Sie kosten zwei Prozentpunkte im additiven Grip-Modifikator und reduzieren den eigenen Anteil an seitlicher Korrektur und Normalimpuls um 20 %. Die beiden Anteile ergeben weiterhin eins. Die vorhandene Prüfung der freien Fläche und der Rückfall bei blockierter Ausweichrichtung bleiben erhalten. Es gibt keinen Wandschutz und keine Geschwindigkeitsgutschrift.

**Reifen-Ripper** prüft 5, 15 oder 25 Prozent je nach Stufe. Die Werte ersetzen einander. Nach einem Treffer sinkt die Motorbeschleunigung des Ziels für genau 360 Physikschritte auf 65 %. Bei Tempo über 82 % des Fahrzeuglimits sinkt der temporäre Begrenzer mit 28 % des Beschleunigungsparameters pro Sekunde bis zu dieser Schwelle. Dabei hat er Vorrang vor Windschatten und Aufholhilfe. Der Fahrer lenkt und bremst weiter. Nur ein erfolgreicher Treffer erzeugt Funken und die kurze Meldung.

### Kontakt und Speicherung

Die native Überlappungsprüfung liefert die Kontaktnormale. Beide Autos müssen im Rennen, auf der Fahrbahn, ohne Wandkontakt, ähnlich ausgerichtet und auf derselben Streckenebene sein. Grenzen in Weltkoordinaten sind weniger als 1 Höheneinheit und 9 Einheiten entlang der Strecke. Beide Längsachsen dürfen höchstens knapp 0,45 Absolutanteil in Richtung der Normalen haben. Das schließt Auffahren und getrennte Brückenarme aus.

Ein Wurf pro neuem Paar mit Spielerbeteiligung. Eine fortdauernde Berührung zählt auch über mehrere Löserdurchläufe nur einmal. Nach Trennung gilt die Restfrist aus dem letzten Versuch von einer Sekunde, nach Erfolg von fünf Sekunden einschließlich der drei Wirksekunden. Treffer können sich nicht stapeln. Der Zähler je Ziel bestimmt zusammen mit dem aus Run-Seed und Strecke erzeugten Fahrerseed, Strecken-ID und beiden Team-IDs den Wurf. Der KI-Zufallsstrom wird nicht verwendet.

- RunStore-Schlüssel und Hüllformat bleiben erhalten. Die Formate 1–4 behalten ihre Kataloge, einschließlich der 20 alten Belohnungen. Historische Messskripte wählen das bisherige Format explizit.
- Die Entscheidungen in Format 5 liefern beim Wiederaufbau genau eine Stufe je Familie. Die Ausbaurichtung steckt in der bestätigten Wahl. Der Validator vergleicht Angebote, Inventar, Hybridbeleg und Wochenendkonfiguration mit der Rekonstruktion.
- Teamdeskriptor 4 enthält Ausrüstung 1. Das native Fahrzeugmodell 2, die Startfähigkeit, die Gegnerentwicklung und der gespeicherte Fahrplan bleiben erhalten. Nur das Spielerfahrzeug trägt Teile. Die KI führt kein Inventar.
- Der Checkpoint enthält ganzzahlige Restzeiten bei 120 Hz, Tastzustand, Kontaktzähler, Berührungsstatus, Sperrzeiten, Treffer und laufende Verlangsamungen. Pause und geschlossene App verbrauchen keine Simulationszeit. Ein neu erstelltes Rennen übernimmt keinen Qualifying-Timer.

## Teamregeln

Redwood erhält weiterhin unabhängig bis zu drei Werkstattwunder-Entscheidungen. Bei Bellarossa gilt zuerst die Rote Mauer. Der kombinierte eigene Kontaktanteil fällt nie unter 0,32. Eisenbach erhöht nur den Walzenbonus von 20 auf 22 %. Die übrigen situativen Teamfähigkeiten verwenden ihre bisherigen Parameter.

Alderwick kann einmal die noch nicht gekauften Grundteile Rakete und Walzen zusammen einbauen. Hybridbeleg 2 erhält 70 % des Zusatzschubs und des Kontaktbonus, also 35 % Motorbeschleunigung und 14 % Kontaktreduktion. Der Gripnachteil bleibt vollständig erhalten. Die Rakete behält die normale Geschwindigkeitsgrenze des Schubs und lässt sich weiter ausbauen. Der Ripper ist kein Hybridteil.

Lincoln und erfolgreicher Sektor-Poker erhalten eine zusätzliche Alternative. Beim ersten Event sind nur drei dauerhafte Grundteile möglich. Der Doppeltest leiht stattdessen Walzen und Ripper für das unmittelbar folgende Wochenende. Bei vorhandenen Walzen sind es Rakete und Ripper. Bereits vorhandene Familien werden für die Leihe um eine Stufe ausgebaut, auch hier mit expliziter Wahl beim Raketenupgrade. Der permanente Stand bleibt bestehen. Nach Kauf der Walzen schrumpft das normale Angebot auf zwei Familien.

## Bilder

Die Reihen zeigen Rakete und Doppelrakete, Dreieraufbau und Zündung, Walzen und Ripper, Ripper++ und alle drei Familien. Die Nahaufnahmen verwenden die Prüfkameraposition im echten Renderer. Die Ausstattung wird erst nach dem Erstellen der Gegnerflotte an den Spielerwagen montiert. Fest verbundene Teile sind pro Rad und Motorabdeckung zusammengefasst. Flammen und Funken verwenden je ein weiteres Mesh. Die Drehung stammt von den Rädern. Auf niedriger Qualität ersetzen einfache Randlichter die gerichteten Streifen.

![Montage](special-items-v1/garage.webp)
![Mobile Steuerung](special-items-v1/mobile.webp)
![Desktop](special-items-v1/desktop.webp)

## Messungen

Die Testgerade mit den neutralen Physikparametern beginnt bei 110 Welteinheiten/s und Vollgas. Nach einer Sekunde bleiben es ohne Effekt 110, mit Schub sind es 127,6, mit Ripper-Treffer 94,6. Der Test isoliert den Antrieb. Auf realen Strecken begrenzen Lenken, Verkehr und Bremsen den Nutzen.

Ein identischer nativer Seitenstoß bei Anfangstempo 70 und relativer Ausrichtung 0,18 rad ergab folgende Beträge in Weltkoordinaten. Alle Paare waren danach getrennt.

| Ausstattung | Tempoverlust | Seitliche Korrektur |
|---|---:|---:|
| Serie | 0,874 | 0,491 |
| Walzen | 0,748 | 0,393 |
| Rote Mauer | 0,676 | 0,343 |
| Beide | 0,630 | 0,314 |

Die erste Begrenzung bei 0,35 entsprach bereits der Roten Mauer allein. Die korrigierte Untergrenze 0,32 erlaubt eine kleine zusätzliche Wirkung. Der Zufallstest verwendet je 30.000 unabhängig initialisierte gültige Kontaktmeldungen mit Seeds 0 bis 29.999. Er ergab 1.573, 4.582 und 7.558 Treffer (5,24 %, 15,27 %, 25,19 %). Das sind isolierte Ereignisse, keine 90.000 gefahrenen Rennen.

### Vollständige Läufe

Seed 42, Redwood, d012, erstes Startangebot, dreimal Werkstattwunder Beschleunigung. Automatischer Pilot mit 30 Hz Eingaben und 120 Hz Physik. Gegner auf Anfänger, um alle drei Auswahlen regulär erreichen zu können. Alle Wochenenden enthalten Qualifying und drei Rennrunden. Die Zahlen sind Zielplatz und Fahrzeit in Sekunden. Das letzte Rennen muss gewonnen werden.

| Wahlfolge | Bahrain | Kanada | England | Japan |
|---|---|---|---|---|
| A Rakete, Dauer, Dauer | 1 / 99,601 | 1 / 92,448 | 5 / 89,564 | 3 / 123,419 |
| B dreimal Ripper | 1 / 99,601 | 1 / 92,716 | 4 / 88,607 | 1 / 123,133 |
| C Rakete, Walzen, Ripper | 1 / 99,601 | 1 / 92,448 | 4 / 88,601 | 5 / 127,740 |
| D Walzen, Ripper, Ripper | 1 / 99,601 | 1 / 92,854 | 5 / 89,760 | 4 / 125,473 |
| E Rakete, Abklingzeit, Abklingzeit | 1 / 99,601 | 1 / 92,448 | 2 / 86,575 | 3 / 124,152 |

In England zählte B 22 Fahrzeugkontakte und einen Treffer. D hatte dort 13 Kontakte ohne Treffer. Gesamtberührungen umfassen auch ungültige Winkel und kurze Wiederkontakte. In Japan zündete A fünfmal, E achtmal. Der Pilot zündet bei gerader Lenkung und hohem Gas, ohne die nächste Bremszone für die ganze Dauer vorherzusagen. Ein Ausbau auf mehr Schubdauer verbessert damit die Zielzeit nicht zuverlässig.

Der Vergleich mit gleicher Fahrstrategie und gleichem Qualifying in Kanada ergab ohne Zündung 92,716 s und mit vier Zündungen 92,448 s. Das Spitzentempo stieg von 106,97 auf 113,98 Welteinheiten/s. Beide Varianten hatten sechs Fahrzeugkontakte. Der isolierte Überholtest beginnt bei identischem Höchsttempo und zehn Einheiten Rückstand auf einer parallelen Linie. Nur mit Schub gelang der Positionswechsel innerhalb einer Sekunde. Bei vollem Lenkeinschlag stieg das Untersteuern.

Für die fünf zusätzlichen Vergleichsfinals wurde jeweils der gespeicherte Stand vor Japan in einem separaten Testprozess geladen und nur die Schwierigkeit vor dem neuen Wochenende auf Experte gesetzt. Racecraft 3, Stufe 4 und alle drei Werkstattwahlen waren aktiv.

| Build | Platz | Zeit in s | Zündungen | Kontakte | Treffer |
|---|---:|---:|---:|---:|---:|
| A | 13 | 129,030 | 5 | 3 | 0 |
| B | 13 | 128,471 | 0 | 1 | 1 |
| C | 13 | 128,421 | 5 | 3 | 0 |
| D | 13 | 128,367 | 0 | 1 | 0 |
| E | 13 | 127,907 | 8 | 2 | 0 |

Der automatische Pilot war in diesen fünf Finals klar unterlegen. Ein Seed und ein Pilot reichen nicht aus, um die Gewinnchance eines geübten Menschen oder die Balance aller Routen zu beurteilen. Für die nächste Auswertung sind menschliche Vergleichsfahrten mit frühem und spätem Zünden vor der Bremszone sowie mehr direkte Duelle sinnvoll. Es gibt keine Ergebnisvorgabe.

## Reproduktion und Prüfstand

- `node scripts/measure-special.js A B C D E controls expert` speichert Zwischenstände unter `dist/special`. Die Kontrollläufe prüfen auch den Export und das erneute Laden über RunStore und RunWeekend. Kanada behielt 116 Schubticks im Qualifying und startete das Rennen bereit. In England blieben beim Treffer gegen t04 der zweite Wurf, die bestehende Berührung, 360 Wirk- und 600 Sperrticks erhalten.
- `node_modules/.bin/vitest run tests/unit/special-items.test.js` prüft alle Upgradefolgen, Teamkombinationen, Kontakt- und Timergrenzen, native Physik und Wiederherstellung. Dazu bestanden die Gruppen run-rewards, start-abilities, team-ability-run, roguelite-run, team-ability-checkpoints, team-abilities, legacy-removal, assets und expert-racecraft. Insgesamt 100 unterschiedliche Tests.
- `node_modules/.bin/playwright test special-items.spec.js start-abilities.spec.js` bestand in beiden Chromium-Projekten mit insgesamt acht Tests. Geprüft wurden 393 × 852, 320 × 568, 1366 × 768 und 1920 × 1080, gleichzeitige Pointer-Eingaben, Tastatur, Abbruch, Offline-Auswahl und Reload. Die erste Desktop-Position überdeckte Gas und wurde oberhalb des Pedals neu angeordnet. Chromium mit Software-WebGL und simulierten Touch-Eingaben liefert keine Aussage zu Safari oder zur Bildrate auf einem physischen iPhone.
- `npm run check:arcade-data`, `npm run check:race-formats`, `npm run build:offline` und `npm run build:arcade-offline` prüfen Daten und portable Ausgaben. Der Browser lädt die eingebettete Run-Datei mit blockierten externen Anforderungen. Die Dateisystemrichtlinien einzelner Geräte wurden nicht geprüft.
- Für die Nahaufnahmen nach den Messläufen `npm run serve:test` starten und in einem weiteren Terminal `node scripts/capture-special.js A1 A2 A3 B1 B3 C3 D1 Aevent0 Aevent1` ausführen. Die HUD-Bilder stammen aus den Playwright-Tests.
