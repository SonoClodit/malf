---
name: native-ios-pwa-craft
description: Use for UI changes in MALF that must feel native on iPhone/iPad Safari: shell layout, safe areas, dock, bottom sheets, screen transitions, glass panels, motion, and the persistent audio player.
---

# native-ios-pwa-craft

## Stato (verificato)
- `App.tsx`: griglia `topbar / stage / bottom`, altezza `100dvh`, nessuno scroll sul body. Lo scroll avviene in `.screen` (una per schermata).
- Dock e player sono nel flusso (non `position: fixed`): la tastiera iOS non li sposta.
- Transizioni tra rotte con `AnimatePresence` keyed su `route`. Pannelli dal basso: `components/Sheet.tsx` (drag per chiudere, Esc, backdrop).
- `index.html` ha `viewport-fit=cover` e le meta Apple.

## Regole
1. Safe area: `env(safe-area-inset-*)` su topbar e bottom.
2. Tap target minimo 44 pt. Input con font-size 16 px (niente zoom automatico su iOS).
3. Nessun autoplay. L'iframe YouTube non si smonta mai.
4. Animazioni con `transform` e `opacity`. Spring `stiffness 300–360`, `damping 30–38`.
5. `backdrop-filter` solo su pannelli fissi piccoli, sempre con prefisso `-webkit-`.
6. Ogni pulsante ha stile esplicito (`button` ha reset in `styles.css`).

## Checklist
- [ ] Screenshot a 390×844 della schermata toccata.
- [ ] Nessun testo tagliato da notch o dock.
- [ ] Nessuno scroll del body.
