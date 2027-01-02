# Roma Bus Radar 3.1

Aggiornamento della v3 per il servizio Render esistente. Da GitHub caricare i file del pacchetto nella radice, mantenendo `public/` e `data/` in minuscolo. Render: Node 20+, build `npm install`, avvio `npm start`, directory principale vuota. Se necessario: Manual Deploy > Deploy latest commit. Aprire il dominio Render, non GitHub Pages.

Per impostazione predefinita tenta i feed ufficiali delle posizioni e degli arrivi. In Render rimuovere DATA_MODE=test, se presente, per attivare il tentativo. Impostare DATA_MODE=test per disattivare le richieste alla fonte. In caso di errore o feed oltre 180 secondi usa lo snapshot TEST con data e avviso, separatamente per veicoli e arrivi. La pagina ricontrolla ogni 60 secondi. Non aggira eventuali restrizioni HTTP della fonte.

Controllo: aprire `/api/status`. Per ogni feed `mode:live` e un timestamp recente indicano dati accettati; `mode:test` con `warning:HTTP 403` indica accesso ancora negato. `stops` deve essere 8292. Le fermate sono locali e non dipendono dal download del feed. Le linee per fermata sono associazioni programmate, non garanzia del servizio del giorno. I dati in TEST non sono attuali. Nel feed LIVE alcuni record possono non avere un codice linea oppure un orario assoluto di arrivo.

Fonte GTFS statico: Roma Servizi per la Mobilita, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Dati convertiti in JSON e associati alle linee. Fonte: https://romamobilita.it/sistemi-e-tecnologie/open-data/
