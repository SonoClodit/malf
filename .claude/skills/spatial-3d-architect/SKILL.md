---
name: spatial-3d-architect
description: Use for any change to the MALF 3D building scene (src/scene/NYCBuildingScene.tsx, NYCBuildingModel.tsx), camera moves between the building and its rooms, day/night lighting, or loading the optional GLB model.
---

# spatial-3d-architect

## Quando si attiva
Modifiche a `src/scene/*`, alla camera (`CameraRig`), alle luci giorno/notte, agli hotspot delle stanze, o al caricamento di `/models/malf-building.glb`.

## Stato attuale (verificato)
- Il palazzo è la schermata `building` del dock. La home è `MalfHome` (Universe), non il palazzo.
- `NYCBuildingModel.tsx` è procedurale (box e cilindri). Non esiste ancora un loader GLB e `public/models/` non c'è.
- 5 `pointLight` più una `directionalLight` con ombre (`PCFShadowMap`).
- Environment procedurale (`Lightformer`): nessun download esterno.
- Il canvas viene montato alla prima visita e poi sospeso (`frameloop="never"`, `visibility: hidden`) quando non è in vista.
- `OrbitControls` è attivo nella vista del palazzo, con limiti polari e di distanza.

## Regole
1. **Canvas:** mantenere `dpr={[1, 2]}`. Con la scena nascosta usare `frameloop="never"`. Non smontare il canvas (errori `removeChild` con `<Html>`).
2. **Environment:** nessun `preset` che scarica da CDN. Usare `Lightformer` o un `.hdr` in `public/`. La scena è dentro `ErrorBoundary`.
3. **GLB opzionale:** caricare `/models/malf-building.glb` con `useGLTF` dentro un `Suspense` e un `ErrorBoundary`. Se il file manca o fallisce, mostrare il modello procedurale. Non lasciare mai la scena vuota.
4. **Luci:** massimo circa 4 `pointLight` nella scena. Per finestre e insegne usare materiali `emissive`, non luci. Le ombre solo sulla directional principale.
5. **Giorno/notte:** cambiare sky, fog, intensità e colore delle luci via prop `night`. Non ricreare il canvas al cambio di modalità.
6. **Performance:** nessun `new THREE.Vector3` dentro `useFrame`. Usare costanti a livello di modulo.
7. **Camera:** nessuna transizione verso le stanze: le stanze sono overlay sopra la home. La camera del palazzo è solo orbitale.
8. **Hotspot:** `RoomHotspot` con `stopPropagation`. Le etichette `<Html>` sono nascoste insieme al canvas quando la scena non è in vista. Nessun `Vector3` allocato in `useFrame`: usare costanti di modulo.

## Checklist
- [ ] `npm run build` passa.
- [ ] Screenshot a 390×844: palazzo, poi ogni stanza. Nessuna etichetta 3D sopra le stanze.
- [ ] Il canvas non viene smontato né rimontato al cambio giorno/notte o di stanza.
- [ ] Nessun errore in console legato a risorse esterne.
