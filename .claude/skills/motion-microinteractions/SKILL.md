---
name: motion-microinteractions
description: Use for motion in MALF with motion/react: spring physics, shared layout transitions, screen transitions, and drag gestures on bottom sheets. Local project guide.
---

# motion-microinteractions (MALF, guida locale)

## Molle
- Standard: `{ type: 'spring', stiffness: 320, damping: 32, mass: 0.8 }`.
- Sheet: `stiffness 420, damping 42`. Pulsanti: `scale 0.97` al tap con spring rapida.

## Shared layout (`layoutId`)
- Indicatore della dock e delle categorie del Bistrot.
- Un solo `layoutId` per gruppo, sempre dentro un `LayoutGroup` se ci sono più gruppi.

## Cambio schermata
- Stanza: dissolvenza. Dettaglio: scorrimento laterale di 36 px. 240 ms, senza sfocature né cascate.
- `MotionConfig reducedMotion="user"` in `App.tsx`.

## Gesti
- Bottom sheet: si trascina solo dalla testata (il corpo scorre), chiusura oltre 90 px o con un gesto veloce.
- Visore foto: `scroll-snap` nativo.

## Checklist
- [ ] Nessuna animazione di `top`/`left`/`width` (solo `transform`/`opacity`).
- [ ] Reduced motion rispettato.
- [ ] Nessun salto di layout durante l'animazione.
