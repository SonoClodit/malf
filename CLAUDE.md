# CLAUDE.md — MALF

Regole operative per questa repo (`SonoClodit/malf`, produzione `malfsite.vercel.app`).

## Scopo
MALF è un'app per iPhone/iPad per due persone. Quattro schermate, ognuna su un URL proprio:
- `/` **Palazzo** (home): il palazzo 3D di New York a tutto schermo (`100dvh`). Tre zone tappabili (Studio, Bistrot, Rooftop) con volo di camera.
- `/album` **Studio**: album fotografici condivisi tra due dispositivi, con lettera e didascalie.
- `/bistro` **Bistrot**: menù a baci. L'ordine arriva nell'app (`api/orders.js`) e compare in "Gli ordini" per entrambi, con stato nuovo → in preparazione → servito.
- `/rooftop` **Rooftop** (Universe): solo contenuti dedicati a Universe, cioè contatore dei giorni insieme, frasi e dedica. Le stanze si raggiungono dal dock e dal Palazzo, non da qui.

## Branch e deploy
- Lavorare su `main`. Non creare branch.
- Ogni push su `main` va in produzione su Vercel. Commit e push solo quando l'utente li chiede esplicitamente.
- Non modificare progetti Vercel, DNS o storage Blob senza richiesta esplicita.
- `menu/malf-menu/` è un progetto TanStack separato (Lovable): non toccarlo da questa root.

## Identità visiva (brand)
- Riferimento: `brand/brand-reference.jpg` (tavola MALF IDENTITÀ VISIVA). Il logo è una ricostruzione geometrica a mano, non un tracciato del file originale.
- Colori ufficiali: burgundy profondo `#3D1120` / `#2A0A14`, burgundy `#451425`, avorio caldo `#F9F4EA`, malva antico `#C5949E`.
- Geometria unica in `scripts/brand_geometry.py` (genera `src/brand/geometry.json`). Gli SVG pubblici li genera `scripts/brand_export.py`; i PNG/ICO li genera `scripts/brand_render.cjs` (Chromium).
- Componente `<MalfLogo variant="full|monogram|icon" tone="dark|light" />`: topbar = monogramma, splash = logo completo, Rooftop = logo completo.
- Asset: `public/icons/` (apple-touch, 192, 512, maskable, SVG), `public/favicon.svg`/`.ico`, `public/og-image.png`.
- Per rigenerare: `python3 scripts/brand_geometry.py && python3 scripts/brand_export.py && node scripts/brand_render.cjs`.

## Tema e design
- Solo modalità notte, fissa. Nessun selettore di tema, nessun codice per il giorno.
- Token in `src/styles.css` (`:root`) allineati alla tavola: sfondo burgundy profondo, card in vetro bordeaux, testo avorio, accento malva antico. Le luci della scena (`PALETTE` in `src/scene/Palazzo.tsx`) restano ambra-candela nelle vetrine.
- Skill locali in `.claude/skills/` (frontend-design, ui-ux-pro-max, r3f-spatial-craft, motion-microinteractions): guide di progetto, non versioni ufficiali.

## Struttura
```
src/
  App.tsx               shell: topbar, stage, bottom (audio + dock), luce auto/giorno/notte
  main.tsx              entrypoint + service worker
  styles.css            design system (tutto il CSS)
  lib/                  router (History API), api (client), storage, time, image
  data/                 content.ts (testi, frasi, dedica), menu.ts (menù)
  components/           Dock, Sheet (pannello dal basso), AudioPlayer, ErrorBoundary, CategoryBar (barra categorie fissa, sticky)
  components/Stagger.tsx  ingresso a cascata con motion/react (staggerChildren); data-static esclude un figlio
  screens/              Home (palazzo a tutto schermo), Album, Bistro, Rooftop
  scene/Palazzo.tsx     scena 3D (react-three-fiber), cielo di giorno a gradiente
api/album.js            GET/PUT album per stanza (con controllo di concorrenza 409)
api/photo.js            GET/PUT/DELETE foto (Vercel Blob privato)
api/orders.js           GET/POST/PATCH ordini per stanza (Vercel Blob privato)
public/                 manifest, icone (icons/), favicon, og-image, sw.js, media/ (foto)
brand/                  riferimento visivo del brand
scripts/                geometria e asset del logo (python + node)
```

## Verifica obbligatoria prima di considerare un task concluso
1. `npm run build` (`tsc -b && vite build`) senza errori.
2. Test nel browser a 390×844 (`deviceScaleFactor: 2`) per ogni schermata toccata, con le API mockate.
3. Nessun errore di pagina in console.

## Regole
- **Routing:** navigare con `navigate()` da `lib/router.ts`. Nessun `href` verso route interne. `vercel.json` riscrive tutto su `index.html`, tranne `/api/*`.
- **Home senza siti personali:** non aggiungere sezioni o funzioni per link manuali.
- **iOS, bordo inferiore:** nell'app da Home il viewport può essere più corto dello schermo. `src/lib/viewport.ts` misura la differenza (solo in modalità app) e la espone come `--viewport-gap`; `.app`, `.stage` e `.bottom` scendono di quella quantità. Non sostituire con valori fissi.
- **iOS, bordo superiore:** la topbar deve avere uno sfondo pieno (anche in home): con uno sfondo trasparente Safari sfuma il contenuto sotto la barra di stato. La sfumatura verso la scena sta nel `::after` sotto la topbar. `theme-color` = colore della topbar.
- **Diagnostica:** cinque tocchi sulla data in topbar aprono le misure reali del dispositivo (`ViewportDebug`).
- **Nebbia della scena:** `fog` abbinato al colore dell'orizzonte in entrambi i temi (12–30 unità): sfuma il bordo del piano senza schiarire il palazzo.
- **Dati Album:** l'album salva solo URL `/api/photo?...`, mai base64. Il backend rifiuta tutto il resto. Le scritture inviano `x-expected-updated-at`; su 409 il client ricarica e avvisa.
- **Palazzo 3D:** montato solo sulla home (`HomeScreen`), a tutto schermo. Le etichette sono DOM (`.palazzo-badge`) proiettate dalle ancore 3D (`BadgeProjector`). Il tap fa volare la camera verso la zona (~950 ms) poi naviga. Il cielo di giorno è un gradiente (`DaySky`) sui token: il `Sky` fisico con questo angolo di camera resta pallido.
- **Stagger:** le schermate entrano con `<Stagger>` (motion/react). Sticky bar e overlay vanno marcati `data-static`, altrimenti restano dentro un wrapper e perdono lo sticky. Gli overlay (Sheet) stanno fuori dal wrapper. Nessun `<Html>` di drei (il suo smontaggio genera errori `removeChild`): le etichette sono DOM. Nessun download di HDR o CDN: l'ambiente è `Lightformer`. La scena è dentro `ErrorBoundary`.
- **Luci:** massimo 5 `pointLight` nella scena. Preferire materiali emissive.
- **Allocazioni nel loop:** nessun `new THREE.*` dentro `useFrame`. Usare costanti di modulo.
- **Audio:** l'iframe YouTube vive nello shell e non si smonta mai. Nessun autoplay: si parte solo da un tap.
- **Dati e privacy:** il codice coppia di default è nel bundle per scelta. Non rimuoverlo senza parlarne con l'utente. Gli ordini non passano più per email. Nessun segreto nel client: le chiavi sono variabili Vercel.
- **Stile:** italiano in UI. Palette del brand (vedi sopra). Niente blu freddo, niente rosa fluo. Animazioni con `motion/react` e rispetto di `prefers-reduced-motion`.
