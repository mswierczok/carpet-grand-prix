# Zusammenarbeit im Entwicklungsstudio

Agent 00 führt den Auftrag von der Analyse bis zum geprüften Merge. Die
[Rollen und Prüfkriterien](DEVELOPMENT_AGENTS.md) helfen bei der Auswahl.
[AGENTS.md](../AGENTS.md) gilt auch in jedem Teilauftrag.

## Vom Auftrag zum Release

1. **Analyse.** Ziel und geschützte Systeme festhalten. Im [Modulindex](ARCHITECTURE.md#modulindex)
   die betroffenen Laufzeitgrenzen, Aufrufer und Tests ermitteln. Die stärkste Auswirkung
   bestimmt die Entwicklungsstufe. Vorher-Zustand und passende Vergleichswerte sichern.
2. **Planung.** Je Arbeitspaket eine verantwortliche Rolle, erlaubte Dateien,
   Ergebnis und prüfbare Abnahme festlegen. Festhalten, wer welche Schnittstelle
   liefert, wer sie benötigt und welche Pakete sofort starten können.
3. **Delegation.** Agent 00 wählt selbstständig die benötigten Rollen. Bei kleinen,
   unteilbaren Aufgaben kann er die Fachrolle selbst übernehmen. Vor dem ersten
   Schreibzugriff gibt jede Rolle die Startmeldung ab. Agent 00 klärt Überschneidungen.
4. **Umsetzung.** Unabhängige Pakete gleichzeitig an verfügbare Codex-Unteragenten
   in eigenen Worktrees vergeben. Abhängige Arbeit erst nach bestätigter Übergabe
   beginnen. Jede Rolle prüft ihr Ergebnis und meldet es mit Commit oder Diff zurück.
5. **Integration.** Agent 00 sammelt alle Übergaben und prüft Änderungen gegen die
   Dateizuteilung. Zuerst gemeinsame Verträge und Daten, dann Verbraucher, zuletzt
   die zentrale Verdrahtung integrieren. Tests mit den jeweiligen Änderungen übernehmen.
6. **Prüfung.** Auf dem integrierten Stand die [gezielten Prüfungen](TESTING.md#gezielte-prüfungen)
   samt relevanten Übergängen zwischen Modulen ausführen. Fehler dem zuständigen
   Paket zuordnen und nach der Korrektur alle betroffenen Nachweise erneuern.
7. **Abnahme.** Agent 00 gleicht jedes Kriterium mit einem Ergebnis ab, prüft
   Leistungsbudget, Kompatibilität und Umfang und benennt offene Grenzen.
   Fehlende Pflichtprüfungen und ungelöste Konflikte blockieren die Freigabe.
8. **Release.** Agent 00 erstellt einen gemeinsamen Bericht und PR. Für die Freigabe
   gelten der aktuelle Auftrag und [AGENTS.md](../AGENTS.md). Die ältere Einzelabfrage
   in [WORKFLOW.md](WORKFLOW.md) ist für eigene PRs mit dauerhafter Freigabe überholt.
   Nach vollständig grüner CI den geprüften PR-Stand gemäß diesen Regeln
   mergen und auf GitHub verifizieren. Neue Commits erfordern die CI für den neuen Stand.

## Auswahlbeispiele

Die Tabelle zeigt mögliche Zuschnitte. Der konkrete Auftrag bestimmt, ob weitere
Rollen nötig sind, etwa 14 bei einer Änderung des Speicherformats.

| Auftrag | Unabhängig starten | Übergabe und Folgearbeit |
| --- | --- | --- |
| Neue Rennstrecke | 01 entwirft den Verlauf, 04 die Kulissen, 05 die Materialien. 12 bereitet Grenztests vor. | 01 liefert Mittellinie, Breite, Höhen und Checkpoints. Erst dann platziert 04 die Kulissen und 03 prüft die KI-Linien. 12 fährt die integrierte Strecke. |
| Driften auf Schnee | 02 untersucht die Fahrdynamik, 13 misst die Ausgangslage. 12 definiert reproduzierbare Manöver. | Nach Festlegung der Schlupf- und Bodenkontaktwerte prüft 03 die KI und 06 setzt die Sprühspur um. 13 vergleicht dieselben Fahrten. |
| Neues Spezialitem | 08 definiert Wahl und Wirkung, 07 entwirft den Anbau, 12 plant Aktivierungstests. | Nach Freigabe von Kennung und Zuständen implementiert 02 die Fahrwirkung. 07 und 06 lesen für Modell und Effekt die vereinbarte Renderpose. |
| Mobiles Menü | 09 bearbeitet Layout und Bedienung, 11 misst den bisherigen Aufwand, 12 erstellt die Viewport-Fälle. | Am integrierten Menü prüft 12 Auswahl, Scrollen und Rückweg. 11 wiederholt die Messung mit identischen Viewports. |
| Neue Kampagnenphase | 08 entwirft die Entscheidungen, 13 ermittelt Vergleichsdaten, 14 prüft alte Spielstände, 12 plant Reload-Fälle. | Nach dem Phasenvertrag übernimmt 14 die Speicherung und 03 das beauftragte Gegnerverhalten. 12 prüft Fortsetzen und 13 die Progression. |
| Rendering überarbeiten | 04 plant Objektdetails, 05 untersucht den vorhandenen Renderpfad, 11 und 12 sichern Messwerte und Vergleichsbilder. | Nach Festlegung von Materialeingaben und Budget arbeiten 04 und 05 getrennt an Geometrie und Shadern. 11 und 12 vergleichen dieselben Kameraposen. |

## Worktrees und Dateiverantwortung

Ein Unteragent erhält einen konkreten Arbeitsordner, Branch und Basis-Commit.
Vor Änderungen dort `git status -sb` und `git rev-parse HEAD` prüfen. Ein
Worktree isoliert Dateien. Erst gleichzeitig laufende Unteragenten bedeuten
parallele Ausführung.

Beispiel für einen neuen Menüauftrag im sauberen Repository. Namen und freie
Verzeichnisse pro Auftrag wählen. Agent 00 legt die gemeinsame Basis an.

```sh
git fetch origin main
git switch -c codex/menu-integration origin/main
base=$(git rev-parse HEAD)
git worktree add -b codex/menu-layout ../cgp-menu-layout "$base"
git worktree add -b codex/menu-tests ../cgp-menu-tests "$base"
git worktree list
```

Agent 00 startet über die verfügbare Codex-Funktion für Unteragenten je
unabhängigem Paket einen Auftrag. Den absoluten Worktree-Pfad, die aufgelöste
Commit-ID und die Angaben der Startmeldung direkt mitgeben. Alle startbereiten
Pakete vergeben, bevor auf Ergebnisse gewartet wird. Die Unteragenten melden
an 00 zurück. Nur 00 koordiniert weitere Delegation, Push und PR.

| Rolle | Eigene Dateien | Sofort möglich | Abhängige Prüfung |
| --- | --- | --- | --- |
| 09 | `styles/run.css` | Menülayout anhand bestehender Selektoren anpassen | Nach dem gemeinsamen Test von 12 etwaige Layoutfehler beheben |
| 12 | `tests/browser/run-one-screen.spec.js` | Test für die vereinbarten Viewports und Aktionen schreiben und auf der Basis ausführen | Nach Integration von 09 denselben Fall erneut ausführen |
| 11 | Nur lesend | Vergleichswerte im unveränderten Checkout sichern | Am integrierten Stand unter gleichen Bedingungen wiederholen |
| 00 | Integration, bei Bedarf `run.html` | Selektoren und Abnahmekriterien festlegen | Nach den Übergaben Layout und Test zusammenführen, Ergebnis abnehmen |

Die Umsetzung von 09 und der Testentwurf von 12 sind unabhängig. 00 wartet
auf deren geprüfte Beiträge, bevor die gemeinsame Prüfung startet. Bei einer
nötigen HTML-Änderung liefert 00 die neuen Selektoren zuerst. Auch Generatoren
und ihre Ausgaben einem einzigen Paket zuordnen. Ein Wechsel der Zuständigkeit
braucht eine abgeschlossene Übergabe.

- **Abhängigkeiten.** Eine Schnittstelle beschreibt Eingabe, Ausgabe, Einheiten,
  optionale Felder, Version und Fehlerfälle. Braucht ein Verbraucher ausführbaren
  Code, startet sein Worktree vom freigegebenen Zwischenstand. Dessen Commit
  nur einmal integrieren.
- **Ressourcen.** In frischen Worktrees mit Node-Tests die Abhängigkeiten gemäß
  [Testanleitung](TESTING.md) aus dem Lockfile installieren. Unabhängige Tests
  mit getrennten Ausgaben parallel starten.
  Playwright erwartet lokal Port 4173. Auf demselben Host Läufe gegen verschiedene
  Worktrees nacheinander ausführen und die Herkunft des Servers prüfen. Auch
  Berichte, Bilder und `dist/` trennen. Messungen ohne konkurrierende Last
  durchführen. Builds und Belege nur bei gleichen Eingaben wiederverwenden.
- **Konflikte.** Bei unerwartet gemeinsam benötigten Dateien die betroffenen
  Schreibarbeiten anhalten. Agent 00 entscheidet über Vertrag und Reihenfolge,
  eine Rolle löst den Konflikt. Fremde Änderungen bewahren und die gemeinsame
  Funktion danach erneut prüfen.
- **Integration.** Agent 00 prüft im Integrationsbranch je Übergabe
  `git show --stat <commit>` und den Diff. Geprüfte Teilcommits in der geplanten
  Reihenfolge etwa per `git cherry-pick <commit>` übernehmen. Vor dem PR
  `git diff --check origin/main...HEAD` und `git status -sb` prüfen. Nur eigene,
  saubere und vollständig gesicherte Worktrees nach Abschluss mit
  `git worktree remove <pfad>` entfernen.
- **Begrenzte Umgebung.** Ohne Worktrees getrennte Checkouts nutzen oder im
  gemeinsamen Checkout Schreibzugriffe streng trennen. Branchwechsel dort
  während anderer Arbeiten vermeiden. Ohne Unteragenten arbeitet Agent 00 die
  Rollen nacheinander ab und nennt das im Bericht. Bei wenigen Plätzen die
  unabhängigen Pakete in Gruppen starten.

## Übergaben zum Kopieren

Die Meldungen gehören zum Auftrag. Kurze Angaben mit Pfaden, überprüfbaren
Ergebnissen und Verweisen auf vorhandene Belege genügen.

### Startmeldung jeder Rolle

```text
Rolle und Ziel             …
Basis, Worktree, Branch     …
Betroffene Dateien         … (Schreibrechte und nur gelesene Dateien getrennt)
Abhängigkeiten             … (Lieferant, Schnittstelle, verfügbar oder wartend)
Erwartetes Ergebnis        …
Abnahmekriterien           … (Test oder Messwert je Kriterium)
```

### Abschlussmeldung jeder Rolle

```text
Rolle, Commit oder Diff    …
Geänderte Dateien          …
Umgesetztes Verhalten      …
Prüfungen und Ergebnisse   … (Befehl, Umgebung, Beleg, Vorher/Nachher)
Grenzen und offene Risiken …
Integration                … (Vorgänger, Folgearbeiten, erneut zu prüfende Fälle)
```

### Gemeinsamer Bericht von Agent 00

```text
Auftrag und Ergebnis       … (Abnahmekriterien mit Belegen)
Rollen und Ausführung      … (tatsächlich parallel, seriell, Abhängigkeiten)
Integrierte Änderungen     … (Module, gemeinsame Verträge, geschützte Systeme)
Automatisierte Prüfungen   … (bestanden, fehlgeschlagen, ausgelassen mit Grund)
Browser und Sichtprüfung   … (Emulation, Viewports, manuell geprüfte Bilder)
Reale Geräte               … (Gerät und Browser oder ausdrücklich ungetestet)
Leistung und Grenzen       … (Messbedingungen, Vergleich, verbleibende Risiken)
Freigabe                   … (PR, geprüfter Commit, CI, verifizierter Merge)
```
