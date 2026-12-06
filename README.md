# MALF

App per due: il Palazzo 3D di New York a tutto schermo come home, poi Studio (album), Bistrot (ordini) e Rooftop (Universe). Vedi `CLAUDE.md` per struttura e regole.

## Sviluppo
```
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build -> dist/
```
Le API `/api/*` girano solo su Vercel (`vercel dev` per provarle in locale, con `BLOB_READ_WRITE_TOKEN`).

## Deploy
Progetto Vercel `malf-web` collegato a `main` (`vercel.json`). Il progetto `menu/malf-menu` è separato.
