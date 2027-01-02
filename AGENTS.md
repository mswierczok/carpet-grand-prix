# Carpet Grand Prix: Entwicklungsregeln

- Hauptprodukt ist das statische Arcade-Rennspiel mit Roguelite-Kampagne.
  `index.html` führt zu `play.html`; `run.html` verwaltet die Run-Kampagne,
  `campaign.html` erhält frühere Kampagnenspielstände,
  `race.html` das gemeinsame Rennwochenende. `arcade.html` / `arcade3d.html`
  sind technische Fahrtests. Der [Modulindex](docs/ARCHITECTURE.md#modulindex)
  führt zu den Dateien, Fachverträgen und Testbefehlen des betroffenen Bereichs.
- Auf einem neuen `codex/*`-Branch vom aktuellen `main` arbeiten.
  Keine direkten Änderungen auf `main`. Für beauftragte Änderungen an Carpet
  Grand Prix gilt die dauerhafte Merge-Freigabe des Nutzers für die von Codex
  dazu erstellten PRs. Nach den lokalen Prüfungen den PR erstellen, die
  vollständige CI abwarten und bei Erfolg den geprüften Stand direkt ohne
  erneute Rückfrage in `main` mergen. Den Merge auf GitHub überprüfen.
  Abweichende Anweisungen im jeweiligen Auftrag haben Vorrang. Die Freigabe
  gilt nicht für fremde PRs. Bestehende Schutzregeln bleiben in Kraft.
- Die passive 26-Fahrer-Simulation ist archiviert unter
  `classic-simulation-archive-2026-11-21` (Commit `fc338593c33c8e25063fc5ffd22511f7ded9b3c9`).
  Keine neuen Funktionen darauf aufbauen und keine alten VM-/UI-Testadapter
  zurückholen. Historisch gekennzeichnete Dokumente und `docs/history/` sind keine
  Grundlage des aktuellen Rennsystems. Entfernte klassische Module nicht zurückholen.
- Abgeschlossener Legacy-Cleanup, Löschbelege und bewusst erhaltene Quellen:
  `docs/LEGACY_CLEANUP.md`. Keine weiteren kosmetischen Cleanup-Pakete einplanen.
  Run Phase 1 ist unter `docs/ROGUELITE_RUN_SYSTEM.md` dokumentiert. Weitere
  Phasen, echte Fähigkeiten, Items, Crew und Meta-Systeme benötigen eigene Aufträge.
- Physik, KI, Balancing, Zufallsaufrufe, Rennlängen, Streckenführung und
  aktuelle Oberfläche nur auf ausdrücklichen Auftrag ändern. Keine neue
  Engine und kein Framework einführen. Darstellung liest Rennzustand.
- Alle 13 Teams, 92 historischen Fahrer, 39 Kampagnenfahrerplätze,
  22 Strecken, acht Kampagnenstrecken und Originalillustrationen erhalten.
  Datenquelle: `src/data/historical/`; versionierte Exporte mit
  `npm run check:arcade-data` prüfen. Kein Build liest Simulations-HTML.
- Historische menschliche Bahrain-Referenz: 31,903 s Qualifying / 256,261 s über
  acht Runden, Redwood/S. Colbe im neu gestarteten freien Rennen (historisch 72).
  Kampagnen-Redwood hat Stärke 64. Gegnerzeiten/-plätze aus freien Screenshots
  nicht zur Roguelite-Kalibrierung verwenden; Zeiten nicht still in den anderen
  Kontext umrechnen. Ziele für unverändertes Kampagnen-Redwood: nahezu perfekt
  P5–P8, gut mit kleinen Fehlern P8–P10. Quelle und kontrollierte Messungen:
  `docs/HUMAN_PERFORMANCE_REFERENCE.md`. Alte PR-59-Vergleiche sind historisch.
- Fahrzeugmodell v2 und `flying-one-v1` gelten für neue Wochenenden.
  Gespeicherte v1-Wochenenden und deren Neustarts bleiben v1; explizite alte
  API-Deskriptoren bleiben gepinnt, aktuelle stehen unter `VehiclePerformance.current`.
  Fehlende Leistungs-/Qualifying-Kennungen erhalten alte uniforme Physik und
  Auslaufrunde + zwei schnelle Runden. Formeln/Overlays nur mit neuer Modellversion
  ändern; alte Checkpoints und Archivzeiten erhalten. Messungen und Vertrag:
  `docs/VEHICLE_PERFORMANCE_AND_QUALIFYING.md` und `docs/VEHICLE_BALANCE_V2.md`.
- Neue Kampagnenwochenenden verwenden zusätzlich `driving` v5 mit gespeichertem
  Seed und tatsächlicher Startliste. Fehlende Kennung erhält PR-56-KI; freie
  Rennen/POV-Meisterschaft erhalten keine stillen Fahrerboni. Fahrerattribute
  verändern normale KI-Entscheidungen, niemals manuelle Eingaben oder Fahrzeugwerte.
  Die Fassungen v1/v2/v3 sowie der veröffentlichte V4-Entwicklungsstand bleiben exakt fortsetzbar. Modelländerungen benötigen eine neue Version; keine alten Referenzen ersetzen.
  Vertrag/Messungen: `docs/DRIVER_PERSONALITIES_AND_DYNAMIC_RACING.md` und
  `docs/RACING_BALANCE_V3.md`. V4/V5 verändern KI-Befehle, nicht Fahrzeug-V2.
- Run-Gegnerentwicklung verwendet das separate gespeicherte `progression`-Modell
  v1 auf Fahrzeug-V2/Fahrer-V5. Stufe kommt nur aus dem Rennknoten; Level 1 bleibt
  exakt bisherig. Alte Wochenenden ohne Kennung nicht nachträglich verstärken;
  Neustart/Reload behalten Kennung und Parameter. Formeln/Entwicklung nur mit
  neuer Version ändern. Keine Kopplung an menschliche Zeiten oder Spielerbuilds.
  Vertrag und Messdaten: `docs/ROGUELITE_DIFFICULTY_PROGRESSION.md`.
- Neue Runs verwenden Format 2 und Teamfähigkeiten V1; alte Runs im Format 1
  bleiben ohne nachträgliche Fähigkeitsmigration. Rennwirkungen sind gemeinsame
  Spieler-/KI-Physik, Strategien ausschließlich Spielerentscheidungen. Keine
  KI-Inventare, Itemauswahl, Hybrid-Items, Crew oder Ersatzboni. RunProgression V1
  bleibt unverändert. V1-Werte und Zustände nur über neue Modellversionen ändern.
  Vertrag/Tests: `docs/TEAM_ABILITIES_V1.md`. Echte Event-Items bleiben ein eigener
  Auftrag; keine wirkungslosen Testbelohnungen als aktive Upgrades darstellen.
- Run-Speicher (`carpet_gp_roguelite_run_v1`) und frühere Kampagne niemals
  automatisch ineinander migrieren. Gespeicherte Angebote/Route/Ergebnisse und
  Niederlagen schützen. Ein bestätigter Session-Neustart vor dem eigenen
  Zieleinlauf setzt nur die laufende Session zurück. Im Run schreibt nur
  `RunStore.restartSession` diesen Rückschritt mit bekanntem Speichertoken.
  Qualifying-Ergebnis und Startaufstellung beim Rennneustart erhalten.
- Ausnahme auf ausdrücklichen Nutzerauftrag: Der bestätigte Rückweg zur
  Kampagnenübersicht darf ein noch nicht beendetes Wochenende auf das
  Pflichtqualifying zurücksetzen. Nur `RunStore.returnToMenu` schreibt diesen
  Rückschritt atomar mit bekanntem Speichertoken. Rückschritte über normale Importe/Saves
  bleiben gesperrt; nach Spieler-Zieleinlauf und bei
  endgültigen Ergebnissen kein Rücksetzen. Ein bestätigter neuer Run ersetzt den alten samt lokalem Run-Archiv atomar.
  Details: `docs/CAMPAIGN_NAVIGATION.md`.
- Kampagne, POV-Meisterschaft, POV-Werkstatt und freies Rennen getrennt
  erhalten. Speicherkennungen, IDs, Datenbank-Prüfsumme und validierte
  Migrationen nicht beiläufig ändern. Fehlerhafte/neuere Importe dürfen
  gültige Daten nicht überschreiben. Klassische Browserschlüssel niemals
  löschen oder umwidmen; `archive.html` darf sie nur lesend exportieren.
- GitHub Pages muss unter `/carpet-grand-prix/` ohne Anwendungsserver
  funktionieren. Die aktuellen Offline-Ausgaben einschließlich Navigation
  und eingebetteter Assets erhalten.
- Assetquellen und Generatoren: `docs/ASSETS.md`. Ein historischer Dateiname
  ist kein Löschgrund; gemeinsame Fahrzeug- und Porträtquellen bleiben aktiv.
- Passende Tests vor/nach Änderungen ausführen. Referenz-Fixtures nicht
  zum Beseitigen roter Tests überschreiben. Neue Referenzen brauchen einen
  dokumentierten, unveränderten Ausgangsstand. Test-Hooks ausschließlich
  in temporären Testkopien; keine Sonderphysik oder Testzufälle im Spiel.
- Auf Deutsch kommunizieren. Änderungen, Prüfergebnisse und Grenzen im PR
  nennen; mobile Chromium-Emulation ausdrücklich von echtem Safari trennen.

## Entwicklungsteam

Bei jedem Auftrag übernimmt der koordinierende Codex-Agent Rolle 00. Mit dem
Modulindex und den [Fachrollen](docs/DEVELOPMENT_AGENTS.md) die betroffenen
Systeme bestimmen und nur die benötigten Rollen auswählen. Für größere Aufgaben
den [Arbeitsablauf mit Übergabevorlagen](docs/MULTI_AGENT_WORKFLOW.md) verwenden.

Vor der Umsetzung Ziel, Abnahme, Abhängigkeiten, Schnittstellen, genau eine
Schreibzuständigkeit je Datei und die Integrationsreihenfolge festlegen.
Unabhängige Pakete bei verfügbarer Unterstützung gleichzeitig an echte
Codex-Unteragenten in getrennten Git-Worktrees delegieren. Abhängige Schritte
erst nach der nötigen Übergabe starten. Fehlt die Unterstützung, die mögliche
Aufteilung nutzen und serielle Arbeit als solche ausweisen.

Rolle 00 sammelt die Übergaben, prüft und integriert die Beiträge, verantwortet
die gemeinsamen Tests nach Entwicklungsstufe und berichtet einmal über
Abnahme, Leistung, offene Grenzen und Freigabe. Die obigen Projektregeln gelten
für alle Beteiligten.

## Entwicklungsstufen

Die Stufe ergibt sich aus der tatsächlichen Wirkung der Änderung. Maßgeblich
ist der am stärksten betroffene Bereich. Bei neuen Abhängigkeiten oder Folgen
die Stufe und den Prüfumfang neu bestimmen.

- **Level 1 – Quick Development.** Isolierte UI-, Design- und Textänderungen.
  Nur unmittelbar relevante Dateien und Tests verwenden. Bei sichtbaren
  Änderungen die betroffenen Ansichten und Viewports gezielt prüfen.
- **Level 2 – Standard Development.** Neue Funktionen und Bugfixes. Betroffene
  Module, direkte Aufrufer, Abhängigkeiten und relevante Regressionstests
  prüfen. Bei Browser- oder Speicherverhalten den betroffenen echten Ablauf
  einschließlich relevanter Fehler- und Reload-Pfade testen.
- **Level 3 – Core Development.** Physik, KI, Balancing, zentrale
  Spielmechaniken und Speicherformate. Breite Regressionen, versionierte
  Checkpoint- und Kompatibilitätsprüfungen sowie die fachlich relevanten
  Vergleichsmessungen gegen einen unveränderten Ausgangsstand durchführen.

In neuen Chats mit diesen Regeln und dem Modulindex beginnen. Suche auf
relevante Pfade eingrenzen und passende Abschnitte lesen. Historische
Dokumentation, Rohmessungen, generierte Dateien und Bildmaterial nur bei
konkretem Bedarf einlesen. Reguläre Testläufe dürfen weiterhin alle benötigten
Referenzen und Assets verwenden.

Die [lokale Prüfschleife](docs/TESTING.md#gezielte-prüfungen) auf die Änderung
zuschneiden und vollständige Läufe pro unverändertem Prüfstand nur bei einem
konkreten Anlass wiederholen. Für jede Stufe muss die vollständige
CI vor dem Merge für den aktuellen PR-Stand erfolgreich sein.
