---
name: motion-microinteractions
description: Use for motion in MALF with motion/react: spring physics, shared layout transitions, staggered entrances, drag gestures on bottom sheets, and the expandable audio pill. Local project guide.
---

# motion-microinteractions (MALF, guida locale)

## Molle
- Standard: `{ type: 'spring', stiffness: 320, damping: 32, mass: 0.8 }`.
- Sheet: `stiffness 360, damping 38`. Pulsanti: `scale 0.97` al tap con spring rapida.

## Shared layout (`layoutId`)
- Indicatore della dock, del selettore Auto/Giorno/Notte e delle categorie del Bistrot.
- Un solo `layoutId` per gruppo, sempre dentro un `LayoutGroup` se ci sono più gruppi.

## Ingressi
- Entrata schermata: elementi con fade + `translateY(14px)` + blur 8px → 0, con stagger di 50 ms.
- Usare `prefers-reduced-motion`: niente blur e niente stagger quando attivo.

## Gesti
- Bottom sheet: `drag="y"`, chiusura se `offset.y > 120` o velocità alta.
- Carosello foto: `snap-x` nativo + parallax leggero via `transform` calcolato su `scrollLeft`.

## Checklist
- [ ] Nessuna animazione di `top`/`left`/`width` (solo `transform`/`opacity`).
- [ ] Reduced motion rispettato.
- [ ] Nessun salto di layout durante l'animazione.
