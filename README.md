# Roma Bus Radar v3 | TEST

Aggiornamento per il repository Romatrasporto e il Web Service Render esistente. Include JSON compatti ricavati dagli allegati GTFS statici e GTFS Realtime: non occorre caricare gli originali.

1. Estrai lo ZIP. Carica il contenuto nella radice del repository, sostituendo `server.js` e `package.json` e mantenendo `public/` e `data/` in minuscolo. Non caricare lo ZIP come file singolo. L'eventuale vecchio `index.html` alla radice non e' usato da Render.
2. Mantieni Node, directory principale vuota, build `npm install` e avvio `npm start`. Se il deploy automatico non parte, usa Manual Deploy > Deploy latest commit.
3. Apri l'indirizzo Render. Digita `64` per filtrare veicoli e fermate. Senza filtro, le fermate appaiono dallo zoom 15. Tocca un punto arancione per nome, codice, linee e arrivi TEST.
4. `/api/status` deve indicare 8292 fermate, 590 entita' per le posizioni (partial:true) e 591 per le corse.

Modalita' TEST soltanto. Le posizioni e le previsioni di arrivo sono registrate, non attuali. Le linee per fermata sono le associazioni dell'intero GTFS statico, non un'indicazione di servizio attivo oggi. Le previsioni sono mostrate solo per stop_id coincidenti con il GTFS statico e orari assoluti presenti nel feed; non sono stimati arrivi mancanti. Non sono inclusi tracciati o orari programmati completi. Leaflet e lo sfondo OpenStreetMap richiedono Internet.

Fonte GTFS statico: Roma Servizi per la Mobilita, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Dati convertiti in JSON e associati alle linee. Fonte: https://romamobilita.it/sistemi-e-tecnologie/open-data/
