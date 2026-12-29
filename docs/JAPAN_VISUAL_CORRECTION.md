# Japan bei Regen und Schneedrift in Russland

Ausgangsstand ist [53e7157](https://github.com/mswierczok/carpet-grand-prix/commit/53e7157f90a1bf4e1aad4687edc9807dcc3e785f). Neue Wochenenden in Russland und auf Japan-Kurs 4 verwenden `landscape: 4`. Bereits gespeicherte Wochenenden behalten ihr bisheriges Fahrmodell und ihre Wegbreiten. Der japanische Stadtumbau ist auch in der alten Ansicht sichtbar.

## Japan

| Perspektive | Bisher | Neu |
|---|---|---|
| Hauptstraße, mobil | ![Kurve vorher](world-v4/v44-urban-before/japan-mobile.jpg) | ![Kurve heute](world-v4/v44-urban-after/japan-mobile.jpg) |
| Verfolgung | ![Straße vorher](world-v4/v44-urban-before/japan-chase.jpg) | ![Straße heute](world-v4/v44-urban-after/japan-chase.jpg) |
| Kreuzung | ![Kreuzung vorher](world-v4/v44-urban-before/japan-cross.jpg) | ![Kreuzung heute](world-v4/v44-urban-after/japan-cross.jpg) |
| Abzweig | ![Abzweig vorher](world-v4/v44-urban-before/japan-fork.jpg) | ![Abzweig heute](world-v4/v44-urban-after/japan-fork.jpg) |
| Unterführung | ![West vorher](world-v4/v44-urban-before/japan-under.jpg) | ![West heute](world-v4/v44-urban-after/japan-under.jpg) |
| Zusammenführung | ![Ausfahrt vorher](world-v4/v44-urban-before/japan-exit.jpg) | ![Ausfahrt heute](world-v4/v44-urban-after/japan-exit.jpg) |

**Bildrichtung.** Wie in der Vorlage rahmen dunkle, hohe Häuser die Sicht ein. Zusammenhängende Ladenfronten teilen sich die Ecken entlang der Straße im Abstand von rund 23 Spieleinheiten. Die Obergeschosse springen unterschiedlich weit vor. Pfeiler, Fensterteilungen, Vordächer, dunkle Fugen, Gehwege und verglaste Fußgängerbrücken erzeugen Tiefenstaffelung. Kreuzung, Portale und Sicherheitsabstände zu benachbarten Kurven bleiben offen. Die Hauptstraße hat ihre bisherige Fahrbreite. Die vorgezogenen Schilder verengen den optischen Raum.

**Licht und Nässe.** Der Fahrbahnshader nutzt die Positionen der Lichtquellen in zwei schmalen Texturzeilen für die beiden Straßenseiten. Die Spiegelbilder enthalten 52 % der Farbinformation, der Rest ist Helligkeit. Schmale, versetzte Lichtzüge ersetzen breite Farbfelder. Warmweiß und Türkis dominieren, Rot und Rosa setzen Akzente. Zwei Körnungsskalen modulieren Normalen und Glanz des Wasserfilms. Pfützen zeigen zusätzlich Regentropfen. Das ist eine mobile Näherung ohne zweite Szenenaufnahme. Einzelne Fahrzeuge und Gebäude spiegeln sich daher nicht geometrisch exakt. Kontinuierliche Regenstriche, lokaler Lichtdunst an Schildern und Ampeln sowie Tiefennebel verbinden die Vorder- und Hintergrundbeleuchtung. Der [rechte Bestandstunnel](world-v4/v44-urban-after/japan-tunnel.jpg) und die Unterführung bleiben vor Regen geschützt.

### Westschleife

Die beiden Wände sind jetzt **30 statt 20 Spieleinheiten** voneinander entfernt, also **9 statt 6 m** bei 0,3 m pro Einheit. Einfahrt, Deck, Wände, Spurbegrenzung, Kamerafreiraum und Kontrolltor folgen der halben Breite 15. Die Achse beginnt und endet bei −18,5 statt −15. Die KI zielt zur Einfahrt zunächst auf −14. Auf der Geraden vor dem Abzweig greift die seitliche Trennwand noch nicht.

| Anfahrt (Einheiten/s) | Hauptweg (s) | West bisher (s) | West neu (s) |
|---|---:|---:|---:|
| 65 | 13,658 | 13,617 | 13,533 |
| 85 | 13,525 | 13,025 | 13,033 |
| 100 | 13,492 | 12,958 | 12,983 |

[Vorher](world-v4/west-loop.json) und [nachher](world-v4/wide-loop.json) zwischen Station 864 und 2305. Der Spielerplatz t13 wird per Eingabeskript gefahren. Sechs Solodurchfahrten, dann zwei Expert-Rennen mit je 13 Fahrzeugen über drei Runden. Alle kamen ins Ziel. Solo ist die Unterführung leicht schneller, beim höchsten Starttempo mit einem Wandkontakt-Sample. Im Verkehr fuhr t13 im Median 13,917 s oben (4 Passagen) und 14,033 s unten (2). Die KI brauchte 14,000 s oben (58) und 13,550 s unten (14). Bei den 16 unteren Passagen wurden keine Wandkontakte abgetastet. Der Vorteil hängt von der Anfahrt und dem Verkehr ab. Die wenigen Spielerpassagen erlauben keine allgemeine Aussage über menschliche Bestzeiten.

## Russland

### Achsen und Gegenlenkung

Die Schneephysik rechnet vor der normalen Begrenzungsprüfung mit 120 Hz. Lenkwunsch, Fahrzeugausrichtung und Geschwindigkeitsvektor sind getrennt. Vorder- und Hinterachse berechnen die Seitenkraft aus Schräglauf und Giergeschwindigkeit. Bei hohem Tempo und größerem Einschlag verliert die Hinterachse progressiv bis zu 65 % ihrer Seitenkraftreserve. Der Kraftunterschied beeinflusst die Gierreaktion, die Summe verändert den Bewegungskurs. Die Gegenlenkung wirkt auf die Vorderradkraft und auf die dargestellten Räder. Das Modell ist eine gedämpfte Arcade-Näherung mit begrenzter Gierrate. Es versetzt das Auto nicht auf die Ideallinie.

**Prüfstand bei konstant 102,6 km/h.** Nach 0,35 s bei 120 Hz. Positive Eingabe ist rechts, der Driftwinkel ist Ausrichtung minus Bewegungskurs. Für diesen Vergleich hält das Messskript den Betrag der Geschwindigkeit konstant und entfernt die Wände. Im Rennen bleiben Randwiderstand und Begrenzungen aktiv.

| Fläche | Eingabe | Vorderrad ° | Drift ° | Gier °/s | Quer m/s |
|---|---:|---:|---:|---:|---:|
| Schnee | +0,12 | +1,35 | 0 | +15,21 | 0 |
| Schnee | +0,55 | +6,16 | +2,03 | +76,75 | −1,01 |
| Schnee | −0,55 | −6,16 | −2,03 | −76,75 | +1,01 |
| Schnee | +0,95 | −4,48 | +10,21 | +126,13 | −5,05 |
| Schnee | −0,95 | +4,48 | −10,21 | −126,13 | +5,05 |
| Eis | +0,95 | −15,49 | +20,43 | +103,54 | −9,95 |

Bei Freigabe der Lenkung nach 0,4 s fällt der starke Rechtsdrift bis Sekunde 1,21 auf 0,03° im Schnee, auf Eis bleiben 5,60°. [Zeitreihen](world-v4/snow-constant.json). Die KI berücksichtigt den Schlupf bei ihrer Lenkanforderung und nimmt bei starkem Ausbrechen Geschwindigkeit heraus. Ihre Kräfte, Flugbahn und Gegenlenkung folgen denselben Regeln. Die Vorderräder der Gegner bewegen sich im vorhandenen Sammelmesh. Spurrillen folgen den vier Radpositionen. Die Pulverschneefahne wächst mit Seitenschlupf, Anstieg und Landung.

### Fünf Schneerampen

| Station | Versatz | Länge × Breite (Spieleinheiten) | Nennhöhe (m) |
|---:|---:|---:|---:|
| 1120 | −4 | 38 × 28 | 0,585 |
| 1725 | +6 | 34 × 26 | 0,495 |
| 2190 | −7 | 42 × 30 | 0,630 |
| 3105 | +3 | 36 × 28 | 0,540 |
| 3515 | −3 | 40 × 26 | 0,579 |

Das gemeinsame Höhenprofil verzieht Scheitel und Ränder mit mehreren Wellen. Die Schneedecke nutzt dieselben Spurnormalen, Glanzvariationen und Baumschatten wie die Straße. Die Prüfung umfasst beide Viadukte inklusive Anstiegen und den Korridor beider Unterquerungen. Der kleinste freie Abstand entlang der Strecke beträgt über 115 Einheiten bis zum Brückenbereich und über 261 bis zur Unterquerung. Die Kuppen lassen sich seitlich umfahren.

Die Vertikalgeschwindigkeit aus der Anfahrt ist auf 6,6 Einheiten/s begrenzt. Im Flug bleiben horizontale Geschwindigkeit und Giergeschwindigkeit ohne Reifenkraft erhalten. Es entstehen keine neuen Kontaktspuren. Beim Aufsetzen steigt die Haftung über 0,24 s an. Der Checkpoint enthält Giergeschwindigkeit, Lenkwinkel, Haftungsverlust und Flugzustand. Ein Test lädt mitten im Sprung und vergleicht den nächsten Physikschritt.

[Freies Expert-Rennen](world-v4/snow-drive.json) mit 13 Teilnehmern und drei Runden, Messung bei 30 Hz. 163 erfasste Flüge, davon 11 am skriptgesteuerten Spielerplatz. Alle im Ziel nach 141,317 s. An der ersten Rampe flog t13 von Station 1121,03 bis 1153,26 (0,30 s, 9,67 m). Die KI t01 flog von 1119,57 bis 1155,71 (0,33 s, 10,84 m). Beide landeten auf Höhe null.

| Anfahrt | Flug | Landung | Drift |
|---|---|---|---|
| ![Anfahrt](world-v4/v44-winter/russia-chase.jpg) | ![Sprung](world-v4/v44-winter/russia-jump.jpg) | ![Landung](world-v4/v44-winter/russia-landing.jpg) | ![Drift](world-v4/v44-winter/russia-drift.jpg) |

**Auswirkung auf die Rennzeit.** Im [Kampagnenvergleich](world-v4/snow-campaign-drift.json) mit identischem Feld und Seed 4171 stieg das 90. Perzentil des absoluten Driftwinkels bei schneller Kurvenfahrt für die KI von 10,70° auf 13,47°, für den Spielerplatz von 10,33° auf 13,37°. Alle 13 kamen in beiden Rennen ins Ziel. Die Zeit bis zum letzten Zieleinlauf stieg von 123,53 auf 137,35 s (+11,2 %), die Zahl der mit Wandkontakt erfassten Fahrzeugzustände von 0 auf 1. Das Wintermodell kostet also Zeit. Es gibt keinen Ausgleich durch stärkere Motoren oder KI-Boni. Dies ist eine einzelne automatisierte Vergleichspaarung, keine menschliche Balancewertung.

**Kamera.** Auf der ersten Rampe folgt die [Verfolgerkamera](world-v4/snow-camera.json) der interpolierten Fahrzeughöhe mit der bisherigen Dämpfung. Bei 30 Hz stieg sie von 16,10 auf maximal 17,43 Einheiten, der größte vertikale Schritt betrug 0,226 Einheiten (6,8 cm). Nach 1,23 s lag sie bei 16,13. Das Bild der Drift nutzt eine erhöhte Prüfperspektive, die übrigen Fahransichten die Spielkamera.

## Rendering und Wiederholung

Chromium mit SwiftShader auf Linux, Profil Mittel. Mobile Ansicht 393 × 852 CSS-Pixel, Desktop 960 × 540. Nacheinander auf demselben Host mit identischen Kamerastationen gemessen. Median von drei synchronen Bildern einschließlich WebGL-Readback und Browsersteuerung. Die Zeiten sind weder reine GPU-Zeiten noch eine FPS-Prognose für iPhone oder Safari.

| Ansicht | Draw Calls | Dreiecke | Spray bzw. Pulver | Median ms |
|---|---:|---:|---:|---:|
| Japan mobil vorher | 76 | 26 579 | 36 | 1117,6 |
| Japan mobil neu | 79 | 27 103 | 36 | 1387,1 |
| Japan Desktop vorher | 77 | 28 585 | 36 | 2031,1 |
| Japan Desktop neu | 80 | 30 206 | 36 | 2287,3 |
| Japan Kreuzung | 84 | 33 423 | 36 | – |
| Japan West unten | 162 | 70 485 | 36 | – |
| Russland mobil | 90 | 36 940 | 36 | 1168,3 |
| Russland Anfahrt Desktop | 94 | 45 009 | 36 | 2299,9 |
| Russland Flug | 92 | 41 954 | 31 | 2591,0 |
| Russland Landung | 92 | 42 235 | 44 | 2729,5 |

Japan kostet an Station 460 rund 24 % mobil und 13 % am Desktop mehr Renderzeit in dieser kleinen Stichprobe. Ohne sichtbare Sprühfahne lagen die Desktop-Mediane bei 2152,7 ms in Japan und 3201,6 ms in Russland. Die Streuung ist für eine isolierte Partikelkostenschätzung zu groß. Die 31 Partikel im Flug stammen vom Anlauf. Sichtbare Zellen der Fassaden, Gehwege, Lichtschleier und Sprungflächen teilen sich je Geometriepuffer.

Rohdaten für [Japan vorher](world-v4/v44-urban-before/japan.json), [Japan neu](world-v4/v44-urban-after/japan.json) und [Russland](world-v4/v44-winter/russia.json). [Mobile Rampenansicht](world-v4/v44-winter/russia-mobile.jpg).

Die Messskripte im Projektstamm starten. Für den Bildvergleich den unveränderten Stand unter Port 8809 und den neuen unter 8808 jeweils mit URL-Pfad /carpet-grand-prix/ ausliefern. Für beide Messungen das neue Skript verwenden. Vorher-Aufnahmen nur mit dem genannten Basiscommit erzeugen.

```sh
node scripts/measure-worlds.js 8809 v44-urban-before medium japan
node scripts/measure-worlds.js 8808 v44-urban-after medium japan
node scripts/measure-worlds.js 8808 v44-winter medium russia
node scripts/measure-underpass.js --west --wide
node scripts/measure-winter.js
node scripts/measure-winter.js --constant
node scripts/measure-winter.js --camera
node scripts/measure-snow.js --drift --campaign
```

Lokal bestanden 25 Tests aus world44, winter-surface, japan-pressure, world-weather und pov-checkpoint, die beiden mobilen Chromium-Durchfahrten aus calendar-environments, die Prüfung der Fahrflächenränder und beide Offline-Builds. Die Bilder entstanden mit der echten WebGL-Szene und ausgeblendetem HUD. Es gab keinen Test auf physischer Smartphone-Hardware.
