---
name: spatial-3d-architect
description: Use for changes to the MALF Palazzo 3D scene (src/scene/Palazzo.tsx), its lighting, its tappable zones, or loading an optional GLB model.
---

# spatial-3d-architect

## Stato (verificato)
- `src/scene/Palazzo.tsx`: edificio procedurale (box e cilindri), tre `Zone` tappabili (Album, Bistrot, Universe), `OrbitControls` con auto-rotazione lenta.
- Montato solo su `/palazzo` (`src/screens/Palazzo.tsx`), dentro `ErrorBoundary`.
- 2 `pointLight` nelle vetrine più la `directionalLight` con ombre (`PCFShadowMap`), più l'ambiente `Lightformer`.
- Nessun loader GLB: `public/models/` non esiste.

## Regole
1. Nessun `<Html>` di drei: il suo smontaggio genera `removeChild`. Le etichette restano nel DOM (`palazzo-zones`).
2. Nessun download esterno per l'ambiente (`Lightformer` o un `.hdr` in `public/`).
3. Massimo 5 `pointLight`. Finestre e insegne con materiali `emissive`.
4. Nessun `new THREE.*` dentro `useFrame`: usare costanti di modulo (`UNIT`, `HOVER`, `tmp`).
5. Giorno/notte via prop `night`: cambiano sky, fog, intensità e colori. Nessun rimontaggio.
6. GLB opzionale: `useGLTF` in `Suspense` e `ErrorBoundary`; se manca il file, resta il procedurale.

## Checklist
- [ ] `npm run build` passa.
- [ ] Screenshot a 390×844 del palazzo; tap su ogni zona porta alla rotta giusta.
- [ ] Nessun errore di pagina.
