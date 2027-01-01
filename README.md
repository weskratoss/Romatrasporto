# Roma Bus Radar v2 - Modalita TEST

Questa versione integra i due file GTFS-Realtime allegati (posizioni e aggiornamenti delle corse). I dati sono registrati, non in tempo reale.

## Installazione su GitHub + Render
1. Caricare TUTTO il contenuto di questo ZIP nella radice del repository Romatrasporto, mantenendo le cartelle `public/` e `data/` minuscole. Sostituire `server.js`, `package.json`, `README.md`.
2. Su Render usare Web Service Node, Root Directory vuota, Build Command `npm install`, Start Command `npm start`.
3. Se l'autodeploy non parte, usare Manual Deploy > Deploy latest commit.
4. Aprire il sito Render (non GitHub Pages). Controllare `/api/status`, `/api/vehicles`, `/api/updates/status`.

## Modalita
- Predefinita `DATA_MODE=test`: legge i due file locali inclusi nello ZIP, senza scaricarli da Roma Mobilita.
- Opzionale `DATA_MODE=live`: tenta i due URL ufficiali; se falliscono, usa i file TEST e lo segnala. Non impostare LIVE finche' non e' verificato l'accesso ai feed da Render.

## Limiti verificati
- Il file delle posizioni e' troncato nell'ultima entita': il server usa solo il prefisso protobuf completo e segnala `partial: true`.
- Il file Trip Updates e' completo a livello protobuf.
- Non sono inclusi i dati GTFS statici: le fermate non vengono mostrate; `/api/stops` restituisce un avviso esplicito.
- I dati test risalgono al 1 gennaio 2027, ore 21:04 italiane.
- Il server non pubblica il contenuto delle cartelle `data` o il proprio codice.
