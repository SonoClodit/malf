---
name: native-ios-pwa-craft
description: Use for any UI change in MALF that must feel like a native iPhone/iPad web app: layout and safe areas, the floating dock, bottom sheets, room overlays, glass panels, motion transitions, and the persistent audio player.
---

# native-ios-pwa-craft

## Quando si attiva
Modifiche a `App.tsx`, `FloatingDock.tsx`, `PersistentAudioPlayer.tsx`, alle stanze in `src/rooms/`, a `src/styles.css`, o a `index.html` (meta e viewport).

## Stato attuale (verificato)
- `index.html` ha `viewport-fit=cover`, `apple-mobile-web-app-capable` e `black-translucent`. Corretto.
- `styles.css` usa `100dvh`, `env(safe-area-inset-*)` e `overflow: hidden` su `html`, `body` e `#root`. Corretto.
- `FloatingDock` usa `layoutId` per l'indicatore attivo. Corretto.
- `PersistentAudioPlayer` è montato in `App` fuori dalle stanze, quindi sopravvive al cambio stanza. Corretto.
- Da correggere, visti negli screenshot a 390×844:
  - Lo Studio ha il pulsante "Usa codice" con font troppo grande (non stilizzato).
  - Sul Rooftop e sul Bistrot l'etichetta 3D "✦ ROOFTOP" / "✦ BISTROT" resta sopra il titolo della stanza.
  - Nella home il titolo "Benvenuti a MALF CITY" si sovrappone al palazzo, e il palazzo è tagliato sotto l'header.
  - La card "Rooftop" (`RooftopUniverseRoom`) ha link `/album` e `/menu` che in produzione tornano a Universe.

## Regole
1. **Nessuno scroll globale:** lo scroll avviene solo dentro `.room-scroll`. `html`, `body` e `#root` restano `overflow: hidden`.
2. **Safe area:** ogni header, dock e pannello fisso usa `env(safe-area-inset-top|bottom)` con un minimo di spaziatura.
3. **Overlay stanza:** `AnimatePresence mode="wait"` con `key={room}`. Il canvas non deve essere visibile dietro un overlay opaco.
4. **Bottom sheet:** per dettagli di piatti, foto e conferme usare un pannello ancorato in basso con drag verso il basso per chiudere. Niente modali centrate su iPhone.
5. **Motion:** `motion/react` con spring (`stiffness` 260–320, `damping` 26–32). Niente animazioni di layout con `top`/`left`: usare `transform`. Rispettare `prefers-reduced-motion`.
6. **Glass:** `backdrop-blur-2xl` solo su superfici fisse piccole. Non su liste lunghe, per non perdere frame.
7. **Tap target:** minimo 44×44 pt.
8. **Audio:** nessun autoplay. Il play parte solo dal tap. Il player non si smonta mai.
9. **Font:** pulsanti e input devono ereditare il font dal tema (`font: inherit` o classe dedicata). Nessun `<button>` senza stile.
10. **Link interni:** le stanze si aprono con `onOpenRoom`. Nessuna `href` verso `/album` o `/menu` dentro la SPA.

## Checklist
- [ ] Screenshot a 390×844 e a 844×390 (landscape) della schermata toccata.
- [ ] Nessun testo tagliato dal notch o dal dock.
- [ ] Nessuno scroll del body, verificabile con `document.scrollingElement.scrollHeight === innerHeight` sulla home.
- [ ] Tutti i pulsanti hanno stile esplicito.
