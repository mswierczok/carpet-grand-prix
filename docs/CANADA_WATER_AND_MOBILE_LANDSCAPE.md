# Kanada-Wasser und Menüs im Querformat

Ausgangspunkt ist Main `429a567` mit Kanada V2. Änderungen betreffen das Rendering und die Darstellung der Menüs. Die Fahrbahn, ihre Höhen und die Auswertung der Furt bleiben unverändert.

## Sicht aus dem Auto

| Merkmal in Weltkoordinaten (x, z) | Vorher | Jetzt |
| --- | --- | --- |
| Mitte der oberen Kante, ungefähr | (927, 150) | (904, 68) |
| Aufprall im Becken | (888, 164) | (893, 106) |
| Richtung flussabwärts, normiert | (−0,94, +0,34) | (−0,27, +0,963) |

Die neue Richtung zeigt auf den ersten Bogen bei (767, 552). Der Abstand des Fußpunkts zur Streckenmitte bei Station 950 (886, 256) wächst von rund 92 auf 150 Einheiten. Die letzten Flussquerschnitte führen das Wasser zum bisherigen Lauf zurück. Auf dem Sichtweg zur Spirale bleiben hohe Bäume, Buschgruppen und einzelne Felsblöcke ausgespart.

[Vorher](canada-landscape/before.jpg) · [Nachher](canada-landscape/canada-falls.jpg) · [Becken und Sprühwasser](canada-landscape/canada-pool.jpg)

![Verfolgerkamera bei Station 800](canada-landscape/canada-spiral.jpg)

Bei [320](canada-landscape/canada-entry.jpg) ist die Fallkante vor dem Einlenken zu sehen. Bei 800 erscheint der Wasserfall links der Bildmitte, bei [859](canada-landscape/canada-exit.jpg) rechts. Aus der Gegenrichtung im inneren Bogen liegt er zeitweise hinter dem Auto. Die drei Bilder benutzen die normale Kamera mit zurückgesetzter Federung, Geschwindigkeit 122 und festen Fahrzeugpositionen. Die übrigen Detailbilder verwenden freie Betrachtungspunkte aus einer temporären Kopie von `scripts/measure-worlds.js`. Die Tests verändern keine Spielstände.

## Eine Reflexion für den Fluss

![Fluss und Spiegelung der Uferbäume](canada-landscape/canada-river.jpg)

[Holzbrücke](canada-landscape/canada-bridge.jpg) · [Unter dem Deck](canada-landscape/under-bridge.jpg) · [Furt vorher](canada-landscape/ford-before.jpg) · [Furt mit Reflexion](canada-landscape/canada-chase.jpg)

`worlds3d.js` nutzt den bereits ausgelieferten Three.js-Reflector auf Höhe der Furt (y = 0,64). Vor dem Hauptbild zeichnet er die Szene aus einer gespiegelten Kamera mit schräger Schnittebene in eine gemeinsame Textur. Währenddessen ist die horizontale Wasserfläche ausgeblendet. Der Wasserfall bleibt als eigene Geometrie sichtbar. In der Furt liegt die Spiegelebene durchgehend über dem abgesenkten Straßenbelag. Die Kamera folgt weiter dem Auto.

Die Texturmatrix projiziert die Reflexion auf alle Abschnitte. Zwei bewegte Abtastungen einer kachelbaren Normal Map verzerren die Projektion und verändern den Fresnel-Anteil. In flachen Bereichen streut die Reflexion stärker. Uferabstand, Vertexfarben und Alpha vermitteln Tiefe und lassen den Untergrund durchscheinen. Für eine separate Brechung der Unterwasserszene wäre ein weiteres Farbbild nötig. Darauf wurde verzichtet. Sieben gekrümmte, versetzte Stränge fallen über die Felskante. Die Kontaktzonen nutzen die bestehende Verschattungskarte und dunklere Felsfarben. Bewegter Schaum, Nebel und Tropfen markieren den Aufprall.

| Qualität | Ziel | Aktualisierung |
| --- | --- | --- |
| Niedrig, reduzierte Automatik oder fehlendes EXT_color_buffer_float | kein Spiegelpass | Bewegte Normalen und Himmelston |
| Mittel und volle Automatik | 256 × 256 | Umgebung ohne Fahrerfeld, regulär bis 18 Hz |
| Hoch | 512 × 512 | Einschließlich Fahrzeuge, regulär bis 30 Hz |

Die Sichtprüfung verwendet Hüllkörper entlang des Flusses, Kamerafrustum und Nebelreichweite. Das Spiegelbild geht auf Mittel zwischen 180 und 240 Einheiten und auf Hoch zwischen 315 und 420 Einheiten in den Himmelston über. So lösen weit entfernte Flussabschnitte am Start keinen zusätzlichen Pass aus. Gelände kann Wasser innerhalb dieser Hüllen verdecken. Bei nahezu ruhender Kamera reichen vier Aktualisierungen pro Simulationssekunde. Größere Kamerasprünge und geänderte Seitenverhältnisse lösen sofort einen neuen Pass aus. Bei stehendem Spiel und gleicher Ansicht wird das Bild wiederverwendet.

## Renderkosten

Furt an Station 1600, 960 × 540 CSS-Pixel, Mittel, Chromium mit SwiftShader. Nach dem Aufwärmen wurde jeweils ein Bild gezeichnet und mit WebGL `readPixels` synchronisiert. Die Zeitwerte sind die Mediane aus je drei CDP-Zeitdifferenzen. Für die Aktualisierung wurde die Rennuhr um 0,3 s weitergesetzt, für das Zwischenergebnis blieb der Zeitstempel gleich.

| Bild | Draw Calls | Dreiecke | Texturen im Renderer | Zeit inkl. Synchronisation |
| --- | ---: | ---: | ---: | ---: |
| Main | 81 | 35.472 | 32 | 6.915 ms |
| Aktuell mit wiederverwendeter Reflexion | 81 | 35.886 | 34 | 10.625 ms |
| Aktuell mit neuem Spiegelbild | 115 | 67.749 | 34 | 11.243 ms |

Der Spiegelpass selbst kostet in dieser Ansicht **34 zusätzliche Draw Calls und 31.863 Dreiecke**. Die Wandzeit schwankte zwischen 8,8 und 16,3 Sekunden pro Bild im neuen Stand. Die virtuelle Maschine hatte zwei CPU-Kerne und parallel laufende Prüfungen. Die Zeitdifferenz erlaubt keine belastbare Schätzung der GPU-Kosten auf einem Telefon. Die Geometriezähler erfassen beide Durchläufe und sind für diesen Vergleich aussagekräftiger.

Nach der Aufnahme der Vergleichsbilder und der Zeitmessung wurde die Sichtprüfung für entfernte Abschnitte verschärft. Im Startbild mit vollem Fahrerfeld sank der Aufwand von 205 Draw Calls im ersten PR-Lauf auf 168 bei 76.650 Dreiecken (Chromium, Automatik, `CGP_ENV_TEST_IDS=canada`, `calendar-environments.spec.js`). Der erneute WebGL-Test an der Furt bestätigt den aktiven Spiegelpass in der Nähe.

## Menüs

Auf niedrigen Querformatbildschirmen teilen sich Titel und Tabs eine Zeile. So gewinnt die Karte rund 47 CSS-Pixel Höhe. Seitliche Pfeile lassen die Kartenmitte frei. Die vorhandene Größenbeobachtung in `run-map-ui.js` berechnet Knoten, Straßen und Kameramitte aus dem neuen Platzangebot. Die Auswahllogik in `run-launch.js` bleibt erhalten. Safe-Area-Abstände und dynamische Höhen begrenzen die Dialoge. Lange Inhalte scrollen intern, während die Schließen-Aktion am oberen Rand bleibt. In der aktiven Rennansicht ändern sich weder Instrumente noch Touchflächen.

| Ansicht | Aufnahmen aus mobilem Chromium |
| --- | --- |
| Start | [Hauptmenü](canada-landscape/menu.png) · [Einstellungen](canada-landscape/settings.png) |
| Kampagne | [Team](canada-landscape/overworld-team-mobil.png) · [Fahrer](canada-landscape/02-fahrer-mobil.png) · [Startfähigkeit](canada-landscape/03-startfaehigkeit-mobil.png) |
| Navigation | [Karte](canada-landscape/overworld-start-mobil.png) · [Rennknoten](canada-landscape/overworld-station-mobil.png) |
| Belohnung | [Event](canada-landscape/event-667.png) · [Build](canada-landscape/build-667.png) |
| Verwaltung | [Ergebnis](canada-landscape/08-dialog-mobil.png) · [Qualifying](canada-landscape/qualifying.png) · [Spielstand](canada-landscape/06-spielstand-mobil.png) |

## Prüfungen und Grenzen

* `npm test -- tests/unit/canada-ford.test.js` prüft beide Streckenstände, Furt und Brücke.
* `npx playwright test tests/browser/canada-water.spec.js` zählt die gespiegelten Szenendurchläufe bei Qualitätswechseln, außerhalb des Sichtfelds und bei unveränderter Kamera.
* `tests/browser/run-one-screen.spec.js` prüft unter anderem 667 × 375, 740 × 360, 812 × 375, 844 × 390, 852 × 393 und 932 × 430. Die Prüfung umfasst die tatsächlichen Klickfolgen, die Dokumentbreite, mindestens 44 Pixel große Auswahlflächen, die 15 Knoten und die Anschlüsse aller 17 Wege.
* `tests/browser/special-items.spec.js` öffnet Gegenstandsdetails, wählt eine Belohnung und kontrolliert den Build bei 667 × 375 und 932 × 430. Die Bilder oben zeigen 740 × 360, Event und Build 667 × 375.
* Bei zusätzlichen Stichproben auf 667 × 375, 932 × 430 und 1366 × 768 blieben Archiv, frühere Kampagne, Fahrerwahl, Pausenmenü, Einstellungen, Speicher und Klassement ohne horizontalen Seitenüberlauf.
* Eine zusätzliche Prüfung bei 667 × 375 und 932 × 430 mit einem abgeschlossenen Testwochenende umfasste Fortsetzen, Neustartabbruch, Scrollen bis Platz 13 in beiden Ergebnistabellen und Rückkehr zur Karte.
* Die lokalen Aufnahmen stammen aus Chromium mit emulierten Viewports. Physische Geräte, echte iPhone-Aussparungen, wechselnde Safari-Leisten und mobile GPU-Laufzeiten wurden nicht gemessen.
