# Architektur des Arcade-Rennspiels

Die aktuelle Anwendung ist ein statisches Browser-Spiel mit geordneten lokalen
Scripts und den Namespaces `CGPArcade` / `CGPArcadeData`. Kein Framework,
Laufzeitserver oder CDN ist notwendig. Relative URLs erhalten den Pages-Pfad
`/carpet-grand-prix/`. Die alte passive Simulation gehört ausschließlich zum
[Git-Archiv](LEGACY_CLEANUP.md).

## Modulindex

Für den Einstieg genügt die Zeile des betroffenen Moduls. Die Befehle sind
[gezielte Prüfungen](TESTING.md#gezielte-prüfungen); die Freigabe erfordert
die vollständige CI.

| Modul und Funktion | Einstieg und relevante Dateien | Abhängigkeiten | Fachvertrag | Gezielte Prüfung |
| --- | --- | --- | --- | --- |
| Hauptmenü und Einstellungen | `index.html`, `play.html`, `src/ui/{main-entry,pov-launch,run-progress}.js`, `styles/pov-launch.css` | RunStore, gemeinsame Einstellungen, Run-Navigation | [Kampagneneinstieg](#kampagneneinstieg), [Einstellungen und Touch](POV_SETTINGS_TOUCH.md) | `npx playwright test tests/browser/pov-menu.spec.js` |
| Rennanzeige, Pause, Bedienung | `race.html`, `src/arcade-main.js`, `src/ui/{racing-hud,race-presentation,circuit-map,resume-countdown}.js`, `styles/racing-hud.css` | Session-Snapshots, Timing, Eingaben, Kamera | [HUD](RACING_HUD.md), [Einstellungen und Touch](POV_SETTINGS_TOUCH.md) | `npx playwright test tests/browser/racing-hud.spec.js` |
| Qualifying und Rennablauf | `src/data/race-formats.js`, `src/racing/{race-weekend,qualifying-session,race-session,timing}.js` | Fahrzeugphysik, Boxengasse, Startliste, Checkpoints | [Leistungsmodell und Qualifying](VEHICLE_PERFORMANCE_AND_QUALIFYING.md) | `npm test -- tests/unit/{qualifying,one-lap-qualifying,race-duration}.test.js` |
| Physik, KI, Balancing | `src/racing/{physics,opponents,driver-personalities,vehicle-performance,run-progression,team-ability-racing}.js` | Streckengeometrie, Fahrerattribute, Modellkennungen, Verkehr | [Fahrzeugbalance](VEHICLE_BALANCE_V2.md), [KI](RACING_BALANCE_V3.md), [Run-Progression](ROGUELITE_DIFFICULTY_PROGRESSION.md) | `npm test -- tests/unit/arcade-race.test.js tests/unit/racing-balance-v3.test.js` |
| Run-Kampagne, Karte und Teamfähigkeiten | `run.html`, `styles/run.css`, `src/ui/{run-launch,run-map-ui,run-race-ui}.js`, `src/championship/{roguelite-run,run-weekend,team-ability-strategy}.js`, `src/data/{run-map,team-abilities}.js` | Rennwochenende, Progression, Run-Store | [Kampagnenoberfläche](#kampagnenoberfläche), [Run-System](ROGUELITE_RUN_SYSTEM.md), [Fähigkeiten](TEAM_ABILITIES_V1.md), [Rücknavigation](CAMPAIGN_NAVIGATION.md) | `npx playwright test tests/browser/run-one-screen.spec.js`, `npm test -- tests/unit/roguelite-run.test.js tests/unit/team-ability-run.test.js` |
| Frühere Kampagne, POV-Meisterschaft und Werkstatt | `campaign.html`, `src/ui/campaign-launch.js`, `src/championship/{campaign,campaign-weekend,pov-career}.js`, `src/management/pov-workshop.js` | Gemeinsames Rennwochenende, Kalender, getrennte Speicher | [Kampagne](CAMPAIGN.md), [POV-Karriere](POV_CAREER.md) | `npm test -- tests/unit/campaign.test.js tests/unit/pov-career.test.js` |
| Speicher, Migration und Archivexport | `src/persistence/{run-store,campaign-store,campaign-v1,pov-game-store,pov-checkpoint}.js`, `archive.html`, `src/ui/{classic-archive,pov-archive}.js` | Versionierte Modelle, Browser-Speicher, Validierung, historische Checkpoints | [Speicherformat](SAVE_FORMAT.md), [Referenz-Fixtures](../tests/fixtures/README.md) | `npm test -- tests/unit/run-save-quota.test.js tests/unit/performance-legacy-compatibility.test.js` |
| Strecke, Fahrtests und Rendering | `arcade.html`, `arcade3d.html`, `src/racing/{track-catalog,track-surface,boundary-field}.js`, `src/rendering/{arcade3d,tracks3d,track-environments}.js` | Geometrie, lokale Three.js-Version, Assetkatalog und Renderposen | [Streckenwelten](CALENDAR_ENVIRONMENTS.md), [Begrenzungen](ARCADE_BOUNDARIES.md) | `npm test -- tests/unit/arcade-boundaries.test.js` |
| Stammdaten, Exporte und Assets | `src/data/historical/`, `assets/manifest.json`, `scripts/{export-arcade-data,build-arcade-boundaries,build-driver-art}.js` | Originaldaten und Assetquellen, versionierte Exporte | [Datenquellen](../src/data/historical/README.md), [Assets](ASSETS.md) | `npm run check:arcade-data` und bei betroffenen Konturen `npm run check:arcade-boundaries` |
| Offline, Pages und Testinfrastruktur | `scripts/{build-offline,build-arcade-offline}.js`, `tests/helpers/server.js`, `playwright.config.js`, `.github/workflows/tests.yml` | Statische Eingänge, Script-/Style-Reihenfolge, Assets, Pages-Prefix | [Tests und Builds](TESTING.md), [Freigabe](WORKFLOW.md) | `npm run build:offline` und `npx playwright test tests/browser/pov-menu.spec.js --grep Offline` |

Historische Dokumente und Messbelege sind über die Fachverträge und
[das Archiv](history/README.md) auffindbar. Für UI-, Speicher- und
Rennlogikänderungen reichen in der Regel die Quellen im ausgewählten Pfad.
Generierte Daten, Rohmessungen und Bilder nur für die konkrete Prüfung öffnen.

## Laufzeitgrenzen

`RaceWeekend` koordiniert genau eine native Session. `QualifyingSession`
verwendet dieselbe Einzelwagenphysik für eine echte Anfahrt und eine schnelle Runde;
ältere gespeicherte Sessions behalten Auslaufrunde und zwei schnelle Runden.
KI-Fahrzeuge werden unsichtbar ohne geteilten Verkehr gefahren. Das Rennen
verwendet `RaceSession` mit allen 13 Fahrzeugen. Es gibt keine zweite Simulation.

`race-presentation.js` bereitet dieselben nativen Positionen und Timingdaten
für relatives HUD und vollständiges Klassement auf. `RaceGaps` liefert echte
Passageabstände; historische Ergebnisse verwenden gespeicherte Zeiten.
`resume-countdown.js` hält die Session während 3–2–1 pausiert und gehört nicht
zum Spielstand. Fokusverlust/erneute Menüöffnung verwerfen den UI-Timer.

Die [gemeinsamen UI-Stile und lokalen Schriften](ASSETS.md#typografie-und-spielmenü)
in `styles/grid.css` ergänzen die Basisstile vor den konkreten Spielansichten.
Die Stylesheets für Hauptmenü, Kampagne und Rennanzeige stehen im Modulindex.

## Kampagneneinstieg

`index.html` führt zu `play.html`. Das Hauptmenü bietet Kampagne starten,
Kampagne fortsetzen und Einstellungen. `RunStore.load()` validiert den aktiven
Spielstand und sein Archiv. Fortsetzen öffnet `run.html` mit dem gespeicherten
Fortschritt oder dem Ergebnis eines beendeten Runs. Das Rennwochenende öffnet
sich erst bei einer Auswahl auf der Run-Map.

`run.html?new=1` öffnet bei leerem Speicher die Team- und Fahrerwahl. Bei einem
gültigen Run nutzt die Seite dieselbe Bestätigung und Vorbereitung wie
„Kampagne zurücksetzen“ in der Kampagne. Erst der erfolgreiche Start mit
`RunStore.replace()` archiviert den vorherigen Run. Der Vergleich mit dem
bestätigten Speicherstand schützt Änderungen aus einem anderen Tab.

Run-Sicherungen und Zugänge zu früheren Kampagnen stehen im Run-Bereich
„Spielstand“. `archive.html` bzw. `index.html?legacy=1` bietet die klassischen
Exporte und die Kompatibilität für frühere POV-Wochenenden und Meisterschaften.
Die vier Einstellungen verwenden weiterhin `POVPreferences`. Schwierigkeit
und Aufholhilfe für einen laufenden Run bleiben in dessen Spielstand verankert.

## Datenweg

```mermaid
flowchart LR
  JSON[historical/master.json + tracks.json] --> EXPORT[export-arcade-data.js]
  EXPORT --> DATA[arcade-roster.js + arcade-tracks.js]
  EXPORT --> BOUNDARY[build-arcade-boundaries.js]
  BOUNDARY --> RAILS[arcade-boundaries.js]
  DATA --> GAME[Menü / Kampagne / Rennen / Fahrtests]
  RAILS --> GAME
```

Die unabhängigen Quellen erhalten alle 13 Teams, 92 Fahrer und 22 Zeichnungen.
`historical/track-defs.json` bewahrt zusätzlich ursprüngliche Kalender-Tupel.
Der Export erhält Kalenderindizes, POV-Profile, Brücken sowie Bahrain-Unterbett
und parallele Boxengasse. Originaldaten und erzeugte Dateien bleiben unverändert.
`scripts/build-race-formats.js` erzeugt `src/data/race-formats.js` mit drei
Runden pro Strecke. Nur die Zeitprognose nutzt die dokumentierten Referenzrunden.
Ein geladenes Wochenende behält `config.laps`, auch beim Wechsel vom Qualifying
zum Rennen. Für historische Messungen verwenden die Tests die ursprüngliche
[Rundentabelle aus PR #73](../tests/helpers/race-formats-v1.js).

`campaign-config.js` definiert acht Strecken und 39 feste Fahrerplätze.
`driver-attributes.js` hält deren feste Attribute; `DriverPersonalities` leitet
sessionabhängige KI-Entscheidungen ohne Fahrzeugmodifikationen ab. Neue
Kampagnenwochenenden speichern KI-Modell V5, Seed und die tatsächliche Startliste.
Die Versionen V1–V4 bleiben für gespeicherte Wochenenden unverändert verfügbar.
V5 verbessert Linien-/Pedalplanung und deterministische Ausführungsphasen;
Fahrzeugmodell V2 bleibt davon unabhängig und unverändert.
Vertrag und Messgrenzen: [RACING_BALANCE_V3.md](RACING_BALANCE_V3.md).
Fehlende `driving`-Kennung erhält die bisherige KI, einschließlich PR-56-Sessions.
Die manuelle Steuerung sowie freie Rennen und POV-Meisterschaft bleiben unabhängig.
Diagnose und mobile Touchflächen: [DRIVER_PERSONALITIES_AND_DYNAMIC_RACING.md](DRIVER_PERSONALITIES_AND_DYNAMIC_RACING.md).
Redwood ist anfänglich das einzige freie Team. Die Kampagnenprofile 64/72
überschreiben historische Teamwerte nur im Kampagnenkontext. `VehiclePerformance`
leitet daraus versionierte teamabhängige Physikparameter ab (V2 für neue
Wochenenden, V1 für gespeicherte V1-Sessions); `Opponents` plant
mit denselben Werten. `QualifyingApproach` ermittelt eine gemeinsame sichere
Anfahrt pro Strecke und Feld. Neue Wochenenden übernehmen die Startaufstellung
automatisch und speichern den Übergang. Fehlende Modell-/Formatkennungen
erhalten das ursprüngliche Verhalten. Details und Messungen:
[VEHICLE_PERFORMANCE_AND_QUALIFYING.md](VEHICLE_PERFORMANCE_AND_QUALIFYING.md) und
[VEHICLE_BALANCE_V2.md](VEHICLE_BALANCE_V2.md). `CampaignWeekend` erzwingt Qualifying und die einmalige Übernahme
seiner Startaufstellung. Kampagnenablauf und Speicherung: [CAMPAIGN.md](CAMPAIGN.md).

## Rendering und Assetquellen

Three.js wird lokal aus `three-entry.js` gebaut; `src/vendor/three.js` samt Lizenz
wird mitgeliefert. `Tracks3D`, `Fleet3D` und die Kamera lesen nur Renderposen.
Der gemeinsame `illustrated-kit3d` verwaltet wiederverwendbare Geometrien und
Materialien. Zimmerkonfiguration, Möbel-/Spielzeugmodule, Bahrain-Assembler
und datengetriebene Kalenderumgebungen bleiben getrennt von Rennkollisionen.
`pilot-vehicles.js` und `race-sprites.js` sind weiterhin benötigte gemeinsame
Fahrzeugquellen und werden nicht wegen ihres historischen Namens entfernt.

Original-PNGs d001–d035, optimierte WebPs, die 92 SVG-/Identitätsquellen und
sämtliche Teamlackierungen bleiben erhalten. Der unabhängige `build-driver-art.js`
prüft/erzeugt die Vektorquellen; der optionale PNG-/WebP-Encoder liest nur JSON.

## Tests und Offline-Ausgaben

`tests/helpers/project.js` enthält nur Pfade, Serialisierung und statische
Referenzen. Aktuelle Tests führen keinen klassischen VM-Spieladapter aus.
Die vor Entfernung erfassten Geometrie-/Werkstatt-Invarianten nennen ihren
Ausgangscommit. Bereits bestehende historische Fixtures bleiben unverändert.

`build-arcade-offline.js` bettet die tatsächlich referenzierten Scripts, Styles,
Teamfahrzeuge und Kampagnenporträts ein. `build-offline.js` ist der kompatible
Befehl für das aktuelle Hauptmenü, nicht mehr für die klassische Simulation.
Der portable Kampagneneinstieg hält Menü und Rennen wie bisher in einer Datei.
Bei direkt geöffneten Offline-Dateien teilen Menü, Run-Übersicht und Rennansicht
die bestehende `carpet-grand-prix-run-offline.html` mit unterschiedlichen
Ansichtsparametern. Die vorhandenen Offline-Menüdateien führen zum Menü in
dieser Datei, damit Run-Speicher auch bei getrennter Speicherung je Datei
fortsetzbar bleibt.

Der Legacy-Cleanup ist abgeschlossen. Klassische Rendering-/UI-/CSS-Module
und deren zwei alte Vorschaugalerien sind entfernt. Alle aktuellen Einstiegspunkte
und ihre Abhängigkeiten bleiben unverändert. Assetquellen und Generatoren:
[ASSETS.md](ASSETS.md). Löschbelege und bewusst erhaltene Quellen: [LEGACY_CLEANUP.md](LEGACY_CLEANUP.md).

## Run Phase 1

Die Run-Kampagne setzt sich um den bestehenden Kampagnen-/Wochenendkontext.
`RunMap` definiert die feste Topologie und Ziele, `RogueliteRun` den validierten
Fortschritt, `RunWeekend` ausschließlich Sessionzugang und Neustartsperre.
`RunStore` speichert aktive und archivierte Runs in einem neuen Bereich.
Rennphysik und KI werden gemeinsam genutzt; das aktuelle versionierte
Fahrzeug-/Qualifying-System gilt auch hier. Rendering und historische Daten bleiben erhalten.
Start-/Eventangebote werden einmal pro Run erzeugt, zusätzliche Startfähigkeiten bleiben Platzhalter. Neue Teamfähigkeiten sind separat versioniert.
Team, Fahrer und Build-Slots liegen außerhalb der Phase; Phasenabschluss und
Prototyp-Abschluss sind getrennte Metadaten. Details: [ROGUELITE_RUN_SYSTEM.md](ROGUELITE_RUN_SYSTEM.md).

### Kampagnenoberfläche

`run.html` und `styles/run.css` teilen die sichtbare Höhe zwischen Kopfzeile,
Tabs und Inhalt auf. Mobil berücksichtigt die Oberfläche dynamische
Browserleisten und Safe Areas. `run-launch.js` zeigt im Tab „Dein Run“ jeweils
die Teamwahl, Fahrerwahl, Startfähigkeit oder Karte an. Ergebnisse und
Spielstand haben eigene Ansichten. Ergebnislisten und lange Dialoginhalte
scrollen innerhalb ihres jeweiligen Bereichs.

Die Teamauswahl zeigt alle 13 vorhandenen Fahrzeuge in einer Galerie. Die
Vorschau eines gesperrten Teams verwendet eine abgedunkelte Kontur seines
Originalmotivs. Die Auswahl prüft die Freischaltung aus `CampaignConfig`.

`run-map-ui.js` projiziert die Knoten und SVG-Pfade aus `RunMap` auf sieben
Spalten eines gemeinsamen Dioramas. Die Asphaltstraßen setzen sich aus
mehreren Darstellungen derselben 17 Pfade zusammen. Die Teppichtextur
kachelt in fester Größe und die Stations-WebPs behalten ihr Seitenverhältnis.
Die Kamera verschiebt nur den lokalen
horizontalen Ausschnitt. Touch nutzt natives Scrollen mit Momentum, die Maus
eine Ziehschwelle. Pfeiltasten und sichtbare Schaltflächen bewegen dieselbe
Kamera. Ein Stationsdialog zeigt Informationen und bietet für erreichbare
Orte eine ausdrückliche Bestätigung. Abgeschlossene Rennen öffnen ihre
gespeicherten Ergebnisse über denselben Dialog. Die Freigabe jeder
Entscheidung bestimmt weiter `RogueliteRun`. Die Stufentasten und die
Zentriertaste ändern ausschließlich die Kamera. Die Kampagnenhilfe zeigt
die Platzierungsziele des aktiven Graphen.

`RunProgress.describe` liest den validierten Run aus Menü und Karte.
`CircuitMap` verwendet in der Stationsvorschau und im Rennbild die Punkte
aus `Surface.g.pts`. Die Vorschau erzeugt nur die Geometrie, keine Session.
Im Rennen werden die sichtbaren Fahrzeuge höchstens 15-mal pro Sekunde
Rennzeit aktualisiert. Beim Qualifying liefert `visibleEntries` nur den
Spieler. In sehr kleinen Querformaten reicht der Platz nur für das Rennziel.
Das Ergebnisarchiv berechnet Positionsgewinne aus gespeichertem Startplatz
und Endplatzierung. Fehlt der Startplatz, entfällt der Vergleich.

Die Viewport-Matrix in `tests/browser/run-one-screen.spec.js` prüft die
sichtbaren Aktionen, Dokumenthöhe und Scrollposition in elf Formaten. Sie
vergleicht die Endpunkte der 17 SVG-Verbindungen mit den Positionen aller
15 Stationsschaltflächen und prüft das Ziehen ohne ungewollte Aktivierung.
`roguelite-run.spec.js` und
`run-progress-regression.spec.js` decken die Übergänge zu Rennen,
Ergebnisarchiv und Fortsetzung im Web- und Offline-Einstieg ab.
Die CI prüft die Matrix zusätzlich im iPhone-Profil von WebKit. Lokal ist
dieses Profil nach `npx playwright install webkit` über
`CGP_TEST_WEBKIT=1 npx playwright test tests/browser/run-one-screen.spec.js --project=mobile-webkit`
aufrufbar.

## Run-Gegnerentwicklung

`RunWeekend` liest die feste Knotenstufe und übergibt für neue Wochenenden das
versionierte `RunProgression`-Untermodell. Dieses ergänzt Fahrer-V5-Planung und
gecachete technische Modifikatoren über `VehiclePerformance.develop`. Die native
Session verwendet pro Fahrzeug dieselben tatsächlichen Parameter für Physik
und KI-Bremsplanung. Manuelle Eingaben und Spielerparameter werden nicht
reduziert. Fehlende Kennungen bleiben altes Verhalten; normale Kampagne, freie
Rennen und POV-Meisterschaft haben keine automatische Progression.
[Vertrag, Messungen und Grenzen](ROGUELITE_DIFFICULTY_PROGRESSION.md).

## Teamfähigkeiten V1

`data/team-abilities.js` definiert IDs, Werte, Rechte und Status aller Teams.
`racing/team-ability-racing.js` verarbeitet reale Situationen und gespeicherte
120-Hz-Manöverzustände; `championship/team-ability-strategy.js` verarbeitet nur
Spielerentscheidungen. Native Sessions erhalten optional `teamAbilities` V1.
Alte Sessions ohne Kennung bleiben unverändert. Neue Runs besitzen Format 2;
Format 1 bleibt vollständig erhalten. Werkstattjournal und unveränderlicher
Wochenend-Deskriptor verhindern doppelte Vergabe und Parameterwechsel im Rennen.
KI besitzt weiterhin keine Builds. [Vertrag und Status](TEAM_ABILITIES_V1.md).
