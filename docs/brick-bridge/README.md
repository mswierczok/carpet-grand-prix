# Russland – Backsteinbrücken

![Seitenansicht aus der WebGL-Szene](arches.webp)

Die beiden Überführungen greifen die Spitzdächer, offenen Arkaden und
abgesetzten Sockel der Fotovorlage auf. Die Straße unter den Bögen
bleibt frei. Die Spielzeugwelt behält ihren Holzboden.

| Auf der Rampe | Durchfahrt |
|---|---|
| ![Auffahrt](deck.webp) | ![Untere Ebene](passage.webp) |

Die statischen Bauteile in `calendar-world3d.js` folgen der bestehenden
Brückengeometrie. `viaduct` bestimmt die Bogenhöhe (`rise`), Turmhöhe
(`cap`) und Farbpalette. Die Abstandsprüfung berücksichtigt beide Straßen.
In der 2D-Ansicht übernimmt die Deckkante den Backsteinton.

Im mobilen Chromium-Test der Russland-Startansicht stieg die Dreieckszahl
von 65.963 auf 82.419 bei gleichbleibend 147 Zeichenaufrufen. Das sind
Szenenmesswerte, keine Bildraten auf einem realen Smartphone.

Zum Wiederholen nach dem Offline-Build und dem Bau der Kalendergalerie

```sh
CGP_ENV_ARTIFACT_DIR=dist/bridge CGP_ENV_TEST_IDS=russia npx playwright test tests/browser/calendar-environments.spec.js --project=chromium --project=mobile-chromium
```
