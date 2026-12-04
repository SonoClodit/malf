# MALF — piattaforma unificata

## Architettura
- `malf-web` (root): Universe, Album e API serverless.
- `malf-menu` (`menu/malf-menu`): Menù TanStack Start, distribuito come progetto Vercel separato.
- Il progetto root inoltra `/menu/*` al progetto `malf-menu` mantenendo un solo URL pubblico.
- Album usa Vercel Blob privato; le funzioni API consegnano i contenuti ai visitatori.

## Migrazione e dati
I sorgenti Netlify non contengono i dati remoti Netlify Blobs. L'archivio locale del browser viene mantenuto e può essere caricato al primo salvataggio; i dati che esistono solo nel vecchio archivio remoto richiedono un export/import dedicato prima di dismettere Netlify.

## Build
Menù: `npm install && npm run build` in `menu/malf-menu`. Il progetto root è statico con Vercel Functions in `api/`.
