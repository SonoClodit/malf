# Note operative MALF

## Variabili d'ambiente (Vercel)
- `BLOB_READ_WRITE_TOKEN`: obbligatoria per `api/album.js` e `api/photo.js`.

## Stanze e privacy
- Il codice coppia di default è `malf-2026-alfo-mary`, nel client. Chi lo conosce può leggere e modificare gli album. È una scelta documentata: non trattarla come segreto.
- Le foto sono in Blob privato, ma `/api/photo?room=…&id=…` le restituisce a chi conosce room e id.
- Scritture concorrenti: il backend rifiuta le scritture con timestamp vecchio (409) e il client ricarica. Nessun merge automatico.

## Verifica dopo il deploy
1. `GET /album` e `GET /bistro` mostrano le rispettive schermate (non la home).
2. `GET /api/album?room=<codice>` risponde JSON; `PUT` senza `x-expected-updated-at` salva.
3. Caricamento foto da un dispositivo, comparsa sull'altro entro 10 secondi.

## Dati da migrare
I dati storici Netlify Blobs non sono nel repo. Non disattivare il vecchio sito finché non sono esportati e verificati.
