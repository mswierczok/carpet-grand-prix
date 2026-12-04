# Teamfähigkeiten V1

Ausgangsstand: `949b4f4a976972682e30ce37400305185bc3137d` (gemergter PR #64).
Branch: `codex/team-abilities-v1`. Neue Runs verwenden Run-Format 2 und feste
Teamfähigkeiten V1. Alle zwölf derzeit gesperrten Teams bleiben gesperrt.
Redwood ist weiterhin das einzige neue Spielerteam. Die Rennfähigkeiten der
gegnerischen Teams sind in neuen Runs bereits wirksam.

## Drei getrennte Verantwortlichkeiten

- **Rennfähigkeit:** dieselbe Aktivierungsprüfung und dieselbe Physik für Mensch
  und KI. Kein KI-exklusiver Ersatzbonus.
- **Strategie:** nur ein menschlicher Spieler besitzt den Run-Build, entscheidet
  über Angebote und erhält permanente Verbesserungen. KI-Einträge besitzen nur
  ihre festen Rennzustände, niemals Inventare, Evententscheidungen oder Crew.
- **Information:** nur situative Spielerinformation, kein Leistungsersatz für KI.

`src/data/team-abilities.js` ist die zentrale, eingefrorene Definition aller
13 IDs, Teamzuordnungen, Typen, Beschreibungen, Werte, Bedingungen und Rechte.
`TeamAbilityRacing` enthält die gesamte situative Rennlogik; `TeamAbilityStrategy`
die Spielerentscheidungen und vorbereiteten Itemtransaktionen. Native Session,
UI und Speicher nutzen diese Module statt teamabhängiger Kopien pro Spielmodus.

Fahrzeug-V2, Fahrer-/KI-V5 und RunProgression V1 bleiben eigenständige Modelle.
`run-progression.js`, die Fahrerattribute, historischen Werte, Strecken und
Rennlängen sind unverändert. Teamfähigkeiten ersetzen die feste Gegnerentwicklung
nicht und lesen weder Spieler-Build noch menschliche Referenzzeiten, um Gegner
nachträglich anzupassen.

## Status je Team

„Implementiert“ bezeichnet den Effekt im neuen Fähigkeitsmodell. Die zwölf
anderen Teams werden dadurch **nicht** für die Spielerauswahl freigeschaltet.
„Teilweise“ / „Item-System erforderlich“ wird auch in der Oberfläche erklärt.

| Team | Fähigkeits-ID / Name | Typ | Spieler | KI | Stand |
| --- | --- | --- | --- | --- | --- |
| t01 Vauclair | `race-oracle` · Das Rennorakel | Information | Tatsächliche geplante Linie eines nahen KI-Gegners | kein Ersatzbonus | implementiert |
| t02 Alderwick | `constructor` · Der Konstrukteur | Strategie | einmalige Hybrid-Konstruktion vorbereitet | keine Items / Hybride | Item-System erforderlich |
| t03 Falkenheim | `sector-poker` · Sektor-Poker | Strategie | optionale messbare Herausforderung, zusätzlicher Angebotsplatz | keine Herausforderung | Herausforderung implementiert; echte Belohnung ausstehend |
| t04 Bellarossa | `red-wall` · Die Rote Mauer | Rennen | weniger seitliche Kontaktverdrängung | identisch | implementiert |
| t05 Eisenbach | `development-lab` · Entwicklungslabor | Strategie | geeignete Upgrade-Boni verstärken | keine Verstärkung | Item-System erforderlich |
| t06 Orange | `lateral-thinker` · Querdenker | Rennen | Lenkreaktion in engen langsamen Kurven | identisch | implementiert |
| t07 Ragos | `rhythm-change` · Rhythmuswechsel | Rennen | kurzer Schikanen-Effekt | identisch | implementiert |
| t08 Mugan | `hunter` · Der Jäger | Rennen | Beschleunigung hinter einem realen Gegner | identisch | implementiert |
| t09 Lincoln | `improviser` · Improvisationstalent | Strategie | zusätzlicher gespeicherter Angebotsplatz | keine Angebote / Items | Platz implementiert; echte Belohnung ausstehend |
| t10 Panther | `predator-reflex` · Raubtierreflex | Rennen | kurzer Vorteil nach echtem Kurvenbremsen | identisch | implementiert |
| t11 Rivage | `slipstream-pirate` · Windschattenpirat | Rennen | verstärkt gültigen Windschatten | identisch | implementiert |
| t12 Vespera | `gap-courage` · Mut zur Lücke | Rennen | kurzer Vorteil beim echten Nebeneinanderfahren | identisch | implementiert |
| t13 Redwood | `workshop-miracle` · Werkstattwunder | Strategie | echte dauerhafte Auswahl nach bestandenem Rennen | keine Werkstatt-Upgrades | vollständig spielbar |

## Rennregeln und Werte

Alle Werte stehen zentral in der Definition, nicht in Fahrerprofilen oder
Schwierigkeitsstufen. Änderung veröffentlichter Werte benötigt eine neue Version.
Kein Effekt verändert Rundenzeiten, Platzierungen, Timing-Gates oder Fortschritt.

### Vauclair – Das Rennorakel

Nur ein menschlicher Vauclair-Fahrer erhält einen Hinweis. Ein aktiver Gegner
muss im selben lokalen Korridor innerhalb 35 m vorausfahren. Aus dessen realem
`driver.lane` und `driver.defending` entstehen Hinweise wie „Hält die Ideallinie“,
„Verteidigt innen“ oder „Weicht nach außen aus“. Innen/außen beziehen sich auf die
kommende tatsächliche Kurve. Auf Geraden werden reale Links-/Rechtslinien benannt.
Es wird kein künftiger Erfolg oder noch nicht getroffener KI-Entschluss erfunden.

Der Hinweis verschwindet ohne relevante Situation. Kein dauerhaftes allgemeines
Fähigkeits-HUD, kein Motor-/Gripbonus. Für KI-Vauclair hat diese Fähigkeit keine
Wirkung. Die tatsächliche KI-Absicht bleibt Teil des bisherigen gespeicherten
Fahrzustands; der Text selbst wird daraus abgeleitet.

### Bellarossa – Die Rote Mauer

Bei einem seitlichen, hinreichend gleichgerichteten Fahrzeugkontakt wird der
normale halbe Verdrängungsanteil auf `0,5 × (1 − 0,30) = 0,35` reduziert.
Der andere Wagen übernimmt `0,65` der erforderlichen Trennung. Auch der normale
Kontaktimpuls nutzt diese Anteile; die gesamte relative Trennwirkung und der
bisherige Rückprallfaktor werden nicht erhöht. Es entsteht kein zusätzlicher
Impuls nur zur Erzeugung eines Effekts.

Die Kontakt-Normale muss überwiegend quer zur Fahrzeugrichtung liegen
(Betrag des seitlichen Skalarprodukts >0,85, gemeinsame Richtung cos >0,8).
Offroad-/Wandtreffer sind nicht berechtigt. Wenn die gewichtete Trennung an der
Begrenzung keinen sicheren Platz besitzt, fällt die Auflösung auf den bisherigen
sicheren Pfad zurück. Keine Änderungen an Wand-/Seilphysik, Grip, Topspeed,
Beschleunigung, Fahrereingaben oder Überholregeln. Es gibt keine Unverwundbarkeit.

Die Fähigkeit verwendet denselben Kollisionssolver für Spieler und KI. Ein
kurzer Aktivitätszustand von 0,15 s ist für Darstellung/Diagnose verfügbar; ein
zusätzlicher roter Shader wird hier nicht eingeführt. Kontakte und ihre Folgen
entstehen weiterhin aus tatsächlichen Fahrzeugpositionen.

### Orange – Querdenker

+3 % auf Lenkreaktion und Rückstellreaktion, ausschließlich bei 5–65 km/h,
enger tatsächlicher Kurve (Betrag der lokalen Krümmung ≥0,012 rad/Welteinheit),
Lenkbefehl ≥0,55 und zur Kurve passender Lenkrichtung. Keine zusätzliche
Geschwindigkeit oder allgemeine Gripänderung. Geradeaus-Wackeln reicht nicht.
Der Effekt wird jeden Physikschritt aus der echten Situation abgeleitet.

### Ragos – Rhythmuswechsel

Nach zwei entgegengesetzten echten Kurven ab 75 km/h: +2 % Lenkreaktion und
+1 % maximaler Querbeschleunigungsgrenze für 1,5 s; 4 s Abklingzeit ab Aktivierung.
Jede Kurvenrichtung muss mindestens 12 Welteinheiten tatsächlich vorwärts
abgefahren werden, Krümmung ≥0,004, mit passendem Lenkbefehl. Die Kombination muss
innerhalb 2,5 s erfolgen. Rückwärtsfahrt, Rücksetzung, Gerade oder bloßes
Lenkpendeln erzeugen keine gültige Kombination. Verlauf und beide Timer werden
mit der Session gespeichert.

### Mugan – Der Jäger

+1,5 % Motorbeschleunigung beim Gasgeben, ohne Bremse, ab 15 km/h und mit einem
aktiven Gegner innerhalb 35 m voraus. Die Prüfung verwendet lokalen Streckengap,
reale Weltposition, Richtung, Fahrbahnkorridor und Höhe. Parallelstraßen,
Gegenrichtungen, verschiedene Brückendecks und weit entfernte Streckenarme
werden ausgeschlossen. Kein höheres dauerhaftes Tempolimit und kein Sprung der
Geschwindigkeit. Ohne Situation sofort wieder normale Parameter.

### Panther – Raubtierreflex

Mindestens 0,18 s echter Bremsbefehl ≥0,4 mit mindestens 8 km/h tatsächlichem
Geschwindigkeitsverlust und geometrischem Kurvenbezug. Anschließendes Gasgeben
aktiviert +2 % Beschleunigung für 1,2 s, bei 3,5 s Abklingzeit. Antippen auf
Geraden genügt nicht. Bremsdauer, Startgeschwindigkeit, Kurvenbezug und Timer
sind gespeicherter Rennzustand, keine nachträgliche Zeitstrafe oder Belohnung.

### Rivage – Windschattenpirat

Die echte vorhandene Windschattenwirkung wird um 25 % ihres eigenen Wertes
verstärkt. Das unveränderte native Slipstream-System entscheidet weiterhin über
Quelle, Mindestgeschwindigkeit, Korridor, Abstände und zeitlichen Aufbau.
Ohne gültigen Windschatten bleibt jeder Fahrzeugparameter unverändert.

Die optionale V1-Erweiterung reduziert den aerodynamischen Widerstand entsprechend
und erweitert die vorhandene Windschatten-Grenze von 5 auf höchstens 6,25 km/h
über der Basis. Das ist keine direkte Geschwindigkeitszuweisung. Die bestehende
Aufholhilfe bleibt ein getrenntes, unverändertes System. Beide mechanischen
Kontexte werden wie bisher gemeinsam durch die Physik verarbeitet.

### Vespera – Mut zur Lücke

Beim tatsächlichen Nebeneinanderfahren ab 20 km/h: +1,5 % Lenkreaktion und
+1 % Beschleunigung. Erforderlich sind derselbe lokale Abschnitt, passende
Richtung und Höhe sowie echte seitliche Nähe entsprechend den Fahrzeugmaßen.
Kein Bonus beim Überfahren einer benachbarten Brücke oder auf parallelen Armen.
Der Effekt endet ohne relevante Nachbarsituation.

## Spielerstrategie

### Redwood – Werkstattwunder

Nach jedem offiziell vollständig ermittelten, bestandenen Nicht-Finalrennen
entsteht genau eine offene Entscheidung. Vor Bahrain und nach einer Niederlage
gibt es keine Vergabe. Der Spieler wählt ausdrücklich:

- +0,75 % Beschleunigung;
- +0,75 % Bremsleistung;
- oder +0,75 % Kurvengrip.

Die Run-Map wartet auf diese Wahl; API und UI erlauben kein mehrfaches Abholen.
Jede Wahl wird mit ihrem ursprünglichen Track-ID und Stat gespeichert. Phase 1
hat höchstens drei Anwendungen vor dem Finale. Gleiche Werte addieren sich zum
Basisbonus: dreimal Beschleunigung ergibt +2,25 %, nicht rekursives Multiplizieren.

`RunWeekend` erstellt aus dem Journal einen unveränderlichen nativen
Wochenend-Deskriptor. Der bereits gefahrene GP bleibt dabei vollständig
unverändert. Erst das nächste Wochenende nutzt die gewählten Parameter, im
Qualifying und Rennen identisch. Bei Reload wird aus dem unveränderten
Basisfahrzeug und den gespeicherten Entscheidungen neu abgeleitet, niemals der
Bonus auf ein bereits verbessertes Fahrzeug erneut aufgeschlagen.

Die KI erhält keine Werkstattentscheidungen. Die statischen Gegnerparameter
kommen weiterhin ausschließlich aus Fahrzeug-V2 und RunProgression V1;
zulässige situative Rennfähigkeiten wirken zusätzlich.

### Alderwick – Der Konstrukteur

**Keine echte Item-Auswahl vorhanden; daher im aktuellen Spiel nicht aktivierbar.**
Die UI nennt den ungenutzten Zustand und zeigt keine erfundenen Items.

Die vollständige reine Transaktion ist unter
`TeamAbilityStrategy.constructHybrid(state, offer, twoIds, actor)` vorbereitet:

1. Expliziter menschlicher Alderwick-Akteur; ungenutzter V1-Zustand.
2. Zwei verschiedene kompatible Items desselben aktuellen, unverbrauchten
   `kind: items`-Angebots. Die Angebotsgröße ist ein Eingabewert (2–20).
3. Beide ursprünglichen Effekte behalten exakt 70 %: z. B. 4 % Motor →2,8 %,
   5 % Grip →3,5 %. Gleiche additive Stats werden zusammengefasst.
4. Genau ein Hybrid im zurückgegebenen Inventar. Keine zusätzlichen Kopien
   der Komponenten. Angebot geschlossen, einmalige Nutzung verbraucht.
5. Ein JSON-fähiger Beleg enthält ursprüngliches Angebot, Komponenten-IDs und
   den Hybrid. `validateConstruction` prüft die Rechnung nach dem Laden erneut.
   Ein gespeichertes `used: true` verhindert eine zweite Herstellung.

Unterstützt sind ausdrücklich definierte additive Stat-Boni auf Beschleunigung,
Topspeed, Bremsen, Handling und Grip. Chancen, Dauern und boolesche Fähigkeiten
werden ohne eigene versionierte Kombinationsregel abgewiesen. Es gibt keine
pauschale 70%-Behandlung beliebiger komplexer Objekte.

Dies ist ein getesteter Item-Auswahlvertrag, kein heimlicher Katalog. Run-Format 2
speichert bis zur echten Item-Integration nur „Konstrukteur ungenutzt“ und erlaubt
keine behaupteten Hybrid-Inventare. Ein zukünftiges Item-System muss die echte
Katalogauswahl, diese atomare Transaktion und die Anwendung ihrer realen Effekte
in einen entsprechend versionierten Run-Build integrieren. Die Tests verwenden
klar benannte Unit-Komponenten und prüfen deren tatsächliche Parameterwirkung
über den vorhandenen gemeinsamen `VehiclePerformance.develop`-Baustein.

### Falkenheim – Sektor-Poker

Eine optionale Herausforderung wird **vor** dem Wochenende angenommen und
unveränderlich gespeichert: Sektor 2 der ersten Rennrunde auf der Fahrbahn ohne
Fahrzeug-/Wandkontakt absolvieren. Kein nachträglicher Rundenzeit-Zielwert.
Erste echte Sektor-1-Ausgangspassage startet die Beobachtung, die folgende
Sektor-2-Ausgangspassage entscheidet. Offroad, Kontakt oder Zurücksetzen im
beobachteten Sektor verhindern den Erfolg. Qualifying entscheidet die Aufgabe
nicht. Es gibt keinen erneuten Versuch in späteren Runden.

Der Erfolg erzeugt im gewählten nächsten Event genau einen zusätzlichen,
gespeicherten Angebotsplatz. Eine Niederlage beendet trotzdem den Run und
schaltet kein Event frei. Die Herausforderungen werden nur für den Spieler
generiert. Ein nativer Test mit zukünftig freigeschaltetem Falkenheim fährt die
Aufgabe tatsächlich und prüft das anschließend gespeicherte Zusatzangebot.
Die Testfreischaltung ist ausschließlich ein DTO im Test-Realm.

**Teilweise:** Herausforderung und Angebotsplatz funktionieren; heutige
Testevents besitzen noch keine echten Item-/Crew-Belohnungen. Die UI verspricht
hier keinen wirksamen Upgrade-Gegenstand.

### Eisenbach – Entwicklungslabor

Der vorbereitete `enhanceUpgrade`-Vertrag benötigt ausdrücklich einen
menschlichen Eisenbach-Akteur und ein als technisch und `labEligible` zugelassenes
Upgrade. Nur positive tatsächliche Bonuswerte werden mit 1,10 skaliert: 3 % →3,3 %.
Die Basisleistung wird nicht multipliziert. Ursprüngliche `baseEffects` bleiben
im Beleg erhalten; erneutes Ableiten ergibt dasselbe Ergebnis statt 3,63 %.
Nicht zugelassene Boni werden unverändert gelassen, KI-Aufrufe abgewiesen.

**Item-System erforderlich:** Heute wird kein solches Upgrade im Spiel angeboten;
Eisenbach erhält deshalb keinen Ersatzbonus. Die UI nennt diese Abhängigkeit.

### Lincoln – Improvisationstalent

Alle sieben Event-Inhalte erhalten für den Lincoln-Spieler einen zusätzlichen
Angebotsplatz. Dieser wird deterministisch mit den Event-Daten gespeichert und
validiert. Die spätere Wahl bleibt auf genau eine Option beschränkt. Es gibt
kein Neuauslosen und keine zweite Entscheidung durch Reload.

**Teilweise:** Bei heutigen Testevents handelt es sich weiterhin ausdrücklich
um wirkungslose Testangebote. Echte Belohnungsinhalte fehlen. Die KI erzeugt
überhaupt keine persönlichen Eventangebote.

## Physik, KI und temporärer Zustand

Alle Kräfte laufen durch dieselbe native 120-Hz-Physik. Kurzfristige Effekte
ändern ausschließlich begrenzte tatsächliche Parameter; statische Profile und
häufig verwendete Parameterkombinationen werden gecacht. KI-Planung verwendet
die vorhandenen statischen Fahrzeuggrenzen und bleibt für kurzfristige kleine
Grip-/Reaktionsvorteile konservativ. Es werden keine höheren physikalischen
Grenzen vorgetäuscht und keine Befehle des Menschen ersetzt.

Aktivierungsverlauf, Restzeiten, Abklingzeit, Bremsvorgang und Herausforderung
liegen bei jedem Fahrzeug in einem streng validierten `ability`-Zustand.
Strategische/Informations-KI darf darin keine Rennboni besitzen. Beendete
Fahrzeuge aktivieren keine neuen Effekte. Eine Pause hält Simulationszeit und
Timer an; der bestehende UI-Countdown 3–2–1 verändert sie nicht.

Reload setzt eine laufende Session exakt mit denselben Zuständen fort. Der
natürliche Übergang vom abgeschlossenen Qualifying zur neuen Rennsession setzt
kurzfristige Manöverzustände zurück, damit niemand einen Qualifying-Burst in die
Startaufstellung mitnimmt. Permanente Werkstattentscheidungen bleiben erhalten.

## Versionierung und Kompatibilität

- Neuer Run: `version: 2`, `teamAbility: {version: 1, id, state}`.
- Bisheriger Run: Format 1 mit `team-placeholder-tXX` bleibt unverändert,
  einschließlich seiner weiteren Wochenenden ohne Teamfähigkeiten.
- Native opt-in Kennung: `teamAbilities: {version: 1, playerUpgrades, challenge}`.
  Sie ist im äußeren Wochenende und innerer Session identisch gespeichert.
- Fehlende Kennung bleibt vollständig alte Physik/Kollision/Windschatten.
- Fahrzeuge V1/V2, Fahrer V1–V5 und RunProgression V1 bleiben fortsetzbar.
- Eigener Speicherschlüssel `carpet_gp_roguelite_run_v1` und Hüllenformat 1 bleiben
  erhalten. Das ist keine automatische Migration der aktiven/gearchivierten Runs.
- Unbekannte Versionen, fremde Herausforderungen, widersprüchliche Zustände und
  ungültige Timer werden bereits beim Laden abgewiesen. Bestehende gültige Daten
  bleiben bei Import-, CAS- oder Quotenfehlern erhalten.

Vier zusätzliche native PR64-Folgecheckpoint-Referenzen aus dem unveränderten
Ausgangscommit prüfen Verkehr, Windschatten, Kontakte und alle vier festen
Progressionsstufen bytegleich. Bestehende historische Fixtures werden nicht
überschrieben. Der frühere reine Dateihash-Wächter für aktive Slipstream-Hosts
wird um die ausdrücklich beauftragte Erweiterung ergänzt; alte Ausführung wird
weiter durch echte gespeicherte Folgezustände geprüft.

## Native Vorher-/Nachher-Messung

16 vollständige Standarddistanz-Wochenenden: Bahrain, Korea, England, Italien,
jeweils Seeds 4171 und 9011, einmal unveränderter veröffentlichter PR64-Stand,
einmal Teamfähigkeiten V1. Experte, bestehende Aufholhilfe und Windschatten,
13 echte Qualifying-Zeiten und 13 echte Zieleinläufe pro Wochenende.
Die tatsächlichen Kampagnen-Fahrerzuordnungen bleiben identisch.

Die Redwood-Referenz wird durch denselben deterministischen V5-Testfahrregler
gefahren, ohne Werkstatt-Upgrades. **Keine menschliche Fahrt und keine erfundene
menschliche Referenzplatzierung.** Dadurch werden die Teamfähigkeiten getrennt
von Spielerentwicklung gemessen. Alle Bewegungen und Zeiten entstehen nativ.

| Strecke | Stufe | Q-Median ohne / mit (s) | KI-Rennmittel ohne / mit (s) | KI P1–P5 ohne / mit (s) | KI-Feldspanne ohne / mit (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| bahrain | 1 | 32.476 / 32.476 | 267.793 / 267.584 | 7.632 / 7.242 | 17.057 / 15.729 |
| korea | 2 | 34.500 / 34.500 | 183.777 / 184.221 | 4.748 / 5.780 | 14.709 / 14.149 |
| england | 3 | 27.233 / 27.233 | 172.525 / 172.271 | 5.232 / 5.177 | 13.349 / 12.938 |
| italy | 4 | 30.272 / 30.272 | 190.658 / 190.459 | 6.217 / 6.986 | 11.983 / 11.184 |

| Strecke | Überholvorgänge ohne / mit | Späte Überholvorgänge ohne / mit | Kontakte ohne / mit | Alleinfahrt >30 m ohne / mit | Rote-Mauer-Kontakte mit Fähigkeit |
| --- | ---: | ---: | ---: | ---: | ---: |
| bahrain | 12.5 / 13.0 | 3.0 / 4.5 | 141.0 / 115.0 | 24.6 / 29.9 % | 2.0 |
| korea | 20.5 / 23.0 | 5.5 / 8.0 | 47.5 / 69.5 | 27.7 / 26.7 % | 6.5 |
| england | 24.0 / 18.5 | 4.5 / 6.0 | 127.5 / 103.0 | 27.1 / 29.1 % | 10.5 |
| italy | 40.5 / 36.0 | 22.0 / 17.5 | 140.5 / 133.0 | 16.4 / 14.2 % | 27.5 |

| Team-ID | Mittlere Q-Änderung (s) | Rennzeitänderung im Verkehr (s) | Aktivierungen im Rennen | Aktive Rennsekunden |
| --- | ---: | ---: | ---: | ---: |
| t01 | 0.000000 | 0.394 | 0.0 | 0.00 |
| t02 | 0.000000 | -0.770 | 0.0 | 0.00 |
| t03 | 0.000000 | -0.086 | 0.0 | 0.00 |
| t04 | 0.000000 | 0.378 | 11.6 | 0.90 |
| t05 | 0.000000 | 1.251 | 0.0 | 0.00 |
| t06 | -0.008326 | 0.103 | 6.9 | 1.39 |
| t07 | -0.041469 | -1.892 | 17.0 | 25.36 |
| t08 | 0.000000 | 0.485 | 85.8 | 77.86 |
| t09 | 0.000000 | -0.082 | 0.0 | 0.00 |
| t10 | 0.000000 | 0.297 | 5.1 | 6.07 |
| t11 | 0.000000 | -0.524 | 40.1 | 27.57 |
| t12 | 0.000000 | -0.210 | 47.6 | 13.40 |
| t13 | 0.000000 | -0.005 | 0.0 | 0.00 |

Die Zeilen sind Mittelwerte aus zwei Seeds je Strecke. Team-Rennzeitänderungen
enthalten echten Verkehr und sind **keine isolierten Leistungsboni**. Insbesondere
kann ein strategisches KI-Team Zeit gewinnen oder verlieren, weil ein anderer
Fahrer anders fährt. Dessen isoliertes Qualifying bleibt dagegen exakt gleich.

Ergebnis und Grenzen:

- Alle zwölf Gegner behalten ihre unveränderten Fahrzeug-V2-/Progressionsprofile.
  Alle 13 Fahrzeuge beenden sämtliche gemessenen Wochenenden.
- Qualifying von Information/Strategie sowie den rein verkehrsabhängigen
  Rennfähigkeiten ist exakt identisch; kleine Unterschiede bei Orange/Ragos
  entstehen aus realer Kurvenausführung. Panther findet in diesen isolierten
  Versuchen keinen qualifizierenden zusätzlichen Brems-Burst.
- Die mittlere KI-Zielzeit verändert sich auf drei Strecken um ungefähr −0,2 s,
  auf Korea um +0,444 s. Kein versteckter globaler KI-Pace-Sprung.
- Die vollständige KI-Spanne wird in den Zweiermitteln kleiner. Die ersten fünf
  liegen auf Korea und Italien trotzdem etwas weiter auseinander. Nicht jede
  Lücke und nicht jeder Zweikampf verbessert sich.
- Kontakte nehmen auf Korea zu; die übrigen drei Strecken haben weniger Episoden.
  Alleinfahrten steigen auf Bahrain und England, sinken auf Korea und Italien.
  Das Problem langer Alleinfahrten ist damit nicht gelöst.
- Ragos gewinnt im Verkehr im Mittel relativ viel; weitere menschliche Tests
  müssen beurteilen, ob die kleine situative Fähigkeit oder geänderte Duelle
  spielerisch zu stark wirken. Kein nachträglicher Zeitausgleich.
- Drei Werkstattentscheidungen bieten bis 2,25 % in einem gewählten Kernwert.
  Sie allein garantieren keinen Finalsieg. Der in PR64 dokumentierte zukünftige
  Item-/Crew-Spielraum bleibt erhalten; es gibt keine neue globale Grenze, die
  einen späteren guten Spieler-Build automatisch unter der KI hält.
- Zwei Seeds und vier Strecken erlauben reproduzierbare Gegenproben, keine
  Garantie für jede Situation. Ein echter iPhone-/Safari-Test und weitere
  menschliche Run-Fahrten stehen aus.

Rohdaten, Quellhashes und Tabellen: [team-abilities/](team-abilities/).
Herkunft der bisherigen Progression: [ROGUELITE_DIFFICULTY_PROGRESSION.md](ROGUELITE_DIFFICULTY_PROGRESSION.md).

## Reproduktion

```sh
# Unveränderten Quellstand nur für Messungen extrahieren
mkdir -p /tmp/cgp-team-abilities-baseline
git archive 949b4f4a976972682e30ce37400305185bc3137d src | tar -x -C /tmp/cgp-team-abilities-baseline
node scripts/measure-team-abilities.js --root=/tmp/cgp-team-abilities-baseline --abilities=off --output=docs/team-abilities/before.json
node scripts/measure-team-abilities.js --abilities=on --output=docs/team-abilities/after.json
node scripts/summarize-team-abilities.js
npm test -- tests/unit/team-abilities.test.js tests/unit/team-ability-run.test.js tests/unit/team-ability-checkpoints.test.js tests/unit/team-ability-measurements.test.js
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npx playwright test tests/browser/team-abilities.spec.js
npm run build:offline
```

Die zusätzlichen analytischen Kontakt-/Aktivierungsfälle sind Unit-Aufbauten,
keine angeblichen Rennfahrten. Rang-/Routenfälle verwenden wie bisher ausdrücklich
gekennzeichnete Ergebnis-DTOs; neue Belohnungsentscheidungen werden dort explizit
über die öffentliche Auswahlfunktion getroffen. Die Laufzeitanwendung wählt nie
automatisch eine Werkstattverbesserung.

## Prüfnachweise und Bildschirmaufnahmen

- 16 vollständige native Messwochenenden: vier Strecken, alle vier festen
  Progressionsstufen, zwei gespeicherte Seeds, jeweils ohne/mit Fähigkeiten.
- Desktop und mobiles Chromium: vollständiger Vier-Rennen-Run mit drei expliziten
  Werkstattentscheidungen, Pflichtqualifying, drei Events und Ergebnisarchiv;
  zusätzliche Speicher-/Reload-, Offline-, Freirennen-/POV- und Mehrfingerfälle.
- Neue Browserfälle prüfen 13 Fähigkeitskarten, zwölf gesperrte Teams,
  aufklappbare Alderwick-Erklärung, genau eine Redwood-Wahl, unveränderte alte
  Runs, getrennten POV-Speicher und native Übernahme in das nächste Wochenende.
- Weitere Unit-/Checkpointprüfungen decken alle 13 Fähigkeiten, 25 seitliche
  Kontaktkonstellationen, inkompatible Hybridkomponenten, duplizierte Komponenten,
  fehlende echte Item-Angebote, laufende Timer, echte Sektorpassagen und
  ungültige Speicherzustände ab.
- Die vorhandenen unveränderten Referenzen für Fahrzeug-/Fahrermodelle bleiben
  erhalten. Vier zusätzliche native PR64-Zustandsfolgen schützen ausdrücklich
  die bisherigen Kontakt-/Windschatten-/Progressionspfade ohne Teamfähigkeiten.

Die UI-Fahrten sind echte Browserinteraktionen in Chromium, einschließlich
Smartphone-Emulation. Im Browser-Test-Realm werden bestehende Ein-Runden-
Testwochenenden verwendet; die Messreihen oben verwenden Standarddistanzen.
Kein physisches iPhone und kein Safari-Test standen zur Verfügung. Die Screenshots
belegen den implementierten Stand, keine menschlichen Vergleichsfahrten.

| Ansicht | Desktop | Smartphone-Emulation |
| --- | --- | --- |
| Teamfähigkeiten mit aufklappbaren Details | [Bild](team-abilities/desktop-team-cards.png) | [Bild](team-abilities/mobile-team-cards.png) |
| Offene Werkstattwunder-Entscheidung | [Bild](team-abilities/desktop-workshop-choice.png) | [Bild](team-abilities/mobile-workshop-choice.png) |
| Tatsächlich gefahrener Phase-1-Abschluss | [Bild](team-abilities/desktop-run-result.png) | [Bild](team-abilities/mobile-run-result.png) |

Die zwölf gesperrten Teams wurden in Unit-/Simulationsfällen ausschließlich über
gekennzeichnete Zukunfts-DTOs beziehungsweise native Rennkonfigurationen geprüft.
Es gibt keinen neuen Freischaltpfad im Spiel.

### Ausgeführte Prüfungen

- CI-Unit-/Integrationsauswahl: 57 Dateien, 341 Prüfungen. Im Gesamtlauf
  bestanden 339 direkt; zwei ältere reine Byte-Wächter für den ausdrücklich
  erweiterten Kontaktbaustein wurden auf den neuen opt-in-Vertrag ausgerichtet.
  Der anschließende Lauf der beiden betroffenen Weltprüfungen samt Fähigkeits-
  und Messdatenfällen bestand vollständig: 28/28. Keine historischen
  Referenzfahrten oder ursprünglichen Bilder wurden ersetzt.
- Abschließender nativer Nachlauf am endgültigen Stand: 17/17 Fälle für
  gespeicherte aktive Cooldowns, Fahrzeug-V1/V2 und alte Fahrer-/KI-Zustandsfolgen.
- Browser: 24 unterschiedliche Fälle bestanden (18 bestehende Run-/Progressions-/
  Mehrfingerfälle sowie sechs neue Teamfähigkeitsfälle), jeweils auf Desktop
  und mobilem Chromium. Die sechs neuen Fälle wurden auch am endgültigen
  Quellstand erneut bestanden.
- `build:offline` erfolgreich; `check:arcade-data`, `check:race-formats`,
  `check:driver-art`, `check:arcade3d-engine` und `check:arcade-boundaries`
  erfolgreich. `summarize-team-abilities.js` prüft alle Messquellhashes.
- Der lange gesonderte `pov-calendar.test.js` ist wie in der bestehenden
  Standard-CI-Auswahl nicht Teil dieses Gesamtlaufs. Die 22 Datensätze,
  unveränderten Geometriequellen, nativen Progressionsreferenzen und
  Brücken-/Offline-Browserfälle wurden gesondert abgesichert.
