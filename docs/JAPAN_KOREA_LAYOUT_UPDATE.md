# Japan und Korea · Zwei Wege und eine neue Südkurve

Ausgangspunkt ist [main b0ccc0d](https://github.com/mswierczok/carpet-grand-prix/commit/b0ccc0d). Der rote Punkt markiert den Start. Die Pläne zeigen den tatsächlichen Asphalt in Weiß, den Außenbereich in Grau und die untere Ebene in Türkis. Der Maßstab ist je Land identisch.

## Japan · Westschleife

![Beide Varianten im Grundriss](world-v4/japan-layout.svg)

Die alte Zufahrtsachse lag bei −18,50 Einheiten. Bei Station 865 begann der langsame Rand bereits bei 18,15 Einheiten Abstand zur Mitte. Auf dem Weg zur Abfahrt konnte der Wagen also vom Asphalt geraten. Jetzt erweitert sich der Asphalt vor der Gabel und verjüngt sich erst hinter der Zusammenführung. Der langsame Rand außerhalb bleibt wirksam. Die äußere Begrenzung ist unverändert.

| Nutzbare Breite bei 0,30 m je Einheit | Vorher | Jetzt |
|---|---:|---:|
| Hauptstraße im Regelquerschnitt | 12,33 m | 12,33 m |
| Unterführung im Regelquerschnitt | 9,00 m | 12,33 m |
| Je Zweig direkt an der Teilung und Zusammenführung | asymmetrisch | 9,73 m |
| Gemeinsamer Asphalt bei Station 865 | 10,89 m | 18,51 m |

Die Trennung liegt bei Station 945 nun mittig. Links führt die türkise Markierung bergab, rechts bleibt die helle Spur oben. Die untere Ebene weitet sich nach der Mündung weich auf volle Breite. Fahrbahn, Seitenwände, Kamerafreiraum und Kontaktprüfung verwenden dasselbe Breitenprofil. Die Rückkehr bei Station 2240 liegt auf der langen Geraden. Der rechte Bestandstunnel bleibt erhalten.

| Verfolgerkamera | Vorher | Jetzt |
|---|---|---|
| Anfahrt | ![](world-v4/layout-before/japan-chase.jpg) | ![](world-v4/layout-after/japan-chase.jpg) |
| Teilung | ![](world-v4/layout-before/japan-fork.jpg) | ![](world-v4/layout-after/japan-fork.jpg) |
| Unterführung | ![](world-v4/layout-before/japan-under.jpg) | ![](world-v4/layout-after/japan-under.jpg) |
| Auffahrt | ![](world-v4/layout-before/japan-exit.jpg) | ![](world-v4/layout-after/japan-exit.jpg) |
| Zusammenführung | ![](world-v4/layout-before/japan-merge.jpg) | ![](world-v4/layout-after/japan-merge.jpg) |

### Zeiten von Station 864 bis 2305

Sechs Einzelfahrten mit demselben Spielerwagen, automatisierten Eingaben und 120 Hz Physik. Die Startgeschwindigkeit ist vorgegeben, danach beschleunigt und bremst der Linienfolger selbst.

| Starttempo in Spieleinheiten/s | Oben | Unten | Vorteil unten |
|---|---:|---:|---:|
| 65 | 13,742 s | 13,583 s | 0,158 s |
| 85 | 13,508 s | 13,058 s | 0,450 s |
| 100 | 13,483 s | 13,000 s | 0,483 s |

In zwei zusätzlichen Expert-Rennen mit 13 Autos über je drei Runden kamen alle an. Von 78 Passagen meldete keine an den Anschlüssen (864–965 und 2235–2305, Stichproben bei 30 Hz) einen langsamen Rand. In den Soloversuchen gab es auch keine Wandtreffer. Im Feld hatte ein KI-Wagen oben in einer Passage sieben Messpunkte mit Wandkontakt. Unten gab es keine.

| Median im Verkehr | Hauptweg | Unterführung |
|---|---:|---:|
| KI | 14,467 s (55) | 13,767 s (17) |
| Automatisierter Spieler | 15,800 s (3) | 13,500 s (3) |

Die Unterführung ist solo um rund 1–4 % schneller. Im Feld fällt der Unterschied größer aus. Der Spieler hatte oben in allen drei Durchgängen Fahrzeugkontakt. Die Stichprobe mit Verkehr und ungleich verteilten Fahrern erlaubt keine Aussage über einen garantierten Zeitgewinn. [Frühere Messung](world-v4/wide-loop.json) · [Aktuelle Einzeldaten](world-v4/twin-loop.json)

## Korea · Der südliche Haken

![Korea vor und nach dem Umbau](world-v4/korea-layout.svg)

Die gezeichneten Punkte der Vorlage bestimmen den Verlauf. Vom roten Startpunkt links geht es nach Nordwesten ins Gebirge. Nach dem gewundenen Nordteil führt der Kurs unter der Brücke hindurch, durch die rechte Schleife und über dieselbe Kreuzung zurück. Der Höhenabstand beträgt 24 Einheiten. Auf den Knick nach Süden folgen der breite Haken und die diagonale Rückfahrt mit einem kurzen Richtungswechsel. Die Spitze ist für die Fahrzeugbreite ausgerundet. Die Länge steigt von 3.895,8 auf 3.995,0 Spieleinheiten. Die Bergkuppe bleibt 18 Einheiten hoch. Fels- und Stadtplatzierung berücksichtigen den neuen Streckenabstand.

| Perspektive | Vorher | Jetzt |
|---|---|---|
| Übersicht | ![](world-v4/layout-before/korea-overview.jpg) | ![](world-v4/layout-after/korea-overview.jpg) |
| Südabschnitt | ![](world-v4/layout-before/korea-chase.jpg) | ![](world-v4/layout-after/korea-chase.jpg) |
| Brückenbereich | ![](world-v4/layout-before/korea-bridge.jpg) | ![](world-v4/layout-after/korea-bridge.jpg) |

Zwischen Station 3045 und 3553 öffnet sich die Fahrbahn von **10,75 auf 16,75 m** und schließt sich wieder. Der Scheitel liegt bei 3290. Drei seitliche Zielvarianten wechseln mit Fahrer und Runde. Der Versatz wechselt vor dem Scheitel das Vorzeichen. Bei Verkehr in der Nähe, aktiver Ausweichplanung oder einem Spurwechsel hat die bestehende Rennplanung Vorrang. Die Fahrzeugposition wird nie versetzt.

Ein Expert-Feld mit Kampagnenprofil, identischem Startwert 4171 und automatisierten Spielereingaben fuhr beide Versionen jeweils drei Runden. Alle 13 Fahrzeuge kamen durch, ohne gemeldeten Wandkontakt bei 30 Hz. Bis zum letzten Zieleinlauf vergingen 112,97 s vorher und 116,98 s jetzt. Die Abstände sind vorzeichenbehaftete Querpositionen in Spieleinheiten relativ zur Mittellinie.

| Linie | 100 vor Scheitel | Scheitel | 95 danach |
|---|---:|---:|---:|
| KI, Spanne aus 36 Passagen | −4,69 bis 14,41 | 5,68 bis 19,94 | −4,81 bis 16,29 |
| Spieler Runde 1 | 6,55 | 5,68 | −9,07 |
| Spieler Runde 2 | −1,99 | 6,75 | −10,39 |
| Spieler Runde 3 | −5,49 | 13,08 | −15,47 |

Die KI nutzt am Scheitel eine Spanne von 4,28 m. Zusätzlich prüft der Geometrietest die Fahrzeugkontur über 200 Einheiten auf drei Linien mit −14, 0 und +14 Abstand. [Alle Fahrten](world-v4/korea-lines.json)

## Messbedingungen und Grenzen

Japan nutzt für neue Wochenenden Landschaft 5 auf Kurs 4, Korea Kurs 4. Frühere Wochenenden behalten ihre Version. Die Tests laden auch ältere Varianten, prüfen die untere Zeitnahmelinie und laden das neue Korea-Qualifying erneut.

Für die Vergleichsbilder werden feste Kamerapositionen im Spiel angefahren. Die Bilder sind keine Aufzeichnungen der Zeitläufe. Japan nutzt Station 890 für den Anflug, Korea 3150 bzw. 3210 für den geänderten Südteil. Die Perspektiven in Korea zeigen daher unterschiedliche Geometrie und Sichtweiten.

[Japan mobil vorher](world-v4/layout-before/japan-mobile.jpg) · [nachher](world-v4/layout-after/japan-mobile.jpg) · [Korea mobil vorher](world-v4/layout-before/korea-mobile.jpg) · [nachher](world-v4/layout-after/korea-mobile.jpg) · [Japan Übersicht vorher](world-v4/layout-before/japan-overview.jpg) · [nachher](world-v4/layout-after/japan-overview.jpg)

Chromium mit SwiftShader, Stufe Mittel, Hochformat 393 × 852 und Querformat 960 × 540. Zeit je Bild als Median aus drei synchronisierten Einzelbildern inklusive WebGL-Auslesen. Diese Software-Messung lief neben anderen Tests auf geteilter CPU. Insbesondere die langsamere mobile Korea-Aufnahme sollte auf Hardware nachgemessen werden. Die Werte sind keine isolierten GPU-Zeiten und erlauben keine FPS-Prognose für Safari oder ein echtes Smartphone. Der separate Blick über die Korea-Brücke (Station 2700) umfasst jetzt mehr Innenstadt mit 193 Draw Calls und 83.338 Dreiecken gegenüber 97 und 22.174 vorher.

| Bild | Draw Calls | Dreiecke | Zeit in ms |
|---|---:|---:|---:|
| Japan mobil | 80 → 80 | 36290 → 36364 | 4358 → 4380 |
| Japan quer | 84 → 84 | 41980 → 42053 | 6969 → 5394 |
| Japan Übersicht | 167 → 167 | 120255 → 120281 | – |
| Korea mobil | 79 → 87 | 15054 → 14208 | 2102 → 3533 |
| Korea quer | 138 → 98 | 42025 → 19505 | 4830 → 2918 |
| Korea Übersicht | 190 → 194 | 92847 → 92214 | – |

### Wiederholen

Mit den Projektabhängigkeiten und zwei lokalen HTTP-Servern, die jeweils unter `/carpet-grand-prix/` den Stand b0ccc0d (8809) bzw. diesen Branch (8808) ausliefern, die folgenden Befehle im neuen Stand ausführen. Für System-Chromium ggf. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` setzen.

```sh
node scripts/measure-underpass.js --west --twin
node scripts/measure-korea.js
node scripts/layout-maps.js
node scripts/measure-worlds.js 8809 layout-before medium japan,korea
node scripts/measure-worlds.js 8808 layout-after medium japan,korea
npm test -- tests/unit/layout-update.test.js tests/unit/road-terrain.test.js tests/unit/world44.test.js
```

Messwerte einschließlich Einzelzeiten für [Japan vorher](world-v4/layout-before/japan.json), [Japan jetzt](world-v4/layout-after/japan.json), [Korea vorher](world-v4/layout-before/korea.json) und [Korea jetzt](world-v4/layout-after/korea.json).
