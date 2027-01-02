# Gameplay-Update

Vergleich mit [Main 0662fbe](https://github.com/mswierczok/carpet-grand-prix/commit/0662fbed8b2515a7bf5f0f9a4f851aa84a97b33e). Die neue Strecke und die Bahrain-Abstimmung gelten für neue Wochenenden. Gespeicherte Wochenenden behalten Kurs, Fahrermodell, Fahrzeugmodell und Qualifying-Format.

## Pausenmenü und Spielstand

* **Qualifying neu starten** verwirft nach Bestätigung die Zeitentabelle und den laufenden Versuch. Der Countdown beginnt erneut. Neue Wochenenden haben wieder genau eine fliegende Runde.
* **Rennen neu starten** kehrt nach Bestätigung ins Startfeld vor Runde 1 zurück. Die Qualifying-Tabelle und alle 13 Plätze bleiben gleich. Mit „Rennen starten“ läuft der Countdown an. Ab dem eigenen Zieleinlauf ist das Zurücksetzen im Run gesperrt, auch wenn andere Autos noch unterwegs sind.
* Die native Session erzeugt Startfahrzeuge, Zeitmessung, Streckenfortschritt, KI-Speicher, Abstände, Kontaktpaare und Ausrüstung erneut aus der ursprünglichen Konfiguration. Die Oberfläche verwirft Eingaben und Fortsetzungs-Countdown und setzt die Kamera zurück. Die Darstellung verwirft zeitgebundene Effekte beim Zeitsprung.
* Im Run prüft `RunStore.restartSession` die Identität, die Session, das Ergebnis und den bekannten Speicherstand. Erst nach erfolgreichem Schreiben wird die neue Session aktiv. Das funktioniert auch nach einem Reload. Bei abgewiesener Speicherung bleibt die bisherige Session erhalten. Route, Fahrer, Seed, Fähigkeiten, Belohnungen und Gegnerstufe bleiben gleich. Es wird kein Event erneut aufgerufen. Die Rückkehr zur Kampagnenübersicht bleibt ein separater Vorgang mit erneutem Pflichtqualifying.

Die Tests in `campaign-navigation`, `campaign-progress` und `roguelite-run` prüfen unter anderem das vollständige Startobjekt, Abbrechen, Reload, konkurrierende Schreibzugriffe und den Schutz des Zieleinlaufs.

## Bahrain

Der bisherige Sandübergang galt nur am inneren Rand von vier Ablagerungen. Am übrigen Rand zehrte der geschwindigkeitsabhängige Widerstand (Faktor 1,7) bei rund 30 km/h den Vortrieb auf. Beim Streifen der Bande bremste zusätzlich die seitliche Dämpfung immer wieder. Der Staub visualisiert den Kontakt und erzeugt keine Kraft.

Für Bahrain-Kurs 3 mit Gelände 3 steigt der zusätzliche Widerstand über eine Fahrzeugbreite auf ein Viertel des alten Werts. Beim Streifen am losen Rand bleiben 12 % der seitlichen Dämpfung wirksam. Der normale Aufprall bleibt erhalten. Der alte Kontaktzustand wird hier nicht mehr gesetzt. Auf Asphalt greift sofort die normale Physik. Es gibt keine Mindestgeschwindigkeit. Sand und offene Schotter-Auslaufzone verwenden dasselbe Offroad-Modell.

Messung mit Team t13 im freien Modell, 120 Hz, ohne Verkehr. Aus 70,2 km/h 18 Schritte bremsen, danach Vollgas. Zeit ab Versuchsbeginn. Reproduktion mit `npm test -- tests/unit/bahrain-shoulder.test.js`.

| Abschnitt und Station | Zeit | bisher km/h | neu km/h |
|---|---:|---:|---:|
| Spitzkehrenausgang 2630 | 1 s | 31,59 | 63,54 |
| Sand 1460 | 1 s | 33,32 | 67,91 |
| Auslaufzone 3150 | 3 s | 31,10 | 88,67 |

Bei 32,4 bzw. 105,84 km/h an der Spitzkehre gab es 31 bzw. 43 Simulationsschritte mit Wandkontakt. Nach Gegenlenken ab Schritt 95 lag die Geschwindigkeit nach zwei Sekunden bei 90,26 bzw. 97,56 km/h. Auf der Geraden erreichte das Auto nach 54 Kontaktschritten wieder das reguläre Maximum von 115,69 km/h. Der Test vergleicht jeden freien Asphaltschritt mit dem normalen Integrator.

## Verfehltes Kampagnenziel

Nur ein endgültig gescheiterter Run zeigt „Ziel nicht erreicht“, Position, Ziel aus dem gespeicherten Ergebnis (Top 10, Top 8, Top 5 oder Sieg) und den Hinweis auf Bahrain. „Neuen Run in Bahrain starten“ öffnet die bestehende Bestätigung. Abbrechen erhält das Ergebnis. Erst die bestätigte Neuanlage nach der Fahrerauswahl ersetzt den Run samt lokalem Run-Archiv nach den bisherigen Regeln. Permanente Freischaltungen bleiben unberührt. Bei Speicherfehlern bleibt das Ergebnis zum erneuten Speichern oder Exportieren offen.

![Beispiel P11 bei Ziel Top 10 im mobilen Chromium-Test](gameplay-quality/run-loss-mobile.png)

## Italien

| Bisherige Riviera | Grand Prix |
|---|---|
| ![Vorher](italy/after-desktop-overview.jpg) | ![Nachher](gameplay-quality/gp-desktop-overview.jpg) |
| 3.348,14 Streckeneinheiten | 3.525,23 Streckeneinheiten (+5,3 %) |
| Kuppen mit 38 und 18 Einheiten | 15 und 8 Einheiten, weiche Übergänge bei Station 882–1710 und 1760–2240 |
| Wasser auch hinter der Rückführung | zusammenhängendes Hinterland im Norden und Westen, offene Küste im Süden und Osten |

1. **Grand Prix Circuit** beginnt auf der 282 Einheiten langen Geraden mit Tribüne, breiten Randzonen und schneller Kurvenfolge vor dem Bremspunkt zur Bucht.
2. **Riviera Village** verengt die Straße von rund 44 Einheiten im Startbereich auf rund 30 am Hafen. Pastellfassaden, Gärten, Palmen und Boote markieren die Promenade.
3. **Coastal Flow** führt über die flachere zweite Kuppe durch weite Bögen zurück. Zypressen und Oliventerrassen verbinden die Küste mit dem Hinterland. Das bestehende Wasser, die Material- und Schattenpipeline sowie die gebündelte Geometrie werden weiterverwendet.

| Startfeld | Promenade | Küstenbogen |
|---|---|---|
| ![Start](gameplay-quality/gp-desktop-grid.jpg) | ![Hafen](gameplay-quality/gp-desktop-marina.jpg) | ![Küste](gameplay-quality/gp-desktop-descent.jpg) |
| ![Start mobil](gameplay-quality/gp-mobile-grid.jpg) | ![Hafen mobil](gameplay-quality/gp-mobile-marina.jpg) | ![Küste mobil](gameplay-quality/gp-mobile-descent.jpg) |

### Fahrtests und Renderaufwand

`node scripts/measure-italy.js` vergleicht drei Expert-Felder je Kurs mit identischem automatisierten Spieler, t13/d012 und den Seeds 4171–4173. [Messwerte](gameplay-quality/italy-races.jsonl). Alle 78 Starts endeten nach drei Runden im Ziel, ohne Wandkontakt. Siegerzeiten bisher 93,57–93,67 s, neu 97,95–98,14 s. Im neuen Feld kamen alle bis 101,86 s an. Die Summe der je Messabschnitt mit Fahrzeugkontakt erfassten Fahrzeugrunden stieg von 76 auf 82. Beide Kontaktpartner können zählen. Die Zahl veränderter Plätze in Halbsekundenstichproben stieg von 77–89 auf 185–216 pro Rennen. Das ist ein Indikator für Bewegung im Feld, keine exakte Überholstatistik. Die globale Expert-KI blieb unverändert.

Mit `npm run serve:test` und `node scripts/review-italy.js 4173 gp both docs/gameplay-quality` fährt ein Tastaturpilot die Strecke mit Verfolgerkamera. Die Draufsicht nutzt dieselbe 3D-Szene. Elf Messpunkte pro Profil zeigen den Aufwand an charakteristischen Stellen, die Stationen unterscheiden sich zwischen den Kursen. Die Werte sind Median / Maximum.

| Chromium-Profil | Draw Calls | Dreiecke |
|---|---:|---:|
| [Desktop vorher](italy/after-desktop.json) | 146 / 159 | 55.235 / 89.637 |
| [Desktop nachher](gameplay-quality/gp-desktop.json) | 141 / 149 | 57.207 / 94.537 |
| [Mobil vorher](italy/after-mobile.json) | 130 / 142 | 43.785 / 65.950 |
| [Mobil nachher](gameplay-quality/gp-mobile.json) | 128 / 141 | 52.923 / 64.446 |

In beiden Chromium-Fahrten kamen alle 13 Fahrzeuge nach drei Runden mit gültiger Schlussrunde ins Ziel. Der Tastaturpilot benötigte 103,10 s auf Desktop und 105,66 s im mobilen Profil.

Desktop verwendet 960 × 540 auf mittlerer Qualität. Mobil verwendet 667 × 375 mit Touch-Emulation auf niedriger Qualität. Die mediane Geometrielast steigt mobil, der Spitzenwert sinkt. Desktop erreicht bei der Abfahrt 94.537 Dreiecke, am Messpunkt auf der Startgeraden 60.887. Die Grenze im Streckenwelten-Test gilt für dessen Startansicht. Die reduzierte Zeichnungsfrequenz im Test und Software-WebGL erlauben keine Aussage über Geräte-FPS oder Temperatur. Es gab keinen Test auf einem physischen Smartphone oder in echtem iOS Safari.

### Weitere Prüfungen

* Chromium bei 667 × 375 mit abgebrochenem und bestätigtem Rennneustart und Qualifying-Neustart nach Reload.
* Separater P11-Test mit vorbereitetem Ergebnis online und offline, inklusive verweigertem Schreibzugriff, Wiederholung, Fahrerwahl, Startfähigkeit und erstem Knoten Bahrain.
* Daten- und Streckengenerator, Fahrerillustrationen, 3D-Engine, Fahrflächenränder, Archivschutz und beide Offline-Builds. Die vollständigen Unit- und Browserläufe sind in den GitHub-Actions des zugehörigen PR einsehbar.
