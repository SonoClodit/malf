---
name: zero-regression-build-guard
description: Use before declaring any MALF task complete. Enforces the build gate (tsc -b && vite build), asset path rules, the main-only branch rule, and the iOS Safari checks. Run it on every change, however small.
---

# zero-regression-build-guard

## Quando si attiva
Prima di dichiarare concluso un task, prima di ogni commit o push su `main`, e dopo ogni modifica a import, tipi, asset o dipendenze.

## Gate obbligatorio
1. `npm install` solo se `package.json` o il lockfile sono cambiati.
2. `npm run build`. Deve terminare con exit 0. Il warning sulla dimensione dei chunk è noto e non blocca. Qualsiasi errore TypeScript blocca.
3. Verificare che `dist/` contenga `index.html`, `sw.js`, `media/` e `assets/`.
4. Nessun file generato è tracciato: `node_modules/` e `dist/` sono nel `.gitignore`.

## Regole sui file
- Asset statici solo in `public/media/` e `public/models/`, con path assoluti da root.
- Nessun import da `album/`, `menu/` o `sw.js` alla radice: sono sorgenti legacy, non parte del bundle.
- Nessun nuovo branch. Lavorare su `main`. Commit e push solo su richiesta esplicita.
- Nessuna dipendenza nuova senza motivo documentato nel messaggio di commit.

## Tipi Three.js / R3F
- Non usare `THREE.Clock` (deprecato). Usare `useFrame` con il `dt` ricevuto.
- Non usare `PCFSoftShadowMap` (deprecato in three r183). Usare `PCFShadowMap`.
- Gli oggetti `Vector3`, `Color` e simili non si creano dentro `useFrame`.

## Safari iOS
- Nessun autoplay audio o video senza gesto dell'utente.
- `dvh` con fallback `vh`. Verificare che la pagina non abbia scroll globale.
- `backdrop-filter` ha bisogno del prefisso `-webkit-`, già presente nel CSS.
- Input con font-size almeno 16 px, per evitare lo zoom automatico.

## Verifica finale
- [ ] `npm run build` exit 0, con il log allegato nella risposta.
- [ ] Screenshot a 390×844 con HDR stub locale per ogni schermata toccata.
- [ ] `git status` mostra solo i file voluti. Nessun file di scratch in repo.
- [ ] Il branch è `main`.
