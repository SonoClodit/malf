# Note operative MALF

## Progetti Vercel già predisposti
- `malf-web`: root, Universe + Album + API.
- `malf-menu`: root directory `menu/malf-menu`, preset TanStack Start, Node 22, accesso pubblico ai deployment (SSO disattivato).

## Pubblicazione
Il repository `SonoClodit/malf` deve contenere questa cartella come root. Ogni push su `main` attiverà i deployment dei due progetti collegati.

## Verifica obbligatoria prima della produzione
1. Verificare che il build `malf-menu` termini correttamente e che `/menu` e i relativi asset siano serviti sullo stesso host.
2. Verificare API `GET/PUT /api/album` e `GET/PUT/DELETE /api/photo` con un codice stanza di test.
3. Verificare upload di immagini, sincronizzazione su due dispositivi e cancellazione di foto/album.
4. Solo dopo i test, importare l'eventuale archivio remoto Netlify Blobs.

## Dati preesistenti
Gli ZIP contengono il codice, non i dati persistenti di Netlify Blobs. Non cancellare o disattivare il vecchio sito/archivio finché i dati remoti non sono stati esportati e verificati sul nuovo storage.

## Sicurezza e privacy
La modalità richiesta per l'Album è accesso pubblico per chi conosce il link/codice stanza, incluse modifica e cancellazione. Le API non applicano un login. Il codice stanza presente nel client non è un segreto forte: chiunque lo conosca può modificare o cancellare i dati. Conservare backup regolari.
