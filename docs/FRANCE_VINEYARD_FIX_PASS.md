# Frankreich V3 · Weinbergtal

Ab der ersten Kurve wachsen Reben auf beiden Seiten der Strecke. Die Pflanzung folgt der Auffahrt, teilt sich vor dem Kellertor und begleitet die Straße noch nach der Zusammenführung. Für den Taleindruck wurden die Hänge angehoben. Die Fahrbahn behält ihr Höhenprofil und ihre Breite.

## Aus der Verfolgerkamera

Links steht jeweils der ursprüngliche Stand `b422bf5`, rechts die überarbeitete Umgebung. Die Bilder zeigen ein per Tastaturpilot gefahrenes Rennen im emulierten Querformat mit 667 × 375 Pixeln auf „low“. Die Stationswerte bezeichnen die Entfernung ab der Zeitlinie in Welteinheiten. Die Messung erfolgt beim ersten Überschreiten der Zielstation. Daher können sich Position, Verkehr und Rennzeit zwischen zwei Aufnahmen leicht unterscheiden.

| Stelle | Vorher | Nachher |
|---|---|---|
| Anfahrt · 60 | ![Anfahrt · 60 vorher](france-vineyard/before-mobile-approach.jpg) | ![Anfahrt · 60 nachher](france-vineyard/after-mobile-approach.jpg) |
| Erste Kurve · 164 | ![Erste Kurve · 164 vorher](france-vineyard/before-mobile-bend.jpg) | ![Erste Kurve · 164 nachher](france-vineyard/after-mobile-bend.jpg) |
| Aufstieg · 255 | ![Aufstieg · 255 vorher](france-vineyard/before-mobile-climb.jpg) | ![Aufstieg · 255 nachher](france-vineyard/after-mobile-climb.jpg) |
| Teilung · 377 | ![Teilung · 377 vorher](france-vineyard/before-mobile-fork.jpg) | ![Teilung · 377 nachher](france-vineyard/after-mobile-fork.jpg) |
| Terrassen · 535 | ![Terrassen · 535 vorher](france-vineyard/before-mobile-terraces.jpg) | ![Terrassen · 535 nachher](france-vineyard/after-mobile-terraces.jpg) |
| Tal · 686 | ![Tal · 686 vorher](france-vineyard/before-mobile-valley.jpg) | ![Tal · 686 nachher](france-vineyard/after-mobile-valley.jpg) |
| Nach der Zusammenführung · 927 | ![Nach der Zusammenführung · 927 vorher](france-vineyard/before-mobile-merge.jpg) | ![Nach der Zusammenführung · 927 nachher](france-vineyard/after-mobile-merge.jpg) |
| Nordgerade · 1085 | ![Nordgerade · 1085 vorher](france-vineyard/before-mobile-outlook.jpg) | ![Nordgerade · 1085 nachher](france-vineyard/after-mobile-outlook.jpg) |

<details>
<summary>Desktop mit 960 × 540 Pixeln auf „medium“</summary>

| Stelle | Vorher | Nachher |
|---|---|
| Anfahrt · 60 | ![Anfahrt · 60 vorher](france-vineyard/before-desktop-approach.jpg) | ![Anfahrt · 60 nachher](france-vineyard/after-desktop-approach.jpg) |
| Erste Kurve · 164 | ![Erste Kurve · 164 vorher](france-vineyard/before-desktop-bend.jpg) | ![Erste Kurve · 164 nachher](france-vineyard/after-desktop-bend.jpg) |
| Aufstieg · 255 | ![Aufstieg · 255 vorher](france-vineyard/before-desktop-climb.jpg) | ![Aufstieg · 255 nachher](france-vineyard/after-desktop-climb.jpg) |
| Teilung · 377 | ![Teilung · 377 vorher](france-vineyard/before-desktop-fork.jpg) | ![Teilung · 377 nachher](france-vineyard/after-desktop-fork.jpg) |
| Terrassen · 535 | ![Terrassen · 535 vorher](france-vineyard/before-desktop-terraces.jpg) | ![Terrassen · 535 nachher](france-vineyard/after-desktop-terraces.jpg) |
| Tal · 686 | ![Tal · 686 vorher](france-vineyard/before-desktop-valley.jpg) | ![Tal · 686 nachher](france-vineyard/after-desktop-valley.jpg) |
| Nach der Zusammenführung · 927 | ![Nach der Zusammenführung · 927 vorher](france-vineyard/before-desktop-merge.jpg) | ![Nach der Zusammenführung · 927 nachher](france-vineyard/after-desktop-merge.jpg) |
| Nordgerade · 1085 | ![Nordgerade · 1085 vorher](france-vineyard/before-desktop-outlook.jpg) | ![Nordgerade · 1085 nachher](france-vineyard/after-desktop-outlook.jpg) |

</details>

## Gelände und Ausrichtung

Bisher liefen im westlichen Weinberg kurze, wellige Streifen in einer festen Richtung über das Gelände. In der Abfahrt standen sie dadurch teilweise fast quer zur Straße. Die Auffahrt lag auf einer offenen Stützkonstruktion. Die neue Geometrie in `src/rendering/france3d.js` spannt je neun Pflanzterrassen vom äußeren Straßenrand zu zwei geschwungenen Kämmen. Alle Reihen eines Hangs verwenden dasselbe Profil. Die äußeren Reihen erhalten längere Segmente. Unterschiedliche Abstände, Erdfarben, Zypressen und leichte Höhenvariationen unterbrechen das Muster. Pfähle und Trauben sitzen auf der dem Weg zugewandten Seite.

Zwischen den Straßen laufen die Reben als Höhenlinien über eine Kuppe. Deren Höhe bezieht sich auf das Gefälle der Straße. So fächern die Reihen am Tor nicht zu einem spitzen Keil auf. Die Treppen am Hangfuß und die Natursteinflächen verwenden die bestehenden Geländematerialien mit Normalen-, Rauheits- und AO-Texturen. Der Keller behält seine Fahr- und Kameralogik.

Die äußeren Hänge reichen von Station 118 bis 1460, also über 1.342 Einheiten. Der erste Bogen beginnt ungefähr bei 125. Die Anzahl instanzierter Rebenstücke steigt von 1.372 auf 1.685. An 12 von 12 geprüften Querschnitten liegen nun auf beiden Seiten Reihen innerhalb von 21 Einheiten hinter dem äußeren Rand. Vorher erfüllte kein geprüfter Querschnitt dieses Kriterium.

| Station | Abstand links / rechts vorher | Abstand links / rechts nachher | Höchste Reben links / rechts vorher | Höchste Reben links / rechts nachher |
|---|---:|---:|---:|---:|
| 125 | – / – | 5,1 / 7,3 | – / – | 4,4 / 3,5 |
| 255 | 131,4 / – | 5,6 / 8,7 | 18,8 / – | 102,6 / 82,2 |
| 535 | 87,4 / 21,6 | 5,0 / 16,0 | −27,1 / 58,6 | 88,3 / 100,3 |
| 685 | 24,9 / 26,5 | 7,7 / 15,5 | 4,0 / 55,8 | 90,2 / 102,4 |
| 1085 | – / – | 4,0 / 7,6 | – / – | 60,8 / 92,6 |

Gemessen wurden die Mittelpunkte der Rebenstücke, jeweils bis 13 Einheiten längs und bis 165 Einheiten seitlich außerhalb des Randes. Im geteilten Abschnitt ist der rechte Bezug der äußere Rand des Kellerwegs. Die Höhen sind relativ zur Straßenhöhe der Station. Ein negativer Wert bedeutet eine Pflanzung unterhalb der Straße. Ein Strich bedeutet, dass es im Messfenster keine Reihe gab. Die Abweichung der nächsten linken Reihe von der örtlichen Fahrtrichtung sank bei 535 von 53,2° auf 0,5° und bei 685 von 70,9° auf 6,0°.

## Sichtweite und Detailwechsel

Die Weinberge entstehen beim Aufbau der Szene. Die Messung ergab keinen Hinweis auf nachgeladene Reben. Der leere Abschnitt vor der Teilung, offene Stirnflächen der Fernmodelle und späte gruppenweise Detailwechsel wirkten aus der Kamera wie nachträgliches Erscheinen.

- Die Grundstücke für Reben und Holzdetails in `src/rendering/worlds3d.js` messen jetzt 24 statt 64 Einheiten pro Seite. Die Sichtprüfung berücksichtigt ihre reale Höhenlage. Nah- und Fernmodell teilen dieselbe Laubschattierung und haben geschlossene Stirnflächen.
- Auf „low“ beginnt die Nahdarstellung bei 105 statt 67 Einheiten zur Gruppenmitte, auf „medium“ bei 130 statt 105. Der Rückwechsel erfolgt 16 Einheiten später. Der Nebel beginnt bei 125 statt 88 und reicht bis 680 beziehungsweise 760 statt 640. Die Kamera selbst bleibt unverändert.
- Für die Messung fährt die Prüfkamera in Dreierschritten von Station 0 bis 1410. Gezählt wird ein Wechsel, wenn der Mittelpunkt einer zuvor als Fernmodell übergebenen Instanz bei der Umschaltung auf das Nahmodell im Bild liegt. Die Grenze von 70 Einheiten erfasst besonders späte Wechsel. Die Einzelabstände weichen wegen der Gruppierung vom Schaltabstand ab.

| Profil | Sichtbare Wechsel vorher / nachher | Davon näher als 70 | Kleinster Kameraabstand | Höchste Dreieckszahl nur für Reben |
|---|---:|---:|---:|---:|
| Low | 48 / 751 | 7 / 0 | 59,4 / 86,4 | 14.060 / 13.816 |
| Medium | 175 / 909 | 0 / 0 | 70,2 / 111,9 | 21.228 / 15.390 |

Die Gesamtzahl der sichtbaren Wechsel steigt mit der dichteren Bepflanzung und dem größeren Nahbereich. Der späteste Wechsel erfolgt weiter voraus. In beiden Profilen prüft das Skript zusätzlich alle in die Kamera projizierten Mittelpunkte bis 500 Einheiten. Von 111.551 Stichproben vorher und 163.110 nachher pro Profil fehlte keine im Instanzpuffer. Das prüft die Übergabe an den Renderer. Verdeckung durch andere Objekte und die Wahrnehmbarkeit einzelner Wechsel lassen sich daraus allein nicht ablesen.

## Freiraum und Startansicht

4.218 senkrechte Strahltests auf Haupt- und Kellerweg fanden keine Überschneidung mit den beiden Gelände- und Steinmeshes zwischen 0,5 und 17 Einheiten über der Straße. Geprüft wurden alle drei Einheiten die Mitte sowie zwei äußere Spuren. Das ist eine Stichprobe der Darstellung. Fahrphysik und Kollisionsgrenzen haben sich nicht geändert.

Der erste Desktop-Test der neuen Hänge überschritt das Startbudget mit 100.421 Dreiecken. Aus der niedrigen Kamera auf der Südgeraden verdeckt der erste Rücken den unteren Abschnitt hinter der Kuppe. Dort spart der Renderer jetzt die komplett im verdeckten Bereich liegenden Dreiecke aus. Die Reben bleiben sichtbar. Die Optimierung endet vor dem ersten Bogen und greift weder in der Übersicht noch beim vollständigen Schattenaufbau auf „high“.

Für die Gegenprobe wurde die Verdeckung in einer temporären Browserkopie ein- und ausgeschaltet. Auf „low“ stimmten die RGB-Werte bei 500 × 281 internen Pixeln in allen elf verglichenen Posen überein. Je nach Pose entfielen 9.532 bis 14.106 Dreiecke. Die Prüfung umfasst die Stationen −200, −118, −100, −22, 0 und 28 mit mehreren seitlichen Versätzen bis zu 25 Einheiten.

Der reguläre WebGL-Test mit automatischer Grafikqualität prüft die Startansicht getrennt von den acht Rennbildern. Beide Profile bestanden die Grenzen von 190 Zeichenaufrufen, weniger als 90.000 Dreiecken und 160 Geometrien.

| Startansicht | Zeichenaufrufe | Dreiecke | Geometrien |
|---|---:|---:|---:|
| Chromium Desktop | 145 | 74.688 | 111 |
| Mobile Chromium | 144 | 62.478 | 110 |

## Kosten im Rennen

Chromium 155.0.8059.79 mit SwiftShader. In jeder Zeile stehen Median und Maximum der acht Aufnahmepunkte. Die Maxima der einzelnen Spalten müssen nicht an derselben Stelle auftreten.

| Profil | Stand | Zeichenaufrufe | Dreiecke | Geometrien | Texturen |
|---|---|---:|---:|---:|---:|
| Desktop | vorher | 125 / 140 | 60.160 / 78.541 | 118 / 120 | 32,5 / 33 |
| Desktop | nachher | 123,5 / 138 | 60.316,5 / 88.587 | 118,5 / 120 | 32,5 / 33 |
| Mobil | vorher | 125 / 140 | 57.105,5 / 78.145 | 118 / 120 | 30,5 / 31 |
| Mobil | nachher | 124 / 138 | 58.586 / 86.626 | 118,5 / 120 | 30,5 / 31 |

Die Teilung ist in beiden Profilen die aufwendigste der acht Rennansichten. Die maximale Dreieckszahl steigt hier mobil um 10,9 % und am Desktop um 12,8 %. Im Median der acht Punkte beträgt der Mehraufwand 2,6 % beziehungsweise 0,3 %. Die maximalen Geometrie- und Texturzahlen bleiben gleich.

Für die zwei Zeitstichproben lief nach dem ersten Aufbau des Bilds je dreimal derselbe Renderaufruf. Die Zeiten in Millisekunden enthalten das synchrone Auslesen eines Pixels und die Playwright-Kommunikation. Angegeben sind Median und Maximum.

| Profil | Stand | Aufstieg | Terrassen |
|---|---|---:|---:|
| Desktop | vorher | 3.887 / 3.964 | 3.213 / 3.639 |
| Desktop | nachher | 2.745 / 2.985 | 4.034 / 4.318 |
| Mobil | vorher | 1.063 / 1.158 | 817 / 903 |
| Mobil | nachher | 938 / 1.025 | 924 / 930 |

Am Aufstieg waren die synchronen Abrufe kürzer, an den Terrassen länger. Die Software-Rasterung auf der geteilten CPU schwankt stark. Diese Zeiten sind weder Spiel-FPS noch ein Benchmark einer Smartphone-GPU. Es gab keinen Test auf einem physischen Telefon oder in mobilem Safari.

## Nachvollziehen

- [Desktop vorher](france-vineyard/before-desktop.json) und [nachher](france-vineyard/after-desktop.json), [Querformat vorher](france-vineyard/before-mobile.json) und [nachher](france-vineyard/after-mobile.json)
- [Querschnitte und Detailwechsel vorher](france-vineyard/before-survey.json) und [nachher](france-vineyard/after-survey.json)
- Mit `node scripts/measure-vineyard.js --check` die Kamera- und Freiraumprüfung ausführen. Für die Vergleichsmessung im Arbeitsverzeichnis von `b422bf5` dasselbe Skript aus dem neuen Stand ohne `--check` aufrufen. Das Skript liest die Renderingmodule aus dem Arbeitsverzeichnis.
- Für die Aufnahmen `npm run serve:test` starten. In einem zweiten Terminal `node scripts/review-vineyard.js 4173 after both /tmp/france-review` ausführen. Für die Ausgangsversion denselben Aufnahmebefehl mit dem Port des alten Testservers und der Kennung `before` verwenden. Der Browserpfad lässt sich über `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` setzen.
- Der Testpilot fährt die erste Runde des regulären Rennens mit t13. Die Testkopie überspringt zwischen den Aufnahmepunkten WebGL-Ausgaben und setzt die normale Verfolgerkamera an der erreichten Rennposition zurück. Die Physik läuft weiter. Die Aufnahmen zeigen reale Fahrsituationen, keine lückenlose Videoaufzeichnung.
- Für den WebGL-Starttest `CGP_ENV_TEST_IDS=france CGP_ENV_ARTIFACT_DIR=/tmp/verified-vineyard npx playwright test tests/browser/calendar-environments.spec.js -g '21 Themen' --project=chromium --project=mobile-chromium` ausführen.
