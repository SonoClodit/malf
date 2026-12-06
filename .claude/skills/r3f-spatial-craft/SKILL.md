---
name: r3f-spatial-craft
description: Use for the MALF palazzo 3D scene in React Three Fiber and Drei: environment, lights, shadows, camera moves, performance on iOS Safari, and DOM badges projected from 3D anchors. Local project guide.
---

# r3f-spatial-craft (MALF, guida locale)

## Ambiente
- Nessun download esterno. Usare `Environment` con `Lightformer` (procedurale) e `Sky` di Drei per il giorno.
- Notte: sfondo blu notte, `Stars`, finestre emissive. Nessuna luce solare.

## Luci
- Massimo 5 `pointLight` nella scena. Luci calde (2700–3200 K) per interni e lampioni.
- Ombre: una `directionalLight` con `shadow-mapSize` 1024, `PCFShadowMap`. Ombra morbida di contatto con `ContactShadows` (no `castShadow` su tutto).

## Camera
- Movimento con `lerp` in `useFrame` verso una posa target, con costante di tempo `1 - Math.exp(-dt * k)`.
- Zoom verso una zona: la posa target è davanti alla zona. Il callback di navigazione parte a fine movimento (≈ 800 ms).
- Nessun `new THREE.*` dentro `useFrame`: usare costanti di modulo e `.copy()`.

## Performance iOS
- `dpr={[1, 2]}`, `performance={{ min: 0.6 }}`.
- Materiali condivisi: un solo `MeshStandardMaterial` per colore, non uno per mesh.
- Canvas montato solo quando la sua card è in schermo.

## Badge 3D come DOM
- Non usare `<Html>` di Drei: il suo smontaggio genera `removeChild`.
- Le etichette sono elementi DOM posizionati proiettando l'ancora 3D con `vector.project(camera)` in `useFrame`, scrivendo `style.transform` direttamente.

## Checklist
- [ ] Nessun errore in console al montaggio e allo smontaggio.
- [ ] Giorno e notte visivamente distinti.
- [ ] Zoom su ciascuna zona verificato con screenshot a metà movimento.
