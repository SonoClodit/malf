# CLAUDE.md — MALF

Regole operative per chiunque lavori su questa repo (`SonoClodit/malf`, produzione `malfsite.vercel.app`).

## Scopo
MALF è un'esperienza per iPhone/iPad. La **Home** (ex Rooftop/Universe: contatore dei giorni, frasi, dedica, sezione "Dove andiamo") è il punto di ingresso e collega Album e Bistrot. Il **Palazzo 3D** di New York (`MALF CITY`) è un'esperienza separata, raggiungibile dal dock.

## Branch e deploy
- Lavorare **solo su `main`**. Non creare branch.
- Ogni push su `main` va in produzione su Vercel (`vercel.json` → `deploymentEnabled.main = true`). Commit e push solo quando l'utente li chiede esplicitamente.
- Non modificare o disattivare progetti Vercel, DNS o storage Blob senza richiesta esplicita.

## Stack
- React 19, Vite 8, TypeScript (`strict: false`, ma niente `any` nuovo nei componenti).
- Three.js + `@react-three/fiber` + `@react-three/drei`.
- `motion` (import da `motion/react`), `lucide-react`, Tailwind CSS dove già presente.
- Funzioni serverless in `api/` (Vercel Blob privato). Il menù TanStack in `menu/malf-menu/` è un progetto separato: non toccarlo da questa root.

## Verifica obbligatoria prima di considerare un task concluso
1. `npm run build` (esegue `tsc -b && vite build`) senza errori TypeScript.
2. Nessun import relativo verso vecchie cartelle sorgente (`album/`, `menu/`).
3. Test visivo su viewport iPhone (390×844, `deviceScaleFactor: 2`) per ogni schermata toccata.

## Asset
- Tutti gli asset statici stanno in `public/media/` e `public/models/`.
- Riferimenti sempre con path assoluto da root: `/media/p1.jpeg`, `/models/malf-building.glb`.
- Niente caricamenti da CDN di terze parti per asset necessari al primo render (vedi sotto HDR).

## Regole che derivano dall'audit
- **HDR esterno:** `NYCBuildingScene.tsx` usa `<Environment preset="city" />`, che scarica un `.hdr` da `raw.githack.com`. Se il download fallisce, React smonta l'intera app e la pagina resta vuota. Ogni `Environment` deve puntare a un file in `public/` oppure essere protetto da un error boundary con fallback.
- **Etichette 3D sopra le stanze:** il canvas del palazzo viene montato una volta e poi sospeso con `frameloop="never"` e `visibility: hidden` quando non è in vista. Non smontarlo: lo smontaggio con `<Html>` di drei genera errori `removeChild`.
- **Link interni:** non usare `/album` o `/menu` come destinazioni nell'app. Le stanze si aprono con `onOpenRoom`. Su produzione quelle URL riportano a Universe per via dei rewrite in `vercel.json`.
- **Room type:** `home | studio | bistro | building` (`src/components/FloatingDock.tsx`).
- **Luci:** la scena ha 5 `pointLight` e una directional con ombre. Non aggiungerne altre senza motivo: su iPhone sono costose. Preferire materiali emissive.
- **Environment:** `ProceduralEnvironment` usa `Lightformer`, nessun file esterno.
- **Allocazioni nel loop:** non creare `THREE.Vector3` dentro `useFrame`. Usare costanti a livello di modulo o ref.

## Audio
`PersistentAudioPlayer` non deve mai essere smontato al cambio stanza. Nessun autoplay: il play parte solo da un tap dell'utente (iOS blocca l'audio non sbloccato).

## Dati e privacy
- Il codice stanza di default dell'Album è in chiaro nel client. Non rimuoverlo senza parlarne con l'utente: è una scelta documentata in `DEPLOYMENT-NOTES.md`.
- L'indirizzo email del Bistrot è in chiaro nel bundle. Non sostituirlo né spostarlo senza richiesta.
- Non introdurre nuovi segreti nel client. Le chiavi vanno nelle variabili d'ambiente Vercel, mai nel repo.

## Stile
- Italiano in UI e commenti di prodotto. Nomi di codice in inglese.
- Estetica: nero caldo, oro (`#c5a77d`), avorio, bordeaux. Niente gradienti viola o neon saturi.
- Animazioni con `motion/react` (spring, `AnimatePresence`, `layoutId`). Rispettare `prefers-reduced-motion`.
