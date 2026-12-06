---
name: zero-regression-build-guard
description: Use before declaring any MALF task complete or pushing to main. Enforces the build gate, asset path rules, the main-only rule, the browser checks, and the iOS Safari checks.
---

# zero-regression-build-guard

## Gate
1. `npm run build` (`tsc -b && vite build`): exit 0. Il warning sulla dimensione dei chunk è noto.
2. `dist/` contiene `index.html`, `sw.js`, `media/`, `assets/`.
3. Test nel browser a 390×844 con API mockate per ogni schermata toccata: nessun errore di pagina, nessun `removeChild`.
4. `git status` mostra solo i file voluti. `node_modules/`, `dist/`, `*.tsbuildinfo` sono ignorati.

## Regole
- Asset in `public/media/` e `public/models/`, riferimenti assoluti (`/media/p1.jpeg`).
- Nessun import da fuori `src/` e nessun riferimento a file rimossi.
- Branch `main`. Commit e push solo su richiesta esplicita.
- Nessuna dipendenza nuova senza motivo nel messaggio di commit.

## Safari iOS
- Nessun autoplay audio o video senza gesto dell'utente.
- `dvh` con `vh` di fallback dove serve.
- Input con font-size almeno 16 px.
