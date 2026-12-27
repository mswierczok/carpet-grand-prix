# Miniature World V3

Vergleich mit main nach #86 (`4f78b2e`). Die Änderungen betreffen den lokalen Run, die Darstellung und zwei vorhandene Bodenwellen in Bahrain. Es gibt keine neuen Pace-, Racecraft-, KI-, Team- oder Itemparameter. Die vier Etappen, drei Runden und alle horizontalen Streckenverläufe bleiben erhalten.

## Speicherung

Im Regressionstest „ersetzt ein volles lokales Run-Archiv atomar“ enthielt die Datei vor der Korrektur nach dem Neustart drei alte Runs. Der Test schlug vor der Änderung fehl. Das Archiv wuchs mit jedem Start weiter. Dazu kam die vollständige Zeitreihe der Abstände aller Fahrzeuge. Der alte Autosave schrieb während der Fahrt alle fünf Sekunden denselben Run samt diesem Archiv neu. Die Prüfung von 8 Mi Zeichen in JavaScript sagt nichts über das verbleibende Kontingent der Origin aus. Der Fallback für fertige Rennen konnte laufende Sitzungen im Archiv nicht verkleinern.

Im Browser scheiterte `localStorage.setItem("carpet_gp_roguelite_run_v1", …)` bei ausgeschöpftem Quota mit `QuotaExceededError`. Das ist ein reproduzierbarer Fehlerpfad. Für den gemeldeten iPhone-Fall liegt kein Safari-Fehlerprotokoll vor. Andere Schlüssel teilen sich das Kontingent. Sie werden weder gelöscht noch für die Kampagne umgenutzt. Für ein mehrfach gebundenes Countdown-Ereignis gibt es keinen Beleg.

### Messung in UTF-8-Bytes

Drei Runden, Bahrain, Seed 42, Anfänger, 13 Fahrzeuge. Run-Fixture aus `tests/helpers/run-progress-fixture.js` mit drei Runden. Das letzte Ergebnis wurde einmal direkt serialisiert und einmal über RunStore gespeichert. Die Komponenten sind ineinander enthalten.

|Komponente|Zieleinlauf läuft|Geschlossen, ungekürzt|Nach Speicherung|
|---|---:|---:|---:|
|Aktiver Run|932351|939020|42167|
|Wochenende|928424|927643|30778|
|Session-State|924637|923856|26991|
|Davon Gap-Historie|899705|899612|2747|
|Kontaktpaare|2|2|2|
|Offizielle Historie|2|3729|3729|
|Archiv|2|2|2|
|Gesamtes JSON|932411|939080|42227|

Mit `?saveDiagnostics=1` protokolliert RunStore die Größen des Nutzinhalts beim Schreiben. Manuell ist `CGPArcade.RunStore.sizes(JSON.parse(CGPArcade.RunStore.raw()))` möglich. Keine Namen oder Fahrdaten werden übertragen.

* **Neustart.** Erst nach Bestätigung, gültiger Erzeugung und Prüfung des bisherigen Rohstands ersetzt ein einzelner atomarer Schreibvorgang den Slot samt Archiv. Bei Fehler bleibt der alte Inhalt erhalten. Abbruch vor dem Start schreibt nichts. Der Vergleich vor dem Schreiben erkennt zwischenzeitliche Änderungen, ist aber keine tabübergreifende Datenbanksperre.
* **Kompatibilität.** Bewusst importierte Sicherungen können alte Archive mitbringen. Dafür gelten weiter die bisherigen Fortschritts- und Konfliktprüfungen. Auch diese lokalen Archive verschwinden beim nächsten neuen Run. Exportdateien, andere Modi, Fahrerpool, historische Daten und Präferenzen bleiben erhalten.
* **Speicherpunkte.** Run-Start, verbindliche Entscheidungen, Übergang vom Qualifying, Rennstart, Zieleinlauf und vollständiges Ergebnis. Pause, Verlassen bzw. Ausblenden und manuelle Sicherung erfassen auch eine laufende Sitzung. Kein periodischer Run-Timer. Ein abrupter Prozessabbruch ohne Browser-Ereignis kann seit dem letzten Speicherpunkt gefahrene Zeit kosten.
* **Platzreserve.** Beim Countdown dienen bis zu 32768 optionale Leerzeichen hinter dem JSON als Platz für das kompakte Ergebnis, falls eine andere Anwendung derselben Origin den Rest füllt. Bei Platzmangel wird ohne Reserve erneut versucht. Im abgeschlossenen Rennen bleibt pro Abstandshistorie der letzte Punkt mit Ablaufgrenze. Laufende und Qualifying-Zustände bleiben vollständig. Alle offiziellen Zeiten, Ergebnisse, Fähigkeiten und Entscheidungen bleiben erhalten.
* **Wiederaufnahme.** Ein fehlgeschlagener Schreibversuch öffnet kein Menü und hält die Simulation nicht an. Details stehen unter Spielstand. Beim Verlassen eines ungesicherten Ergebnisses bleibt die Ergebnisansicht mit Wiederholung und Export verfügbar. Auch bei voller Origin gibt es keine Garantie, dass ein laufender Checkpoint passt. Vor dem Schließen in diesem Fall exportieren.

## Bewegung und Bedienung

Die Kamerabasis liegt bei 28,7 Einheiten Abstand und 16,1 Höhe (vorher 30 und 17). Die vorhandene Kurvenführung bleibt bestehen. Geschwindigkeit erweitert den Bildwinkel um bis zu 1,7 Grad. Die Schubkamera liest die verbleibenden 120-Hz-Ticks und die reale Ausrüstungsdauer, fährt um 8,7 % heran und gibt beim Zünden einen kurzen Impuls über 0,23 s. Die Rückkehr ist exponentiell gedämpft. Keine Änderung der Steuereingaben.
Auf hohen Brücken steigt die Kamera zwischen Fahrzeughöhe 18 und 24 über eine geglättete Kurve um bis zu 0,9 Einheiten. Die Vergleichsbilder entstanden vor dieser letzten Sichtkorrektur. Der unveränderte Brückentest prüft die tatsächliche 3D-Fahrt.

Studio3D kopiert bei Bewegung das fertige WebGL-Bild einschließlich der Farbumwandlung in eine wiederverwendete FramebufferTexture. Der Shader filtert fünf Abtastungen entlang eines radialen Flusses mit seitlichem Schlupf und Vorzeichen der Längsgeschwindigkeit. Der Anteil wächst bis 185 km/h, der Faktor steigt beim Schub von 0,73 auf 2,45. Streifen und Hitzeflimmern arbeiten im selben Pass. Die zentralen 44 % der Bildbreite und das HTML-HUD bleiben unberührt. Es gibt keine Bildhistorie oder exakten Bewegungsvektoren einzelner Objekte. Stillstand, Pause und Übersicht überspringen den Filter.

Unter Einstellungen gibt es Aus, Niedrig, Mittel, Hoch und Automatisch sowie einen separaten Schalter für die Boost-Kamera. Automatisch folgt der Auflösung und schaltet den Filter auf niedriger Grafik ab. Die bestehende automatische Absenkung nach anhaltend langsamen Messfenstern bleibt aktiv. Bei einer expliziten Wahl der Unschärfe hat diese Vorrang.

## Gelände und Stadt

`src/rendering/diorama3d.js` baut beim Laden unregelmäßige Ringe und Querschnitte mit deterministischer Höhen-, Farb- und Konturvariation. Auslaufende Ränder mischen über Vertex-Alpha in Teppich, Stoff oder Holz. Die Reliefdaten aus Materials3D liefern Normalen, Rauheit und Mikroverschattung. Auf Niedrig entfällt die Normal Map. Felsadern folgen der Welthöhe und werden durch das Relief unterbrochen. Versetzte Auskragungen und Geröll bilden den Übergang von den Gipfeln zum Fuß. Straßenabstände werden beim Aufbau geprüft. Kulissen erzeugen keine Kollisionskörper.

* **Bahrain V3** behält die Strecke von 1380 bis 1670 und hebt nur die beiden Scheitel bei 1450 und 1595 von 3,8/4,6 auf 4,4/5,3 an. Oberfläche, Fahrzeugneigung und Ausrollen lesen dasselbe Profil. V1 und V2 bleiben für alte Wochenenden verfügbar. Beidseits liegen Sandzungen, weitere Dünen, Steine und trockenes Buschwerk.
* **Korea** behält seine Höhen. Zwei Felsgruppen mit vorgelagerten Schichten begleiten die Bergpassage. Die Böschung folgt dem bestehenden Straßenprofil. Auf dem Weg nach Süden lösen Bürotürme und Glasfassaden die Felskulisse ab. Die Stadt verwendet einen lokalen 512²-Fassadenatlas mit Fensterbändern, Säulen und farbigen Fenstern. Runde, eckige und zurückgestaffelte Gebäude, ein blaues verjüngtes Hochhaus mit Spitze, Gehwege, Läden, Leuchten, Pflanzungen und Verbindungen zwischen Nachbargebäuden nutzen die freien Grundstücke.
* **Weitere Welten** nutzen die Übergänge an vorhandenen Kulissen in Kanada, England, Schweden, Frankreich, Russland und Japan. In Russland bleibt der Sockelbereich frei von zusätzlichen Baumgruppen.

### Aufwand begrenzen

Die Stadtsilhouetten sind nach 190 × 180 Einheiten großen Zellen gruppiert. Three.js prüft deren Mesh-Grenzen gegen das Sichtfeld. Die sichtbaren Hauptformen bleiben auch in der Ferne. Die mittlere Stufe ergänzt Podeste und Dachaufbauten ab 440 Einheiten, die nahe Stufe Leuchten, Anzeigen und Pflanzen ab 240. Rückschaltschwellen 475/265 verhindern Flackern. Niedrig skaliert die Reichweite mit 0,65, Hoch mit 1,24. Detaillierte Instanzpuffer entstehen erst beim ersten Bedarf und bleiben bis zum Streckenwechsel wiederverwendbar. Kein Netzstreaming. Geröll, Bäume, Leuchten und Gebäudeteile teilen Geometrien über InstancedMesh. Die Fenster sind im Atlas gebündelt.

Nur wenn die gesamte projizierte Hüllkugel einer Detailgruppe durch einen sicheren Innenbereich eines Turms verdeckt ist, kann der Renderer sie zusätzlich ausblenden. Dies ist ein konservativer Test, keine vollständige Verdeckungsberechnung. Physik und Teilnehmer bleiben davon unabhängig.


## Vergleich und Reproduktion

`scripts/measure-miniature.js` lädt die echte Rennseite mit angehaltener Uhr. Beide Versionen werden unter `/carpet-grand-prix/` auf getrennten lokalen Ports ausgeliefert. Im aktuellen Checkout jeweils mit installiertem Playwright Chromium ausführen.

```sh
node scripts/measure-miniature.js 4211 before medium
node scripts/measure-miniature.js 4212 after medium
```

393 × 852 CSS-Pixel, Chromium mit Software-WebGL (SwiftShader), Grafik Mittel. Identische Streckenpositionen, 122 Spieleinheiten/s, feste Ansichtszustände aus dem Review-Werkzeug. Für den Boost wird der aktive Zustand der dritten Stufe auf einer Kopie dargestellt. Zwei externe Detailansichten zeigen Stadt und Dünen. Die Kamera selbst hat sich geändert. Das sind kontrollierte Darstellungsproben ohne menschliche Rundenzeiten.

Je sechs synchronisierte Einzelbilder nach zwei Vorläufen. Die Tabelle zeigt den Median in ms aus Chrome DevTools (TaskDuration und Timestamp inklusive Aufruf und synchronem Pixel-Readback). Das ist ein belastender Softwaretest, keine mobile GPU- oder FPS-Prognose. Die Anzahl übergebener Meshes zählt eindeutige Aufrufe am Mesh im Hauptbild, die Gesamtzahl enthält auch ausgeblendete Meshes. LOD zeigt Fern/Mittel/Nah. Geladen bezeichnet initialisierte Detailzellen. Die JSON-Dateien enthalten auch aktive Meshes vor Frustum-Culling, Texturen und Einzelmessungen.

|Szene|Stand|Task / Zeit ms|Calls|Dreiecke|Übergeben / gesamt|LOD|Geladen / gesamt|
|---|---|---:|---:|---:|---:|---:|---:|
|Normale Fahrt|before|951.2 / 953.0|65|34881|58 / 154|–|–|
|Normale Fahrt|after|1083.7 / 1087.8|76|31403|68 / 223|4/8/4|16 / 16|
|Filter aus|before|919.9 / 921.7|65|34881|58 / 154|–|–|
|Filter aus|after|1038.8 / 1043.9|75|31401|68 / 225|4/8/4|16 / 16|
|Party-Modus|before|979.0 / 996.2|67|37005|60 / 156|–|–|
|Party-Modus|after|1066.3 / 1069.5|77|33027|69 / 227|4/8/4|16 / 16|
|Bodenwellen|before|952.4 / 954.6|67|27640|60 / 191|–|–|
|Bodenwellen|after|1110.8 / 1113.7|71|32274|63 / 194|0/0/1|1 / 1|

[Rohdaten Korea vorher](miniature-v3/before-korea.json) · [nachher](miniature-v3/after-korea.json) · [Bahrain vorher](miniature-v3/before-bahrain.json) · [nachher](miniature-v3/after-bahrain.json)

## Bildvergleich

|Abschnitt|Vorher|V3|
|---|---|---|
|Felsgrat|![Vorher Felsgrat](miniature-v3/before-ridge.webp)|![Nachher Felsgrat](miniature-v3/after-ridge.webp)|
|Klippe und Turm|![Vorher Klippe und Turm](miniature-v3/before-cliff.webp)|![Nachher Klippe und Turm](miniature-v3/after-cliff.webp)|
|Ausblick am Hang|![Vorher Ausblick am Hang](miniature-v3/before-lookout.webp)|![Nachher Ausblick am Hang](miniature-v3/after-lookout.webp)|
|Stadteinfahrt|![Vorher Stadteinfahrt](miniature-v3/before-arrival.webp)|![Nachher Stadteinfahrt](miniature-v3/after-arrival.webp)|
|Zwischen den Häusern|![Vorher Zwischen den Häusern](miniature-v3/before-boulevard.webp)|![Nachher Zwischen den Häusern](miniature-v3/after-boulevard.webp)|
|Brückenrampe|![Vorher Brückenrampe](miniature-v3/before-spire.webp)|![Nachher Brückenrampe](miniature-v3/after-spire.webp)|
|Stadtkurve|![Vorher Stadtkurve](miniature-v3/before-turn.webp)|![Nachher Stadtkurve](miniature-v3/after-turn.webp)|
|Landmark und Viertel|![Vorher Landmark und Viertel](miniature-v3/before-skyline.webp)|![Nachher Landmark und Viertel](miniature-v3/after-skyline.webp)|
|Normale Fahrt|![Vorher Normale Fahrt](miniature-v3/before-city.webp)|![Nachher Normale Fahrt](miniature-v3/after-city.webp)|
|Party-Modus|![Vorher Party-Modus](miniature-v3/before-boost.webp)|![Nachher Party-Modus](miniature-v3/after-boost.webp)|
|Filter aus|![Vorher Filter aus](miniature-v3/before-off.webp)|![Nachher Filter aus](miniature-v3/after-off.webp)|
|Bodenwellen|![Vorher Bodenwellen](miniature-v3/before-dunes.webp)|![Nachher Bodenwellen](miniature-v3/after-dunes.webp)|
|Sandfelder|![Vorher Sandfelder](miniature-v3/before-desert.webp)|![Nachher Sandfelder](miniature-v3/after-desert.webp)|
|Übergang zum Teppich|![Vorher Übergang zum Teppich](miniature-v3/before-side.webp)|![Nachher Übergang zum Teppich](miniature-v3/after-side.webp)|

## Abnahme und Grenzen

Im Vergleichsbild der normalen Fahrt kostet die neue Darstellung auf SwiftShader rund 14 % zusätzliche Zeit. Rund 44 ms entfallen im Vergleich derselben V3-Pose auf den Randfilter. Die tatsächliche Mehrarbeit variiert mit Auflösung und Sichtfeld. Die automatische Qualitätsabsenkung und der manuelle Ausschalter bleiben daher wichtig. Kein Test auf physischem iPhone. Vor der Hardwarefreigabe sind längere Fahrten mit thermischer Last, Safari-Speicherdruck und mehrfachem App-Wechsel sinnvoll.

Lokal geprüft wurden die Quoten- und Run-Tests, sieben mobile Speicherabläufe einschließlich gefülltem Chromium-Speicher, Neustart mit Abbruch und Bestätigung, wiederholtes Fortsetzen, Export bei Schreibfehler und die externen Spielstände. Der Bildtest prüft Stillstand, 50/100/150/185 km/h, Boost, Abklingen, Pause, Bildmitte, Rand und gespeicherte Einstellungen. Die Szenenprüfung kontrolliert unter anderem die Limits für Zeichenaufrufe und Dreiecke. Die neue Stadt enthält 55 Gebäude in der gemessenen Version. Die Messposen bilden keinen vollständigen Dauertest bei jeder denkbaren Fahr- und Kollisionssituation ab.
