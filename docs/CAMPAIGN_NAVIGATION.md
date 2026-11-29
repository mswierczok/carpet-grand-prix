# Kampagne neu beginnen und aus dem Rennen zurückkehren

Ausgangsstand: PR #59, `57844a7881e55d9dd04cf7c96b0786f48e1a5005`.
Fahrphysik, KI, Fahrzeugwerte, Rennlängen und Run-Ziele bleiben unverändert.

## Ganze Kampagne neu beginnen

Die obere, auch auf der Karte erreichbare Navigation enthält
**Kampagne zurücksetzen**. Nach Bestätigung folgen Team- und Fahrerwahl.
Bis zum tatsächlichen Start bleibt der bisherige Run unverändert gespeichert;
**Zur aktuellen Kampagne zurück** bricht die Vorbereitung ab. Auch ein Reload
zeigt wieder den unveränderten bisherigen Run.

Erst nach Fahrerwahl und Startbutton entsteht ein neuer Run mit neuer ID,
neuem Seed und neuen einmalig gespeicherten Angeboten. Bahrain ist der Einstieg.
Der alte Run einschließlich aller Ergebnisse wandert über die bestehende
`RunStore.replace`-Logik ins Archiv. Ändert ein anderer Tab den Stand während
der Vorbereitung, gilt die vorherige Bestätigung nicht für diesen neuen Stand.

## Rückweg im Renn-Pausenmenü

**Zur Kampagnenübersicht** im Zahnrad-Menü und der bisherige Kampagnen-Link
unter Spielstand verwenden dieselbe bestätigte Aktion. Sie unterstützt aktuelle
Runs und die bisherige Kampagne. Bei einem unfertigen Wochenende werden dessen
Qualifying, Startaufstellung und Rennversuch verworfen. Das nächste Öffnen
beginnt wieder pausiert beim Pflichtqualifying. Team, Fahrer, Route, besuchte
Knoten, Angebote, Entscheidungen und frühere Ergebnisse bleiben erhalten.
Fahrzeug-/KI-Version, Wochenend-Seed und Qualifying-Format bleiben ebenfalls
beim bisherigen Modell.

Ablehnen verwirft nichts und lässt das Spiel pausiert. Reguläres Fortsetzen
verwendet weiterhin den Drei-Sekunden-Countdown. Eingaben und Countdown werden
vor dem Rückweg über den vorhandenen Pausenpfad gestoppt. Nach Spieler-Zieleinlauf
wird nichts zurückgesetzt, auch wenn andere Fahrzeuge noch fahren. Der Rückweg
schließt dann das Pausenmenü und lässt dieselbe native Sitzung bis zu allen
13 Zieleinläufen weiterlaufen. Erst nach erfolgreicher Speicherung des vollständigen
Ergebnisses wechselt das Spiel automatisch zur Übersicht. Die Zeit des Spielers
bleibt unverändert; fehlende Gegnerzeiten werden tatsächlich gefahren. Niederlagen
und Siege bleiben endgültig; der normale Ergebnis-Rückweg bleibt erhalten.

## Korrektur des blockierten Run-Fortschritts nach PR #61

Ausgangscommit: `02189919aecb8e16cd83df4f0d7967de7f47c325`.
Der bisherige Rückweg speicherte nach dem Spieler-Zieleinlauf den Zustand
`finishing` und verließ die pausierte Sitzung. `Campaign.capture` archiviert
korrekt erst bei `finished` (alle 13 Fahrzeuge). Deshalb blieb die Karte auf
demselben Grand Prix; ihr Hinweis auf Pflichtqualifying wirkte wie ein Neustart.
Im Browser war Event A in diesem Zustand reproduzierbar gesperrt.

Die Rennoberfläche beendet nun den noch offenen Zieleinlauf des Feldes vor dem
Rückweg. Ein Reload oder das erneute Öffnen einer bereits so gespeicherten Sitzung
setzt ebenfalls ausschließlich diesen Zieleinlauf fort und öffnet anschließend
die Run-Map. Die Karte kennzeichnet solche älteren Zwischenstände ausdrücklich
als gespeicherten Zieleinlauf. Keine automatische Rücksetzung und kein neues
Qualifying. Bereits vollständig archivierte Ergebnisse bleiben unverändert.

Speicherformat, CAS-Konfliktschutz, Run-Regeln, Physik, KI und Timing sind
unverändert. Scheitert das Speichern, bleibt die Sitzung erhalten und der Rückweg
wird blockiert. Während des Feld-Zieleinlaufs bleiben Zahnrad und Pause erreichbar.
Ein langsames oder festhängendes KI-Fahrzeug wird nicht durch eine erfundene
Zielzeit ersetzt. Ohne alle 13 gültigen Zeiten erfolgt keine Ergebnisfreigabe.

Regression: `tests/browser/run-progress-regression.spec.js` fährt verbleibende
Fahrzeuge real bis ins Ziel und prüft Run-Map → Event A → Kanada, Reload,
Offline-Ausgabe, Speicherkonflikt und Kompatibilitätskampagne. Die Ausgangszustände
stammen aus einem nativen 13-Fahrzeug-Wochenende mit der öffentlichen Ein-Runden-
Testoption; Zeiten und Positionen werden nicht verändert. Desktop sowie mobile
Chromium-Emulation (Hoch-/Querformat); kein Test auf physischem iPhone/Safari.

### Prüfergebnisse der Zieleinlauf-Korrektur

- 58 Unit-/Speicherprüfungen in acht Dateien erfolgreich: Run-Routen und
  Ausscheiden, Kampagnenfortschritt, Rücksetzen, historische Checkpoints, HUD
  und Drei-Sekunden-Fortsetzung.
- Desktop und mobile Chromium-Emulation: jeweils 21 Browserfälle erfolgreich
  (42 insgesamt), einschließlich je sechs neuer Zieleinlauf-/Fortschrittsfälle.
  Mobile Wiederaufnahme auch bei 844 × 390;
  bestehende Navigation prüft zusätzlich 320 Pixel Breite.
- Zusätzlicher nativer Bahrain-Prüflauf über unveränderte acht Runden:
  13 Qualifying-Zeiten und 13 Zieleinläufe, gespeicherter Spieler-Zieleinlauf
  nach Wiederherstellung exakt erhalten, Ergebnis einmal archiviert,
  Event A abgeschlossen und Kanada vorbereitet. Anfänger-KI mit Testfahrregler,
  Fahrzeugmodell V2/Kampagne und Fahrermodell V5; kein menschlicher Balancingtest.
- `npm run build:offline`, `npm run check:arcade-data` und `git diff --check`
  erfolgreich. Die Datenprüfung erhält 22 Strecken, 13 Teams und 92 Fahrer.

## Begrenzte Ausnahme und sichere Speicherung

Der ursprüngliche Run-Auftrag verbot Wiederholungen ab Rennstart. Der spätere
ausdrückliche Nutzerauftrag erlaubt jetzt den bestätigten Rückweg mit Rücksetzen
eines noch unfertigen Wochenendes. **Rennen neu starten** bleibt direkt im
gewerteten Run-Rennen gesperrt.

`CampaignNavigation` erfasst zuerst den aktuellen nativen Zustand, schützt
feststehende Ergebnisse und erzeugt gegebenenfalls ein neues Grid aus derselben
versionierten Konfiguration. Keine zweite Simulation und kein neues Speicherformat.
`RunStore.returnToMenu` leitet Identität, Route und Archiv nur aus dem bekannten
gültigen Slot ab. Allgemeine `save`-/`replace`-/Importregeln und
`RogueliteRun.compatibleProgress` werden nicht gelockert.

Ein veralteter Tab, ungültige/neue Daten oder Speicherfehler verhindern das
Schreiben und die Navigation. Das Spiel bleibt pausiert, zeigt den Fehler und
erlaubt Export. Erst nach erfolgreichem Schreiben wird navigiert; `departing`
verhindert das erneute Autosave des alten Versuchs bei `pagehide`.
Die bisherige Kampagne nutzt dieselbe reine Rücksetzfunktion mit ihrer eigenen
Speicherverwaltung. Ihr separater kompletter Neustart wird nicht neu definiert.
Freie Rennen und POV-Meisterschaft erhalten keinen Kampagnen-Rücksetzbutton.

## Ursprüngliche Prüfungen (PR #61)

`npx vitest run tests/unit/campaign-navigation.test.js` nutzt zuerst echte
13-Fahrzeug-Qualifying-/Rennzustände. Nur in der Testumgebung wird die öffentliche
Ein-Runden-Option gesetzt. Beide Rücksetzpfade, Archiv-/Ergebnisschutz, alte
Versionen, Zieleinlauf vor den übrigen Fahrzeugen, unveränderte allgemeine
Rollback-Sperren und Speicherfehler sind geprüft.

`npx playwright test tests/browser/campaign-navigation.spec.js` bedient echte
Bestätigungen, Auswahl, Zahnrad-Menü und Qualifying auf Desktop und mobilem
Chromium. Fälle: Abbrechen, kompletter Neustart mit Archiv, Rückkehr aus
Qualifying/gewertetem Rennen, Reload, Speicherkonflikt und bisherige Kampagne.
Der Qualifying-Rückweg wird zusätzlich eingebettet offline geprüft. Die
verkürzte Renndistanz gehört ausschließlich zur Testkopie; Qualifying und
Fahrzeugbewegungen bleiben echt. Kein echter iPhone-/Safari-Test wird behauptet.

Lokale Ergebnisse: sechs neue Navigationstests, ein zusätzlicher Test des Ladens
unveränderter älterer Messquellen, zwei bestehende Legacy-Schutztests
und 45 bestehende Run-/Kampagnen-/HUD-/KI-Kompatibilitätstests erfolgreich.
Alle zwölf Browserfälle wurden auf Desktop und mobilem Chromium erfolgreich
geprüft, betroffene Fälle nach Korrektur der Testbeobachtung gezielt wiederholt.
Der mobile Neustart wird zusätzlich bei 320 Pixel Breite ohne Seitenüberbreite
geprüft. Der finale Offline-Build ist erfolgreich.

Tatsächliche Spielansichten:

![Desktop: Bahrain abgeschlossen, Event-Knoten freigegeben](campaign-navigation/desktop-completed-run-progress.png)
![Mobil: Bahrain abgeschlossen, Event-Knoten freigegeben](campaign-navigation/mobile-completed-run-progress.png)

![Desktop: Kampagne zurücksetzen](campaign-navigation/desktop-campaign-reset.png)
![Mobil: Kampagne zurücksetzen](campaign-navigation/mobile-campaign-reset.png)
![Desktop: Rückkehr im Pausenmenü](campaign-navigation/desktop-campaign-return-menu.png)
![Mobil: Rückkehr im Pausenmenü](campaign-navigation/mobile-campaign-return-menu.png)
