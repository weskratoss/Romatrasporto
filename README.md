# Roma Bus Radar

Web app con mappa degli autobus e delle fermate di Roma, basata sui feed ufficiali GTFS e GTFS-Realtime di Roma Servizi per la Mobilita.

## Avvio
1. Installa Node.js 20 o superiore.
2. Nella cartella del progetto esegui `npm install`.
3. Esegui `npm start`.
4. Apri `http://localhost:3000`.

## Pubblicazione su Render
- Carica i file in un repository GitHub.
- Render > New > Web Service > collega il repository.
- Runtime: Node; Build Command: `npm install`; Start Command: `npm start`.
- Usa l'URL HTTPS generato da Render.

## Come funziona
- Il server scarica GTFS statico (fermate, linee, viaggi) all'avvio.
- Il feed delle posizioni dei veicoli viene aggiornato lato server al massimo ogni 45 secondi; il browser lo richiede ogni 60 secondi.
- Gli arrivi alle fermate sono ricavati dai Trip Updates GTFS-RT quando presenti.
- Se la fonte e' irraggiungibile, l'app mostra un errore anziche' dati inventati.
- Le fermate vengono limitate a 700 per inquadratura per mantenere la mappa fluida su smartphone.
- Mappa Leaflet e tasselli OpenStreetMap richiedono connessione Internet.

## Limitazioni
- La disponibilita' dei feed ufficiali dal server Render va verificata dopo la pubblicazione. In questo ambiente il download diretto e' bloccato (403 da un proxy di sandbox), non e' prova di un blocco del sito verso Render.
- La posizione non e' un flusso GPS continuo e la copertura dei feed real-time e' limitata agli operatori dichiarati dalla fonte.
- Il feed statico e' caricato all'avvio: riavvia il server per acquisire eventuali aggiornamenti delle fermate e linee.
- La ricerca per linea filtra gli autobus; per le fermate cerca nome o codice, non le fermate servite dalla linea.
