# Spezialausrüstung V2

|Stufe|Party-Modus|Abklingzeit|Raketen|Reifen-Ripper|Treffer / 30 000|
|---|---:|---:|---:|---:|---:|
|Basis|1 s|25 s|1|10 %|3064|
|+|2 s|20 s|2|20 %|6066|
|++|3 s|15 s|3|30 %|9063|

[Stufen, Kombination und echter Treffer](studio/equipment.webp) · [Mobile Auswahl](studio/mobile.webp)

Neue Runs verwenden Format 6 und Ausrüstung 2. Die Entscheidung heißt bei
jeder Stufe `rocket`. Beim Replay entspricht der Dauerzähler exakt der
Raketenanzahl minus eins (ohne Ausrüstung null). Jede Stufe reduziert zugleich
die Pause. Karten, Detaildialog, Build, Leihe, Qualifying und Rennen lesen
denselben Zustand. Unmögliche Dauerwerte und alte Wahl-IDs werden in V2
abgelehnt. Format 5 bleibt bei Ausrüstung 1, den alten beiden Wahl-IDs und
5/15/25 %. Frühere Formate 1–4 und der RunStore-Schlüssel bleiben erhalten.

Lincolns und Falkenheims Leihpakete nutzen bei einem Raketenupgrade sofort beide
Werte. Alderwicks Hybrid reduziert weiterhin nur die vorgesehenen Wirkungen.
Eisenbach modifiziert nur die Stahlstabilität. Bellarossas Grenze,
Blechwalzen, Redwood und KI-Zuteilung sind unverändert. Die gesonderte
[Offroad-Regel](FRANCE_V2_AND_PARTY_MODE_OFFROAD.md) ist an Ausrüstung 2 gebunden.

## Kontakt und Anzeige

Ein deterministischer Wurf beim neuen Seitenkontakt mit dem Spieler. Der alte
Zählerstrom und die Sperren bleiben bestehen. Der Treffer reduziert 360 Ticks
lang den Antrieb auf 65 % mit dem bisherigen sanften 82-%-Begrenzer. Die
Sperre beträgt 600 Ticks bei Erfolg, sonst 120. Keine neue Prüfung bei
fortdauernder Berührung. Nur die Physik meldet das getroffene Paar. Ein
kurzer Funkenfächer startet am Mittelpunkt der aufgelösten Kontaktpartner
(Näherung an die Kontaktfläche), der orange Pfeil folgt dem betroffenen
Fahrzeug bis zum Ablauf. Das HUD meldet 1,3 Simulationssekunden lang den
Treffer. Der lokale Impuls wird beim Laden verworfen, die Markierung kommt
aus dem gespeicherten Resttimer. Kein zusätzlicher Ton. Wiederverwendete
Geometrie, höchstens zwölf Funken und zwei Pfeilbalken pro betroffenem Auto.
Die Speicherstände enthalten keine Grafikobjekte.

## Technische Fahrten

`SPECIAL=2 node scripts/measure-special.js B A C` durchfährt mit Seed 42,
Redwood, S. Colbe, Anfänger und automatischem Piloten alle vier Wochenenden
inklusive Qualifying. Je drei Runden, normale Wertung. Zwischen den Rennen
Werkstattwunder Beschleunigung. Zeiten in Sekunden.

|Build|Bahrain|Kanada|England|Japan|
|---|---|---|---|---|
|3 × Rakete|P1 99,601|P1 92,448|P2 86,557|P2 122,251|
|3 × Ripper|P1 99,601|P1 92,716|P4 88,607|P1 123,133|
|Rakete, Stahl, Ripper|P1 99,601|P1 92,448|P4 88,601|P5 127,740|

A zündete im Rennen 0/4/4/7 Mal. B traf in England bei 22 Spielerkontakten
einmal t04. Die letzte Bildreihe zeigt diesen Lauf rund 0,05, 1 und 3,1 s
nach dem Treffer. A und C schieden im Finale aus. Die Fahrten testen
Funktion, keine statistische Überlegenheit eines Builds.
`tests/unit/france-items-v2.test.js` prüft zusätzlich 90 000 neue Episoden,
Timer, Wiederholungsschutz, Leihe und Hybrid. Die V1-Tests bleiben bestehen.
[Renderingkosten und Grenzen der Mobilmessung](GRAPHICS_ENGINE_V2.md).

`SPECIAL=2 node scripts/measure-special.js controls` stellte A1 mit 116 Restticks Schub und B2 mit aktivem Kontakt t04, 360 Ticks Verlangsamung und 600 Ticks Sperre wieder her. Der flüchtige Funkenstart wird nicht aus dem Checkpoint wiederholt.
