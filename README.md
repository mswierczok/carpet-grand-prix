# Carpet Grand Prix

Ein selbst spielbares Arcade-Rennspiel in einer illustrierten Miniaturwelt.
Die Roguelite-Kampagne besitzt eine feste verzweigte Run-Map mit verbindlichen Platzierungszielen.

[Spiel öffnen](https://mswierczok.github.io/carpet-grand-prix/)

Im [Hauptmenü](play.html) kannst du die Roguelite-Kampagne starten oder
fortsetzen und die Einstellungen öffnen. Die Kampagne startet mit Redwood GP und einem von
drei festen Fahrern. Phase 1 führt über vier Rennen und drei Events durch einen
Pool von acht Strecken. Bahrain ist der Einstieg; im Finale zählt nur P1.
Zusätzliche Startfähigkeiten und Event-Inhalte sind weiterhin klar markierte Platzhalter. Neue Runs besitzen feste Teamfähigkeiten und echte Redwood-Werkstattentscheidungen.
Alle 22 Originalstrecken,
13 Teams und 92 historischen Fahreridentitäten bleiben technisch erhalten.
Frühere Kampagnen und POV-Spielstände sind über den Spielstandbereich der
Kampagne und das [Archiv](archive.html) zugänglich. Sie behalten ihre eigenen
Speicherbereiche.

`race.html` nutzt eine gemeinsame Engine für Qualifying und Rennen mit
13 Fahrzeugen, manueller Steuerung, Verfolgungskamera und Touchbedienung.
Neue Wochenenden nutzen teamabhängige Fahrzeugwerte und eine echte Anfahrt
mit genau einer schnellen Qualifying-Runde. Laufende ältere Wochenenden behalten
ihr Leistungs- und Qualifying-Format.
`arcade.html` und `arcade3d.html` sind zusätzliche technische Fahrtests.
Das Spiel läuft statisch auf GitHub Pages; Spieler benötigen keine Installation.

## Entwicklung

Für die Einrichtung Node.js 24 LTS und die Lockdatei verwenden.

```sh
npm ci
npx playwright install --with-deps chromium
```

Für Änderungen zuerst die [Entwicklerregeln](AGENTS.md) und die passende Zeile
im [Modulindex](docs/ARCHITECTURE.md#modulindex) lesen. Dort stehen Quellpfade,
Fachverträge und passende Tests. Die [Testanleitung](docs/TESTING.md#gezielte-prüfungen)
beschreibt die lokale Prüfschleife und die vollständige CI.

```sh
npm run build:offline
# build:arcade-offline ist ein kompatibler Alias für dasselbe vollständige Paket.
```

Die Ausgaben in `dist/` enthalten das aktuelle Hauptmenü, Kampagne, Rennen,
freie Fahrtests und eine portable Archivinformationsseite. Die CI stellt
spielbare Offline-/Review-Pakete bereit. Alle benötigten Assets sind eingebettet.

## Klassische Simulation

Die frühere passive Managementsimulation ist unter dem Git-Tag
[`classic-simulation-archive-2026-11-21`](https://github.com/mswierczok/carpet-grand-prix/tree/classic-simulation-archive-2026-11-21)
archiviert. [Archivzugang und Export alter Browserstände](archive.html).
Es gibt keine automatische Migration in die Kampagne und keine Löschung alter
Speicherbereiche. Wiederherstellung: [Cleanup-Dokumentation](docs/LEGACY_CLEANUP.md).

Der Legacy-Cleanup ist abgeschlossen. Gemeinsame Fahrzeug-/Porträtquellen und
historische Stammdaten bleiben bewusst erhalten; die alte Anwendung ist nur im
Git-Archiv wiederherstellbar. Weitere Run-Phasen, echte Fähigkeiten, Items, Crew,
Freischaltbedingungen und die endgültige mehrphasige Run-Länge benötigen eigene Entwicklungsaufträge.

## Fahrerprofile und Touchsteuerung

Neue Kampagnenwochenenden verwenden individuelle, gespeicherte KI-Fahrerprofile.
Die technischen Fahrzeuggrenzen und manuelle Eingaben bleiben getrennt davon.
Größere responsive Touchflächen unterstützen die Smartphone-Bedienung.
Technik, Vergleichsmessungen und Kompatibilität:
[Fahrerpersönlichkeiten und dynamische Rennen](docs/DRIVER_PERSONALITIES_AND_DYNAMIC_RACING.md).

## Fahrzeugbalance V2

Neue Wochenenden verwenden engere, weiterhin teamabhängige Fahrzeugprofile.
Bereits gespeicherte V1-Wochenenden behalten ihre ursprünglichen Parameter.
Formeln, acht Streckenvergleiche, vollständige Rennen und verbleibende
Abstände: [VEHICLE_BALANCE_V2.md](docs/VEHICLE_BALANCE_V2.md).

## Racing Balance V3

Aktuelle menschliche Bestleistungen und der Unterschied zwischen freiem Redwood
(Stärke 72) und Kampagnen-Redwood (64):
[Referenz und reproduzierbarer Vergleich](docs/HUMAN_PERFORMANCE_REFERENCE.md).

Neue Kampagnenwochenenden verwenden KI-Fahrermodell V5 mit kontinuierlicher
Bremsplanung, dosierten Pedalen, deterministischen Konstanzphasen und sicherer
Nutzung der Außenlinie. Fahrzeug-V2 und die alten KI-Modelle bleiben erhalten.
Messungen, menschliche Referenzvergleiche und offene Ziele:
[RACING_BALANCE_V3.md](docs/RACING_BALANCE_V3.md).

## Roguelite-Gegnerentwicklung

Neue Run-Wochenenden entwickeln die zwölf Gegner anhand der festen Rennstufe
weiter. Bahrain bleibt unverändert; spätere Stufen verbinden bessere Planung mit
kleinen technischen Verbesserungen. Begonnene alte Wochenenden behalten ihr Modell.
Formeln, native Vergleiche und offene Balancing-Punkte:
[ROGUELITE_DIFFICULTY_PROGRESSION.md](docs/ROGUELITE_DIFFICULTY_PROGRESSION.md).

## Teamfähigkeiten V1

Neue Runs verwenden 13 feste Teamfähigkeiten. Situative Rennwirkungen gelten
mit denselben Regeln für Spieler und KI; nur der Spieler trifft strategische
Entscheidungen. Redwood kann nach bestandenem Rennen eine dauerhafte kleine
Verbesserung wählen. Hybrid-Konstruktion und Upgrade-Verstärkung sind für die
spätere echte Item-Auswahl vorbereitet und werden nicht als bereits nutzbare
Item-Inhalte ausgegeben. Alte Runs bleiben unverändert.
[Regeln, Status aller Teams, Speicherung und Messungen](docs/TEAM_ABILITIES_V1.md).
