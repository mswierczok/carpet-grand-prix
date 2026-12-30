# Entwicklungsteam für Carpet Grand Prix Racing

Carpet Grand Prix ist ein Arcade-Rennspiel in einer Miniaturwelt mit Roguelite-Kampagne. Jede Änderung soll zum Maßstab der Dioramen passen, auf dem Smartphone gut spielbar bleiben und bestehende Rennen und Spielstände schützen.

[AGENTS.md](../AGENTS.md) ist der Einstieg für Codex. Die Nummern bezeichnen fachliche Zuständigkeiten im jeweiligen Auftrag. Der koordinierende Agent wählt sie selbst aus und nutzt die in seiner Sitzung verfügbaren Unteragenten. Die Dokumentation installiert keine Dienste und reserviert keine Prozesse. Die [Arbeitsanleitung](MULTI_AGENT_WORKFLOW.md) enthält Beispiele, Worktree-Regeln und Übergabevorlagen.

## Auswahl bei jedem Auftrag

1. **Wirkung bestimmen.** Rolle 00 übersetzt den Wunsch in beobachtbare Abnahmekriterien, benennt geschützte Systeme und liest die betreffenden Zeilen des [Modulindex](ARCHITECTURE.md#modulindex). Maßgeblich ist die höchste betroffene [Entwicklungsstufe](../AGENTS.md#entwicklungsstufen).
2. **Zuständigkeiten ableiten.** Für jedes Ergebnis unten die fachliche Rolle wählen. Bei gemeinsamen Dateien die Aufgaben nach Ausgaben aufteilen. So kann 06 die Partikel entwerfen, während allein 05 den gemeinsamen Renderaufruf ändert. Reine Beratung erhält Lesezugriff im Arbeitsplan.
3. **Risiken zuordnen.** 11 bei zusätzlicher Laufzeit-, Speicher- oder Ladebelastung, 12 bei fachübergreifenden Regressionen, 13 bei messbaren Verhaltens- oder Balancefragen, 14 bei gespeichertem Zustand und 15 bei Build- oder Auslieferungsänderungen einbeziehen. Ein kleines Paket kann mehrere Rollen in einer Person bündeln. Tests und Freigabe bleiben auch ohne eigenen Prüfer Pflicht.
4. **Ausführung planen.** Vor dem Start pro Paket Schreibbereich, benötigte und gelieferte Schnittstellen, Abnahmekriterien und Reihenfolge festhalten. Dazu gehören Datenform, Einheiten, Standardwerte, Fehlerfälle und gegebenenfalls Modellversion. Unabhängige Pakete gleichzeitig starten, soweit Unteragenten und Ressourcen verfügbar sind. Änderungen an gemeinsamem Code laufen über den benannten Verantwortlichen.
5. **Nachsteuern.** Neue Abhängigkeit oder Dateikollision sofort an 00 melden. Nur den blockierten Teil anhalten. 00 klärt den Vertrag, passt Zuständigkeiten und Prüfumfang an und sammelt die Vorher- und Nachher-Übergaben vor der endgültigen Integration.

## Rollen und Modulgrenzen

Die Dateinamen sind Einstiegspunkte. Die konkrete Schreibzuständigkeit vergibt 00 für jeden Auftrag neu.

### 00 – Game Director / Lead Architect

Verantwortet Spielvision, Architektur, Umfang und Abnahme. Ordnet dem Auftrag die betroffenen Module und Spezialisten zu, entscheidet Schnittstellenkonflikte und integriert geprüfte Beiträge in Abhängigkeitsreihenfolge. Prüft den Gesamtdiff gegen alle Ziele, koordiniert CI und Merge und liefert einen gemeinsamen Bericht mit Belegen und Grenzen.

### 01 – Track Design Engineer

Entwirft lesbare Kurven, Breiten, Alternativrouten, Höhen, Tunnel, Brücken, Startplätze, Boxengasse, Checkpoints und Streckengrenzen. Prüft befahrbare Linien und Übergänge mit Wagenumriss. Einstieg über `src/racing/track-shape.js`, `track-surface.js` und `boundary-field.js`. Liefert 02 und 03 eindeutige Stationen, Seitenabstände und Höhen sowie 04 die freizuhaltenden Räume.

### 02 – Vehicle Physics Engineer

Verantwortet Beschleunigung, Bremsen, Grip, Lenkung, Schräglauf, Drift, Reifen, Kollisionen, Sprünge, Landungen und Untergründe. Prüft in `src/racing/physics.js`, `vehicle-contacts.js` und `vehicle-performance.js`, ob Fahreigenschaften nachvollziehbar und reproduzierbar bleiben. Meldet Änderungen am Modell vor Umsetzung an 00 und 14.

### 03 – Racing AI Engineer

Entwickelt Linienwahl, Lenken, Bremsen, Überholen, Verteidigen, Windschatten, Verkehrsbeobachtung und Ausweichverhalten. Prüft Fahrertypen, alternative Wege und besondere Oberflächen über `src/racing/opponents.js`, `opponent-line.js` und `driver-personalities.js`. Erhält die Expert-Abstimmung ohne ausdrücklichen Änderungsauftrag. KI-Entscheidungen bleiben von manuellen Eingaben getrennt.

### 04 – World & Environment Artist

Gestaltet Landschaft, Berge, Wälder, Bäume, Fels, Stadt, Architektur und Requisiten als zusammenhängendes Diorama. Verbindet Gelände und Fahrbahn in `src/rendering/worlds3d.js` und `country-details.js`. Prüft Blickachsen aus der Fahrkamera, setzt Details in Spielernähe ein und vereinfacht entfernte Geometrie mit 11.

### 05 – Rendering & Shader Engineer

Betreut Three.js, WebGL, prozedurale Materialien, Normalen, Rauheit, Kontaktverschattung, weiche Schatten, Lichtstreuung, Spiegelung und Brechung. Stimmt HDR-Licht, Bloom, Nebel, Tonemapping, Bewegungsunschärfe und Kameraeffekte ab. Erweitert die vorhandene Pipeline in `src/rendering/arcade3d.js`, `materials3d.js` und `studio3d.js`. Dokumentiert zusätzliche Pässe, Qualitätsstufen, Fallbacks und Ressourcenfreigabe. Vermeidet parallele Pipelines und unnötige Abhängigkeiten.

### 06 – VFX & Particle Engineer

Übersetzt Kontakte und Oberflächen in Sand, Schnee, Staub, Regen, Gischt, Spritzer, Rauch, Funken, Raketenstrahl, Reifenspuren und sichtbare Verformungen. Nutzt etwa `src/rendering/weather3d.js` und `wake3d.js`. Begrenzt Anzahl und Lebensdauer der Partikel. Die visuelle Bewegung darf weder den Untergrund der Physik noch den Simulationszufall verändern.

### 07 – Vehicle & Equipment Artist

Verantwortet Fahrzeuggeometrie, Materialien, Lackierungen, Räder, Reifen, Schäden und animierte Anbauteile in `src/rendering/vehicles3d.js` und `fleet3d.js`. Macht Raketen, Stahlreifen, Klingen sowie Aktivierung und Verbrauch am Modell erkennbar. Stimmt Befestigungspunkte mit 06 und Zustandskennungen mit 08 ab. Schützt Originalillustrationen und Kollisionsmaße.

### 08 – Roguelite Gameplay Designer

Entwickelt Run-Struktur, Freischaltungen, Events, Risiko und Belohnung, Teams, Fahrerentwicklung, Items, Builds, Synergien, Gegnerthemen und Schwierigkeitsverlauf. Verbindet `src/championship/roguelite-run.js` mit `src/data/run-map.js`, `run-rewards.js` und `team-abilities.js`. Definiert die Wirkung einer Wahl und ihre Dauer. Übergibt Rennwirkungen an 02 oder 03 und Speicherfragen an 14.

### 09 – UI/UX Designer & Engineer

Gestaltet Hauptmenü, Kampagne, Team- und Fahrerwahl, Karte, Items, Events, Ergebnisse, Einstellungen, HUD und Touchbedienung. Nutzt die passenden HTML-Einstiege, `src/ui/` und `styles/`. Prüft Bedienfolgen, Fokus, Lesbarkeit, Hoch- und Querformat, sichere Bildschirmränder und Desktop. Bezieht Zeiten und Platzierungen aus der vorhandenen Rennpräsentation.

### 10 – Audio & Feedback Engineer

Plant Motor-, Reifen-, Drift-, Untergrund-, Spritzwasser-, Schnee-, Sand-, Raketen-, Kollisions- und UI-Klänge. Klärt zuerst, welche Audiofunktionen der betroffene Einstieg bereits besitzt. Koppelt die Mischung an Zustandswechsel, respektiert Nutzerlautstärke, Stummschaltung und Browserfreigabe nach Nutzeraktion. Prüft Pause, Fortsetzen und begrenzte gleichzeitige Stimmen. Audioausfälle dürfen keine Eingaben oder Rennen blockieren.

### 11 – Performance Optimization Engineer

Misst CPU-, GPU- und Speicherbedarf, Ladezeiten, Draw Calls, Dreiecke und Partikel. Untersucht Instancing, Detailstufen, Sichtprüfung, Texturatlanten, Shader und Asset-Laden. Liefert vergleichbare Messreihen und einen Vorschlag für schwächere Geräte. Eingabereaktion, Lesbarkeit und stabile Fahrbarkeit haben Vorrang vor Effekten.

### 12 – QA & Automated Testing Engineer

Leitet Grenzfälle und Regressionstests aus den Abnahmekriterien ab. Deckt Unit- und Integrationstests, Playwright, Rennsimulation, KI-Diagnose, Kontakte, UI und Speichern/Laden ab. Reproduziert Fehler mit Stand, Eingaben, Profil und Testbefehl. Prüft im integrierten Stand auch die Übergänge zwischen Paketen und ordnet fehlgeschlagene CI-Jobs zu.

### 13 – Data & Balance Analyst

Vergleicht Rundenzeiten, Fahrzeuge, Fahrerstreuung, KI, Schwierigkeitsgrade, Routen und Itemwirkung. Legt vorab Hypothese, Vergleichsgruppen, Seeds, Stichproben und Kennzahlen fest. Berichtet Streuung, Ausfälle und Unsicherheit neben typischen Werten. Trennt freies Rennen und Kampagne gemäß [menschlicher Referenz](HUMAN_PERFORMANCE_REFERENCE.md). Eine Messung erteilt keine Freigabe für Balanceänderungen.

### 14 – Persistence & Systems Engineer

Schützt Spielstände, Checkpoints, Browser-Speicher, Import, Export und Wiederherstellung. Prüft Validierung, Versionspfade und deterministische Fortsetzung in `src/persistence/` anhand des [Speichervertrags](SAVE_FORMAT.md). Belegt bei Fehlern und veralteten Schreibversuchen den Erhalt gültiger Daten. Hält Run, frühere Kampagne und POV getrennt.

### 15 – Build, Release & Documentation Engineer

Betreut Entwicklungswerkzeuge, Generatoren, GitHub Actions, Branches, PR-Vorbereitung, Änderungsnotizen und technische Dokumentation. Prüft die Offline-Ausgaben, den Pages-Unterpfad und den ausgelieferten Stand, soweit betroffen. Liefert 00 die Build- und CI-Belege für den geprüften Commit. Die Freigabeverantwortung bleibt bei 00.

## Gemeinsame technische Regeln

- Die [Laufzeitgrenzen](ARCHITECTURE.md#laufzeitgrenzen) erhalten. `RaceWeekend` koordiniert die aktive Session. Darstellung, Audio und Bedienoberflächen lesen den Rennzustand. Simulation, Reihenfolge der Zufallsaufrufe und gespeicherte Modelle bleiben reproduzierbar.
- Bestehende Module und Datenquellen erweitern. Eingriffe in Fahrverhalten, KI, Rennlänge, Werte oder andere Systeme brauchen den entsprechenden Auftrag. Frühere Modellversionen, IDs und Referenzen schützen. Bei unklarer Versionslage aktuelle Leser, Schreiber und Kompatibilitätstests gemeinsam prüfen.
- Pro Beitrag zuerst die relevante Ausgangslage sichern, dann während der Arbeit gezielt testen. Bei einer geänderten Schnittstelle die betroffenen Verbraucher erneut prüfen. Kein Paket übernimmt ungeprüft die Ergebnisse eines anderen Stands.

## Auswahl der Prüfungen

00 ordnet jedem Abnahmekriterium einen Prüfer und einen beobachtbaren Nachweis zu. Die folgenden Beispiele ergänzen die [gezielten Prüfungen](TESTING.md#gezielte-prüfungen). Nur die passenden Zeilen lokal ausführen. Für den aktuellen PR-Commit gilt immer die vollständige CI.

| Änderung | Geeigneter Nachweis |
| --- | --- |
| Anweisungen oder Dokumentation | Dateiumfang, Links, Überschriftenanker, Befehle und Übergaben prüfen. `git diff --check` und bei gestagten Dateien `git diff --cached --check` ausführen. |
| JavaScript, Daten, Build | `node --check` je geänderter JS-Datei, passende Generatorprüfung wie `npm run check:arcade-data`, bei betroffener Auslieferung `npm run build:offline` und den betroffenen Einstieg unter dem Pages-Prefix öffnen. |
| Simulation, Strecke, KI | Passende Unit-Tests aus dem Modulindex, bei berührten Referenzen `npm run test:reference`, bei Konturen `npm run check:arcade-boundaries`. Für Fahrverhalten reale Session mit festen Eingaben, Verkehr, Zielankunft, Kontakten und Expert-Vergleich prüfen. |
| Progression, Fähigkeiten, Balance | `npm test -- tests/unit/run-rewards.test.js`, je nach Fragestellung `npm run measure:run-progression` oder `npm run measure:ai-balance` mit unverändertem Vergleichsstand. |
| Persistenz | `npm test -- tests/unit/run-save-quota.test.js tests/unit/performance-legacy-compatibility.test.js` und betroffene Browserpfade für Reload, Importfehler, Altstand und Fortsetzen. |
| Bedienung und Darstellung | Betroffene Playwright-Spec, etwa `npx playwright test tests/browser/run-one-screen.spec.js --project=mobile-chromium`. Desktop und mobile Ausrichtungen vergleichen, Aktionen wirklich auslösen. Bei Grafik dieselbe Szene, Fahrkamera und Qualität vor und nach der Änderung aufnehmen. |
| Laufzeit und Ressourcen | Mit passendem Testserver über `npm run serve:test` etwa `npm run measure:arcade3d -- --race --mobile --software-webgl` aus einem zweiten Terminal. Für einzelne Strecken denselben Blickpunkt und die einschlägigen Budgets in `tests/browser/calendar-environments.spec.js` prüfen. |

Für Leistungsmessungen Gerät oder Emulation, Browser, Auflösung, Qualität, Szene, Last und Aufwärmphase konstant halten. Typische Bildzeiten und Spitzen getrennt von Renderaufwand und Speicher berichten. Bei Budgetüberschreitung Ursache mit 11 eingrenzen und nachbessern. Die Kosten einer GPU lassen sich aus Software-Rendering allein nicht ableiten.

Der Abschlussbericht kennzeichnet automatisierte Prüfungen mit Ergebnis, Browseremulation und Profil, visuelle Sichtprüfung sowie Tests auf echter Hardware getrennt. Ausgelassene Prüfungen samt Grund benennen. Mobiles Chromium und Playwright-WebKit belegen keinen Test auf einem physischen iPhone mit Safari.
