# Credo App (schil)

De installeerbare schil van de Credo App (bouwopdracht A, 6 dec 2026). Hier staan geen gegevens of sleutels.

- Openen: `https://wesleycats.github.io/credo-werver/?v=test` (testkopie) of `?v=breda`. Het kanaal wordt onthouden.
- Inloggen met een code per mail; daarna komt de app zelf, per rol, van de server van de vestiging (Apps Script, `doPost`).
- Op dit toestel: de sleutel (localStorage) en de laatste stand met de app-code (IndexedDB), zodat de app meteen iets toont.
- Een nieuwe vestiging: een regel in `KANALEN` (index.html) met de /exec-link van zijn web-app, en in update.cmd `toegang: iedereen` voor dat doel.
- De opbouw van de pagina (`pagina()`) is gelijk aan `tests/poort_pagina.js` in credo-breda-app: verander ze samen.

## Locatiekaart (`locatiekaart/`)
Losse kaart met supermarkten en winkelcentra rond een adres: `https://wesleycats.github.io/credo-werver/locatiekaart/`. Staat los van de app en de inlogpagina.
- Alles komt live van PDOK en OpenStreetMap. Er staan geen gegevens van Credo in.
- Notities, status en het laatste resultaat staan op het toestel in IndexedDB `locatiekaart` (niet in localStorage: `leegToestel()` wist die).
- Zelfde adres als de inlogpagina, dus gegevens van buiten altijd door `esc()`, en de CSP in `index.html` alleen verruimen als het echt moet.
- Nieuwe versie: hoog `VERSIE` in kaart.js, `versie.txt` en `?v=` in index.html samen op; open pagina's vernieuwen zichzelf dan.
