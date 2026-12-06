---
name: ui-ux-pro-max
description: Use to audit or build MALF layout and ergonomics for iPhone/iPad Safari: spacing, thumb zone, safe areas, 100dvh, contrast in both themes, touch targets, and scroll containment. Local project guide.
---

# ui-ux-pro-max (MALF, guida locale)

## Layout iPhone
- Altezza app `100dvh` con fallback `100vh`. Nessuno scroll sul body.
- `viewport-fit=cover` nel meta viewport. Topbar con `padding-top: env(safe-area-inset-top)`, dock e player con `padding-bottom: env(safe-area-inset-bottom)`.
- Thumb zone: azioni primarie nella metà bassa dello schermo (dock, pulsanti di conferma, ordine). Il titolo in alto.
- Tap target ≥ 44×44 pt. Spazio tra target ≥ 8 px.

## Spaziatura
- Scala a 4 px: 4, 8, 12, 16, 20, 24, 32, 48. Niente valori fuori scala.
- Margine laterale 18 px sul telefono, 24 px da 720 px in su.

## Contrasto nei due temi
- Testo principale ≥ 4.5:1, testo secondario ≥ 4.5:1 su superfici vetro.
- Verificare entrambi i temi prima di chiudere un task.

## Scroll
- Ogni schermata scrolla dentro il proprio contenitore (`.screen`). Nessun elemento fixed che copre il contenuto oltre la dock.
- Liste orizzontali con `scroll-snap-type: x mandatory` e `overscroll-behavior-x: contain`.

## Checklist
- [ ] Nessun contenuto coperto da notch, dock o player in fondo alla pagina (scroll fino in fondo verificato).
- [ ] Contrasto verificato in giorno e notte.
- [ ] Target ≥ 44 pt.
