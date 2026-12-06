# Credo App (schil)

De installeerbare schil van de Credo App (bouwopdracht A, 6 dec 2026). Hier staan geen gegevens of sleutels.

- Openen: `https://wesleycats.github.io/credo-werver/?v=test` (testkopie) of `?v=breda`. Het kanaal wordt onthouden.
- Inloggen met een code per mail; daarna komt de app zelf, per rol, van de server van de vestiging (Apps Script, `doPost`).
- Op dit toestel: de sleutel (localStorage) en de laatste stand met de app-code (IndexedDB), zodat de app meteen iets toont.
- Een nieuwe vestiging: een regel in `KANALEN` (index.html) met de /exec-link van zijn web-app, en in update.cmd `toegang: iedereen` voor dat doel.
- De opbouw van de pagina (`pagina()`) is gelijk aan `tests/poort_pagina.js` in credo-breda-app: verander ze samen.
