# CLAUDE.md — MALF

Regole operative per questa repo (`SonoClodit/malf`, produzione `malfsite.vercel.app`).

## Scopo
MALF è un'app per iPhone/iPad per due persone. Tre schermate, ognuna su un URL proprio:
- `/` **Home** (Universe): palazzo 3D al centro (contenuto nella card), contatore dei giorni, frasi, dedica, "Dove andiamo" (Album e Bistrot).
- `/album` **Album**: album fotografici condivisi tra due dispositivi, con lettera e didascalie.
- `/bistro` **Bistrot**: menù a baci. L'ordine arriva nell'app (`api/orders.js`) e compare in "Gli ordini" per entrambi, con stato nuovo → in preparazione → servito.

## Branch e deploy
- Lavorare su `main`. Non creare branch.
- Ogni push su `main` va in produzione su Vercel. Commit e push solo quando l'utente li chiede esplicitamente.
- Non modificare progetti Vercel, DNS o storage Blob senza richiesta esplicita.
- `menu/malf-menu/` è un progetto TanStack separato (Lovable): non toccarlo da questa root.

## Struttura
```
src/
  App.tsx               shell: topbar, stage, bottom (audio + dock), luce auto/giorno/notte
  main.tsx              entrypoint + service worker
  styles.css            design system (tutto il CSS)
  lib/                  router (History API), api (client), storage, time, image
  data/                 content.ts (testi, frasi, dedica), menu.ts (menù)
  components/           Dock, Sheet (pannello dal basso), AudioPlayer, ErrorBoundary
  screens/              Home (con PalazzoStage), Album, Bistro
  scene/Palazzo.tsx     scena 3D (react-three-fiber)
api/album.js            GET/PUT album per stanza (con controllo di concorrenza 409)
api/photo.js            GET/PUT/DELETE foto (Vercel Blob privato)
api/orders.js           GET/POST/PATCH ordini per stanza (Vercel Blob privato)
public/                 manifest, icone, sw.js, media/ (foto)
```

## Verifica obbligatoria prima di considerare un task concluso
1. `npm run build` (`tsc -b && vite build`) senza errori.
2. Test nel browser a 390×844 (`deviceScaleFactor: 2`) per ogni schermata toccata, con le API mockate.
3. Nessun errore di pagina in console.

## Regole
- **Routing:** navigare con `navigate()` da `lib/router.ts`. Nessun `href` verso route interne. `vercel.json` riscrive tutto su `index.html`, tranne `/api/*`.
- **Home senza siti personali:** non aggiungere sezioni o funzioni per link manuali.
- **Dati Album:** l'album salva solo URL `/api/photo?...`, mai base64. Il backend rifiuta tutto il resto. Le scritture inviano `x-expected-updated-at`; su 409 il client ricarica e avvisa.
- **Palazzo 3D:** montato solo nella Home (`PalazzoStage`), dentro una card contenuta. Nessun `<Html>` di drei (il suo smontaggio genera errori `removeChild`): le etichette sono DOM. Nessun download di HDR o CDN: l'ambiente è `Lightformer`. La scena è dentro `ErrorBoundary`.
- **Luci:** massimo 5 `pointLight` nella scena. Preferire materiali emissive.
- **Allocazioni nel loop:** nessun `new THREE.*` dentro `useFrame`. Usare costanti di modulo.
- **Audio:** l'iframe YouTube vive nello shell e non si smonta mai. Nessun autoplay: si parte solo da un tap.
- **Dati e privacy:** il codice coppia di default è nel bundle per scelta. Non rimuoverlo senza parlarne con l'utente. Gli ordini non passano più per email. Nessun segreto nel client: le chiavi sono variabili Vercel.
- **Stile:** italiano in UI. Palette: nero caldo, oro champagne, avorio, bordeaux. Niente viola o neon saturi. Animazioni con `motion/react` e rispetto di `prefers-reduced-motion`.
