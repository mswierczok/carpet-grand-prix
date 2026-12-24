# Miniaturlandschaften im Rennkalender

Die Modelle ergänzen die bestehenden Spielzimmer, Brücken, Durchfahrten und Streckenobjekte. Je Zeile stehen drei Motive auf eigenen kleinen Modellplatten. Die ersten acht Zeilen folgen der Kampagne.

| Strecke | Motive |
|---|---|
| Bahrain | Palmen, Dünen, Sandsteinpavillon |
| Kanada | herbstlicher Ahorn, Nadelwald, Felsgruppe |
| Korea | Leuchttafel, Stadtgarten, gläserne Türme |
| Frankreich | Blumenbeet, Landhaus, Hügelgruppe |
| England | Hecke, kleine Tribüne, Laubbäume |
| Russland | Birken, Teich, Nadelbäume |
| Italien | Zypressen, Villa mit Ziegeldach, Hügel |
| Japan | Blütenbäume, heller Berggipfel, Lichtreklame |
| Luxemburg | Landhaus, Hügel, Eichen |
| Schweiz | Bergmassiv, Nadelbäume, Landhaus |
| Portugal | Ziegeldach, Küstenpalmen, Zypressen |
| Indien | Blumen, Garten, Sandsteinpavillon |
| Brasilien | Palmenhain, grüne Hügel, Küstenpflanzen |
| Südafrika | Akazien, Ockerfelsen, Buschland |
| USA | Hochhäuser, Tribüne, Stadtgarten |
| Belgien | Eichen, Nadelbäume, Hügel |
| Schweden | Birken, Nadelbäume, Felsgruppe |
| Deutschland | Nadelbäume, Tribüne, Landhaus |
| China | Bambus, Bergkamm, Hochhäuser |
| Australien | graugrüne Eukalyptusbäume, Ockerfelsen, Küstenpflanzen |
| Ungarn | Hügel, Blumenwiese, Laubbäume |
| Abu Dhabi | Glastürme, Palmen, Dünen |

## Platzierung und Aufwand

`src/rendering/country-details.js` sucht auf deterministischen Querprofilen freie Flächen. Pro Kurs passen 9–12 Gruppen. Die Prüffläche von 46 × 32 Einheiten wird mit dem Modell skaliert. Nach der Prüfung von Raum, Belegung und Brücken muss `layout.clearance` mindestens 15 Einheiten liefern, bei Hochhäusern und Bergen 32. Die Gruppen entstehen nur im Renderer. Es gibt keine zusätzlichen Kollisionskörper oder Schreibzugriffe auf Strecke, Fahrzeugdaten oder Fahrphysik.

`illustrated-kit3d.js` bündelt die Formen als statische Geometrie ohne zusätzliche Schattenwerfer. Die kompakten Formen bleiben auch in niedriger Qualität sichtbar. Im zweiten Startbild der zwölf geprüften Kurse lagen Desktop und mobile Emulation bei höchstens 74.503 Dreiecken und 162 Draw Calls. Das sind Szenenzähler, keine Bildratenmessung auf einem Telefon.

## Prüfung

`npx vitest run tests/unit/calendar-environments.test.js` prüft die Motive und Straßenabstände aller 22 Kurse. Für die Aufnahmen in einem zweiten Terminal neben `npm run serve:test` mit identischem CGP_TEST_PORT `node scripts/capture-country-details.js` ausführen. Die Kontaktbögen zeigen zeilenweise Bahrain, Kanada, Korea, Frankreich / England, Russland, Italien, Japan / Schweiz, Südafrika, China, Australien.

[Startaufstellung Desktop](expert-v2/desktop-grid.webp) · [Startaufstellung mobil](expert-v2/mobile-grid.webp) · [Modellansichten Desktop](expert-v2/desktop.webp) · [Modellansichten mobil](expert-v2/mobile.webp)

Die Nahansichten verwenden eine eigene Prüfkamera und blenden die Bedienfelder aus. Die Startansichten verwenden die Spielkamera mit HUD. Chromium mit Pixel-7-Emulation deckt keinen echten Safari-Test ab. Stichproben können einzelne ungünstige Blickwinkel während der Fahrt nicht ausschließen.
