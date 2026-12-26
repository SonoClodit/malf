# CLAUDE.md — MALF

Regole operative per questa repo (`SonoClodit/malf`, produzione `malfsite.vercel.app`).

## Scopo
MALF è un'app per iPhone/iPad per due persone. Quattro stanze, ognuna su un URL proprio:
- `/` **Palazzo**: il palazzo 3D di New York a tutto schermo. Tre zone tappabili con volo di camera. L'ingranaggio apre le Impostazioni (codice coppia, sincronizzazione, misure del dispositivo).
- `/album` **Studio**: griglia di album condivisi. `/album/:id` apre l'album, `/album/:id/:foto` il visore a tutto schermo con didascalia. Dalle opzioni dell'album si riordinano le foto trascinandole (`PhotoSorter`); la prima è la copertina.
- `/bistro` **Bistrot**: menù a baci con carrello. `/bistro/ordini`: ordini di entrambi, nuovo → in preparazione → servito.
- `/rooftop` **Rooftop**: giorni insieme, prossime date, frase di oggi, lettere. Le stanze si raggiungono dal dock e dal Palazzo, non da qui.
- `/cinema` **Cinema**: la stanza da letto; sul proiettore le copertine dei film, per categoria. `/cinema/:film` veste la stanza come quel film. Esiste solo dopo il film della sorpresa (`cinemaAt` in `api/natale.js`; resta anche dopo le feste) o in anteprima da `/regia`.

- **Natale 2026:** sorpresa nascosta finché non parte da `/regia` (pagina senza link: anteprima, lettera, avvio). `api/natale.js` salva avvio e lettera per codice coppia. Attiva: decorazioni sul palazzo (`scene/Christmas.tsx`, fino al 6 gennaio), regalo a capitoli su `/natale`, riga sul Rooftop. I buoni riscattati sono ordini a 0 baci. Il capitolo AirPods è una scena 3D a gesti (`scene/AirPods.tsx`: fiocco, carta, custodia con molla e magnete, cuffie), caricata a parte; i suoni sono generati in `lib/sfx.ts` e si chiudono prima della canzone. Dopo le AirPods si entra in stanza (`/natale/cinema`: `screens/Cinema.tsx`, `scene/Room.tsx`, stanza in metri dalla planimetria) e il film della coppia parte sul muro, poi la lettera. Il film ha il suo audio: la canzone di YouTube si ferma e riparte con la lettera. Senza film restano le foto degli album. Il file sta solo nel Blob privato, a pezzi da 4 MB (`api/film.js`, scaricato in anticipo da `state/film.ts`): **la repo è pubblica, il film non va mai committato**.

## Principio: è un'app, non un sito
- Niente hero, slogan, logo ripetuto, footer o moduli sempre aperti dentro le schermate. Il nome della stanza sta nella barra in alto.
- Il contenuto principale si vede subito. Creare, modificare e confermare avviene in un pannello (`Sheet`); i dettagli sono pagine con URL e ritorno indietro.
- Ogni azione risponde subito e, se il salvataggio fallisce, lo dice e torna allo stato vero.

## Branch e deploy
- Lavorare su `main`. Non creare branch.
- Ogni push su `main` va in produzione su Vercel. Commit e push solo quando l'utente li chiede esplicitamente.
- Non modificare progetti Vercel, DNS o storage Blob senza richiesta esplicita.
- `menu/malf-menu/` è un progetto TanStack separato (Lovable): non toccarlo da questa root.

## Identità visiva (brand)
- Riferimento: `brand/brand-reference.jpg` (tavola MALF IDENTITÀ VISIVA). Il logo è una ricostruzione geometrica a mano, non un tracciato del file originale.
- Colori ufficiali: burgundy profondo `#3D1120` / `#2A0A14`, burgundy `#451425`, avorio caldo `#F9F4EA`, malva antico `#C5949E`.
- Geometria unica in `scripts/brand_geometry.py` (genera `src/brand/geometry.json`). Gli SVG pubblici li genera `scripts/brand_export.py`; i PNG/ICO li genera `scripts/brand_render.cjs` (Chromium).
- Componente `<MalfLogo variant="full|monogram|icon" tone="dark|light" />`: topbar delle stanze = monogramma, splash = logo completo.
- Asset: `public/icons/` (apple-touch, 192, 512, maskable, SVG), `public/favicon.svg`/`.ico`, `public/og-image.png`.
- Per rigenerare: `python3 scripts/brand_geometry.py && python3 scripts/brand_export.py && node scripts/brand_render.cjs`.

## Tema e design
- Solo modalità notte, fissa. Nessun selettore di tema, nessun codice per il giorno.
- Token in `src/styles.css` (`:root`) allineati alla tavola: sfondo burgundy profondo, card in vetro bordeaux, testo avorio, accento malva antico. Le luci della scena (`PALETTE` in `src/scene/Palazzo.tsx`) restano ambra-candela nelle vetrine.
- Skill locali in `.claude/skills/` (frontend-design, ui-ux-pro-max, r3f-spatial-craft, motion-microinteractions): guide di progetto, non versioni ufficiali.

## Struttura
```
src/
  App.tsx               provider dei dati, schermata corrente, barra in basso
  styles.css            tutto il CSS; token in :root
  lib/                  router (History API), api (client), storage, time, image, viewport (misure)
  state/                albums (coda di salvataggi), bistro (carrello e ordini), toast, poll
  data/                 content.ts (frasi, lettere), menu.ts
  components/           Page (barra in alto + scroll), Sheet, Dock, CartBar, AudioPlayer, CategoryBar, PhotoViewer, SettingsSheet, Splash, MalfLogo, ErrorBoundary
  screens/              Home, Albums (libreria e album), Bistro (menù e ordini), Rooftop
  scene/Palazzo.tsx     scena 3D (react-three-fiber), caricata a parte con lazy()
api/album.js            GET/PUT album per stanza (con controllo di concorrenza 409)
api/photo.js            GET/PUT/DELETE foto (Vercel Blob privato)
api/cover.js            GET copertine del cinema: elenco fisso di indirizzi (Wikipedia, AniList), copia nel Blob privato
api/film.js             GET/PUT film di Natale a pezzi (Vercel Blob privato)
api/natale.js           GET/PATCH sorpresa di Natale (Vercel Blob privato)
api/orders.js           GET/POST/PATCH ordini per stanza (Vercel Blob privato)
public/                 manifest, icone (icons/), favicon, og-image, sw.js, media/ (solo la stampa della stanza, mai foto personali)
brand/                  riferimento visivo del brand
scripts/                geometria e asset del logo (python + node)
```

## Verifica obbligatoria prima di considerare un task concluso
1. `npm run build` (`tsc -b && vite build`) senza errori.
2. Test nel browser a 390×844 (`deviceScaleFactor: 2`) per ogni schermata toccata, con le API mockate.
3. Nessun errore di pagina in console.

## Regole
- **Routing:** navigare con `navigate()` e `goBack(fallback)` da `lib/router.ts`. Nessun `href` verso route interne. `vercel.json` riscrive tutto su `index.html`, tranne `/api/*`.
- **Home senza siti personali:** non aggiungere sezioni o funzioni per link manuali.
- **iOS, bordo inferiore:** con `status-bar-style: black-translucent` iOS sposta la pagina in alto e lascia sotto una fascia non disegnabile, alta come la barra di stato. Lo stile ora è `default`: la pagina parte sotto la barra di stato e arriva in fondo. Le icone installate prima possono restare col vecchio stile: lì `watchBottomBand` (classe `bottom-band`) azzera il margine della dock. Nessun offset negativo sul fondo.
- **iOS, bordo superiore:** iOS sfoca la zona della barra di stato fino a circa 85pt dal bordo. Logo e titolo stanno sotto: topbar con `padding-top: calc(env(safe-area-inset-top) + 24px)`. Non riportarli più in alto. `theme-color` = colore della topbar.
- **Diagnostica:** Palazzo → Impostazioni → Misure del dispositivo.
- **Cinema:** un film = una riga in `data/films.ts`, una in `scene/looks.ts` (paesaggio, luci, coperta, aria, oggetti) e una in `api/cover.js`. I paesaggi sono dipinti in codice (`scene/views.ts`), gli oggetti sono solidi semplici (`scene/props.ts`), generici: niente personaggi copiati. I posti degli oggetti sono in `scene/Decor.tsx`. La stanza cambia al buio. Le copertine non vanno mai nella repo. Il palazzo si smonta entrando in `/cinema`, come in `/natale`.
- **Materia della stanza:** `scene/matter.ts` ha i rilievi (intonaco, legno, tessuto, grana: normali, ruvidità, occlusione) e un solo shader, `matter()`, con bordo luminoso, luce attraverso le stoffe, caustiche, foschia e vento; i valori comuni sono in `mood` e li cambia il film. `scene/World.tsx`: paesaggio con volume, acqua e nebbia sulla parete, erba e foglie istanziate, velo d'acqua sul pavimento, fasci di luce dalle finestre. In `views.ts` ogni livello dice cosa è (`flat`, `shore`, `grass`, `leaf`) e la stanza ne ricava acqua e piante. Gli effetti (`Effects`) sono accesi solo nella stanza vestita: il film e le copertine sul proiettore restano coi colori originali.
- **Caricamenti 3D:** ogni scena passa da `scene/Warm.tsx`, che compila gli shader in parallelo prima di disegnare. Uno shader diverso in più è attesa in più: per materiali semplici usare `plainly()`. `Environment` e gli array passati a `blur` stanno fuori dai componenti, altrimenti si ricostruiscono a ogni render. Le texture usano `field()`, non `fbm()` per pixel. L'ultima vista del palazzo resta sul dispositivo (`lib/view.ts`) e si mostra subito. Il pacco si prepara già sotto la prima pagina di `/natale`.
- **Caratteri:** ospitati in `src/assets/fonts/` (OFL), nessuna richiesta a Google.
- **Nebbia della scena:** volumetrica, riscritta negli `ShaderChunk` in `scene/surfaces.ts`. Lì `fog.near` è il tempo e `fog.far` la densità: non sono distanze.
- **Quartiere:** `scene/City.tsx` (palazzi, strade, auto, fontana), `Atmosphere.tsx` (foglie, petali, vapore, coni di luce), `Effects.tsx` (bloom, color grading, ACES), `surfaces.ts` (texture procedurali, rim e SSS), `batch.ts` (unione delle geometrie: tutto ciò che è fermo passa da qui). Se il telefono rallenta, `SHARPNESS` abbassa la nitidezza e poi spegne gli effetti.
- **Dati Album:** l'album salva solo URL `/api/photo?...`, mai base64. Ogni modifica è una funzione applicata alla lista: su 409 si riapplica alla versione più recente. I file delle foto si cancellano solo dopo che la lista è salvata.
- **Stato:** album, carrello e ordini vivono nei provider sopra le schermate, legati al codice coppia. Non spostarli dentro le schermate: si perderebbero cambiando stanza.
- **Overlay:** pannelli e visore si montano con `createPortal` su `body`, altrimenti finiscono sotto la dock.
- **Palazzo 3D:** a tutto schermo sulla home (`HomeScreen`). Dopo la prima visita resta montato ma fermo (`frameloop="never"`) dietro alle altre stanze, così il ritorno è immediato; si smonta entrando in `/natale`. Le etichette sono DOM (`.palazzo-badge`) proiettate dalle ancore 3D (`BadgeProjector`). Il tap fa volare la camera verso la zona (~950 ms) poi naviga. L'orbita resta sul lato dell'incrocio, dove nessun palazzo copre MALF.
- **Movimento:** cambio stanza in dissolvenza, dettagli in scorrimento laterale (240 ms). Nessuna sfocatura o cascata d'ingresso.
- **Scena:** nessun `<Html>` di drei (il suo smontaggio genera errori `removeChild`): le etichette sono DOM. Nessun download di HDR o CDN: l'ambiente è `Lightformer`. La scena è dentro `ErrorBoundary`.
- **Luci:** massimo 5 `pointLight` (con Natale sono 5) nella scena. Preferire materiali emissive.
- **Allocazioni nel loop:** nessun `new THREE.*` dentro `useFrame`. Usare costanti di modulo.
- **Barra in basso:** tab bar a tutta larghezza attaccata al bordo, tinta unita uguale allo sfondo (così la fascia iOS sotto il viewport non si nota). Sopra, mini-player con copertina Spotify (`song` in `content.ts`) e barra del carrello.
- **Aggiornamenti:** `lib/update.ts` ricarica l'app al ritorno sullo schermo se online c'è una versione nuova (mai con un pannello aperto, un caricamento in corso o la regia; durante il regalo solo dopo 2 minuti di assenza). `state/film.ts` richiede la versione del film a ogni ingresso e ritorno, e non lo cambia mai mentre è sul muro.
- **Audio:** l'iframe YouTube vive nello shell e non si smonta mai; il pulsante segue lo stato riferito dal player. Nessun autoplay: si parte solo da un tap.
- **Dati e privacy:** il codice coppia di default è nel bundle per scelta. Non rimuoverlo senza parlarne con l'utente. Gli ordini non passano più per email. Nessun segreto nel client: le chiavi sono variabili Vercel.
- **Stile:** italiano in UI. Palette del brand (vedi sopra). Niente blu freddo, niente rosa fluo. Animazioni con `motion/react` e rispetto di `prefers-reduced-motion`.
