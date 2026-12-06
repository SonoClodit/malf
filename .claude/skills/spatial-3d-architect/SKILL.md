---
name: spatial-3d-architect
description: Use for any change to the MALF 3D building scene (src/scene/NYCBuildingScene.tsx, NYCBuildingModel.tsx), camera moves between the building and its rooms, day/night lighting, or loading the optional GLB model.
---

# spatial-3d-architect

## Quando si attiva
Modifiche a `src/scene/*`, alla camera (`CameraRig`), alle luci giorno/notte, agli hotspot delle stanze, o al caricamento di `/models/malf-building.glb`.

## Stato attuale (verificato)
- `NYCBuildingModel.tsx` è un modello procedurale in box e cilindri. Non esiste ancora un loader GLB.
- `public/models/` non esiste.
- Ci sono 9 `pointLight` nella scena più una `directionalLight` con ombre.
- `CameraRig` interpola posizione e target con `lerp` (`1 - Math.exp(-dt * 2.7)`). È la base corretta da mantenere.
- `OrbitControls` è attivo solo in `building`, con limiti polari e di distanza.
- Il canvas resta montato e renderizzato anche quando una stanza è aperta.

## Regole
1. **Canvas:** mantenere `dpr={[1, 2]}`. Impostare `frameloop` a `demand` o `never` quando `activeRoom !== 'building'`, così la GPU si ferma dietro le stanze.
2. **Environment:** non usare `preset` che scarica da CDN. Usare un `.hdr` in `public/` o un ambiente procedurale. Ogni asset esterno è protetto da error boundary con fallback.
3. **GLB opzionale:** caricare `/models/malf-building.glb` con `useGLTF` dentro un `Suspense` e un `ErrorBoundary`. Se il file manca o fallisce, mostrare il modello procedurale. Non lasciare mai la scena vuota.
4. **Luci:** massimo circa 4 `pointLight` nella scena. Per finestre e insegne usare materiali `emissive`, non luci. Le ombre solo sulla directional principale.
5. **Giorno/notte:** cambiare sky, fog, intensità e colore delle luci via prop `night`. Non ricreare il canvas al cambio di modalità.
6. **Performance:** nessun `new THREE.Vector3` dentro `useFrame`. Usare costanti a livello di modulo.
7. **Camera:** le transizioni verso le stanze restano con `lerp` a costante di tempo. Aggiungere al massimo un dolly e un fade, senza librerie nuove.
8. **Hotspot:** gli hotspot usano `RoomHotspot` con `stopPropagation`. Le etichette `<Html>` restano nascoste quando la stanza è aperta.

## Checklist
- [ ] `npm run build` passa.
- [ ] Screenshot a 390×844 con HDR stub locale: palazzo, poi ogni stanza. Nessuna etichetta 3D sopra le stanze.
- [ ] Il rimontaggio del canvas non avviene al cambio di modalità giorno/notte.
- [ ] Nessun errore in console legato a risorse esterne.
