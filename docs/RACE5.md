# Expertenrennen und Streckenhöhen

Für neue Expertenwochenenden in Bahrain, Korea und Japan wählt die Kampagne
`linePlan: 5`. Der Rennplan basiert auf Racecraft 3 und Plan 4.
Die Qualifikation verwendet weiter dessen unveränderte Fahrentscheidungen.
England bleibt auf Plan 4, Russland behält sein bisheriges Fahrmodell.
Motor, Grip, Aufholhilfe, Items und Spielersteuerung bleiben unverändert.

## Feinabstimmung

In `src/racing/ai-difficulty.js` steuert `raceLines` je Strecke die
Überholbereitschaft (`passingConfidence`), den Bremspunkt (`brakeDistance`)
und den Folgeabstand (`followingGap`). In `openingRace` sinken die Faktoren
für Brems- und Kurvenstreuung von 0,42 auf 0,25 und für die Fehlerhäufigkeit
von 0,65 auf 0,48. Fahrerunterschiede bleiben erhalten.
Nach dem Überholen beendet `src/racing/opponents.js` die Haltezeit auf der
längeren Angriffslinie früher, wenn der überholte Gegner mehr als
`clearGap` (22 Streckeneinheiten) zurückliegt, keine Überlappung oder
Abwehr vorliegt und die freie Rückkehr günstiger ist.

## Vergleich

Je zwei Seeds, 13 Fahrzeuge, drei Runden, automatischer Redwood-Pilot,
30 Hz Eingaben und 120 Hz Physik. Plan 4 heißt hier pressure bzw. deep
auf dem neuen Japan-Profil. Beide Pläne fahren pro Strecke dasselbe Layout.
Der Bericht prüft identische Qualifikationsergebnisse. Zeiten in Sekunden.
R2–3 mittelt die beiden fliegenden Runden der drei schnellsten KI-Qualifikanten,
auch wenn sie zurückfallen. Streuung ist der mittlere absolute Unterschied
zwischen diesen Runden. Kontakte zählen das ganze Feld.

```sh
node scripts/measure-expert.js pressure bahrain,korea 42,4171 grid
node scripts/measure-expert.js deep japan 42,4171 grid
node scripts/measure-expert.js race5 bahrain,korea,japan 42,4171 grid
node scripts/report-race5.js
```

| Kurs / Plan | Q1 | Sieg | P3 | R2–3 | Differenz zu Q | Streuung | Kontakte |
|---|---:|---:|---:|---:|---:|---:|---:|
| bahrain / pressure | 31.613 | 96.456 | 98.736 | 32.154 | 0.519 | 0.329 | 53.000 |
| bahrain / race5 | 31.613 | 96.638 | 98.143 | 31.887 | 0.252 | 0.067 | 53.500 |
| korea / pressure | 34.017 | 103.442 | 104.963 | 34.290 | 0.233 | 0.219 | 38.000 |
| korea / race5 | 34.017 | 103.325 | 104.701 | 34.175 | 0.118 | 0.204 | 38.000 |
| japan / deep | 38.405 | 116.343 | 117.789 | 38.536 | 0.087 | 0.113 | 69.500 |
| japan / race5 | 38.405 | 116.321 | 117.555 | 38.474 | 0.025 | 0.109 | 43.000 |

Die drei schnellsten Qualifikanten verlieren auf allen drei Kursen weniger Zeit
gegenüber ihrer eigenen Qualifikation. In Bahrain ist P3 im Mittel 0,593 s
früher im Ziel, der Sieger jedoch 0,182 s später. Priorität hatte die
konstantere Spitzengruppe. Korea nutzt eine längere Vorschau (`look`),
Japan eine leicht geänderte Liniengewichtung (`pathBias`). Dort fällt
der Zeitgewinn klein aus. Zwei Seeds sind ein technischer Vergleich,
keine Vorhersage für menschliche Platzierungen.

## Strecken

Japan V4 übernimmt Verlauf, Sektoren, Engstellen und Startlinie von V3.
Der Generator `scripts/build-france-v2.js` setzt `depth` von 16 auf 33 und
`ramp` von 145 auf 175. Die längeren Rampen verbinden die tiefere Kurve
mit der Matte, die Steigung wirkt über die vorhandene Fahrphysik.
31 Einheiten Durchfahrt plus zwei Einheiten Dach schließen auf Bodenhöhe ab.
Leitstreifen markieren den Kurvenverlauf. Die Vorschau folgt der Version
des Wochenendes. Gespeicherte V3-Strecken und ältere Rennpläne behalten
ihre Kennung und ihr Profil.

Russland erhält an beiden Kreuzungen farblich abgesetzte Träger,
Geländer, Querstreben und Pfeiler mit Abstand zur Fahrbahn. In
`src/rendering/calendar-world3d.js` bestimmt `viaduct` die Farben und
Abmessungen. Die Überführungen folgen der vorhandenen Brückenhöhe.
Der 2D-Modus zeichnet ebenfalls die Ebenen getrennt. Fahrbahn und
Kollisionen bleiben unverändert.

Mobile Chromium-Emulation in WebGL, kein Hardwaretest auf einem iPhone.

| Japan | Russland |
|---|---|
| ![Einfahrt](race5/japan-entry.webp) | ![Rampe](race5/russia-entry.webp) |
| ![Kurve](race5/japan-passage.webp) | ![Durchfahrt](race5/russia-passage.webp) |
| ![Japan Desktop](race5/japan-desktop.webp) | ![Russland Desktop](race5/russia-desktop.webp) |
