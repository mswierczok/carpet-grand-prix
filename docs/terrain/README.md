# Streckenprofile, Brücken und Fortsetzen

## Rennbetrieb

Das Spiel versuchte beim Fortsetzen nach der „1“ erneut, den Start eines gewerteten Rennens verbindlich zu speichern. Bei einem Schreibfehler öffnete es wieder das Spielstandmenü. Die Startprüfung bleibt für einen noch ungesicherten Start aktiv. Während einer laufenden Fahrt meldet das HUD Fehler und der bestehende automatische Speichervorgang versucht es nach fünf Sekunden erneut. Beim Schließen mit Fortsetzen wechselt das ausgeblendete Menü auf seine Hauptansicht. Die Eingaben vom Countdown bleiben erhalten. Bei anhaltenden Schreibfehlern vor Verlassen des Tabs die Sicherung exportieren.

Der Browser-Test sperrt das Schreiben des Run-Schlüssels im laufenden Rennen, prüft zweimal die „1“, das geschlossene Dialogfenster, die verborgene Save-Ansicht und die weitere Rennzeit. Danach erlaubt er das Schreiben wieder und prüft das gespeicherte Rennen. Das reproduziert einen Auslöser. Die Originaldaten des gemeldeten Russland-Rennens liegen nicht vor. In einem separaten Russland-Lauf mit Seed 42 ließ sich das exportierte Wochenende im Sekundentakt ohne Validierungsfehler prüfen.

Der Boost sitzt links über der Lenkung. Die CSS-Regeln für `#fireRocket` verwenden den sicheren linken Rand und einen vertikalen Zusatzabstand von 84, 102 bzw. 96 CSS-Pixeln je nach Viewport. Der Mobiltest drückt Lenkung, Gas und Rakete gleichzeitig. Keine Änderung an der Ausrüstung.

## Werte und Versionen

- Neue Wochenenden wählen über `latestCircuit` Bahrain V2 oder Korea V3. Restaurierte Wochenenden behalten ihre Version. Die Vorschau berücksichtigt auch begonnene und abgeschlossene Rennen.
- In `scripts/build-france-v2.js` stehen die Profile als [Beginn, Hochpunkt, Ende des Plateaus, Ende, Höhe] in Streckeneinheiten. Bahrain hat zwei Wellen von 1380 bis 1520 und 1520 bis 1670 mit Höhen 3,8 und 4,6. Korea steigt von 10 bis 215 auf 18, bleibt bis 675 erhöht und fällt bis 1075 ab. Die Kosinusübergänge haben an den Enden keine Steigung. Die Hangkomponente wirkt über den vorhandenen Fahrwiderstand für alle Fahrzeuge. Brücken behalten ihre eigene Höhenfunktion.
- Korea behält den Uhrzeigersinn und die Länge. Der erste Stützpunkt mit x < 190 und y < 302 auf der linken Diagonale bildet den neuen Nullpunkt. Das Skript dreht beide Kreuzungsstationen um denselben Bogenlängenanteil und erzeugt die Brückengrenzen neu. Sektorgrenzen liegen bei 34 und 62 Prozent. Änderungen an veröffentlichten Profilen brauchen eine neue Version. Mit `node scripts/build-france-v2.js` generieren und mit `npm run check:arcade-data` prüfen.
- In `src/rendering/calendar-world3d.js` regeln `skyline` die Bauplätze, Gebäudehöhen und den Felskamm, `viaduct` den Turmfaktor 2 und die Pfeilerpositionen. Die Ziegelwände beginnen sieben Einheiten außerhalb des Brückenplateaus. Die Kathedrale hat den Mittelpunkt (838, 306) und eine reservierte Grundfläche von 128 × 112. Sie erhält einen eigenen Abstandstest vor der weiteren Dekoration. Die Böschungsbreite pro Höheneinheit in `Terrain3D.embankment` beträgt für Russland 0,075, Korea 0,48 und Bahrain 2,5. Dekoration ändert keine Kollisionskörper.

## Vergleich gegen f22d3e8b

Jeweils `node scripts/measure-expert.js race5 bahrain,korea 42,4171 grid` für die alten Strecken und `node scripts/measure-expert.js terrain bahrain,korea 42,4171 grid` für die neuen. Technischer Pilot, Experte, Qualifikation und drei Runden, 120 Hz Physik, 30 Hz Eingaben. Keine geänderten KI-Werte oder Fahrzeugparameter. Alle 13 Fahrzeuge im Ziel. Der automatisierte Redwood startete und endete jeweils auf P13. Aus dieser Stichprobe lässt sich keine menschliche P8-Quote ableiten.

| Siegerzeit (s) | Seed | vorher | nachher |
|---|---:|---:|---:|
| Bahrain | 42 | 96,831 | 96,790 |
| Bahrain | 4171 | 96,444 | 96,438 |
| Korea | 42 | 103,227 | 103,810 |
| Korea | 4171 | 103,422 | 103,876 |

## Aufnahmen aus WebGL

Chromium mit Software-WebGL und emuliertem Mobilviewport. Keine Messung auf einem echten iPhone oder in Safari.

![Bahrain](dunes.webp)
![Korea Innenstadt](chromium-korea-downtown.webp)
![Korea Hochstraße](chromium-korea-ridge.webp)
![Russland Rampen](chromium-russia-arch.webp)
![Russland Kathedrale](chromium-russia-cathedral.webp)
![Mobile Bedienung](boost.webp)
