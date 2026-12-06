---
name: frontend-design
description: Use for any visual design work in MALF (screens, components, tokens, typography, color, layout). Local project guide, not an official upstream skill. Anti-generic: no default Tailwind palettes, no flat card grids, no stock fonts.
---

# frontend-design (MALF, guida locale)

## Direzione estetica
Un oggetto di lusso, non un sito. Ogni schermata ha una gerarchia editoriale: un titolo grande in serif, un ritmo di spazi generoso, un solo accento per schermata.

## Vietato
- Palette default (blu/viola Tailwind, gradienti viola-rosa, neon saturi).
- Card tutte uguali in fila verticale senza gerarchia.
- Font di sistema come unico carattere per i titoli.
- Ombre pesanti. Usare ombre diffuse e basse.
- Emoji come unico elemento grafico di una sezione.

## Obbligatorio
- Titoli con `--font-display` (serif editoriale), testo con `--font-ui` (sans, SF-like).
- Almeno un dettaglio tattile per schermata: bordo luminoso sottile, grana, o un numero grande.
- Contrasto testo/fondo ≥ 4.5:1 in entrambi i temi (verificare con il calcolo WCAG, non a occhio).
- Un solo colore d'accento per schermata, il resto neutro.

## Checklist
- [ ] Solo token da `styles.css`, nessun colore esadecimale nei componenti.
- [ ] Screenshot in tema giorno e notte.
- [ ] Nessun elemento che sembra un box web standard.
