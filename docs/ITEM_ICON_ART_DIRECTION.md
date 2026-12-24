# Ausrüstung im Miniaturformat

![20 Gegenstände nach Ereignis](expert-v2/items.webp)

Die lokalen SVGs in `assets/campaign/items` verwenden dieselbe 96er Zeichenfläche, dunkle Konturen, lackierte Flächen, Lichtkanten und Kontaktschatten. Form und Zubehör unterscheiden verwandte Teile auch ohne Farbe.

| Event | Gegenstände von links nach rechts |
|---|---|
| Werkstatt | Einspritzung mit Schlauch, Sportbremse mit Sattel, Federdämpfer, Reifen mit Seitenring |
| Training | Scheitelpunkt mit Fahrlinie, Lenkrad mit Pfeil, Pedal mit Druckskala, Slalomauto mit Pylonen |
| Rekrutierung | Lea mit Kolben und Koffer, Noa mit Manometer, Mira mit Frontflügel, Leo mit Schlüsseln und Mutter |
| Deal | Turbolader, flacher Flügel, steiler Flügel mit Abtriebspfeilen, Bremsscheiben mit Versteller |
| Service | Wärmedecke, Steuergerät mit Schlüssel, heiße Beläge, Spurmarkierungen zwischen den Vorderrädern |

Das Bild mit dem kleinen i öffnet Details. Der Textknopf übernimmt die Belohnung oder markiert eine Hybridkomponente. Der Build zeigt Crew, Service und beide Bestandteile eines Hybrids aus der gespeicherten Quittung. Nur der Katalog kennt den Bildpfad. Die Spielstände enthalten weiterhin die bisherigen Daten. Der Offline-Export bettet die Grafiken in die Run-Datei ein.

Die Übersicht entsteht im Playwright-Test `tests/browser/item-art.spec.js`. Die Browserfälle in `team-abilities.spec.js` prüfen Auswahl, Details und Hybrid nach Reload.
