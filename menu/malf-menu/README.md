# Malf – Solo per Te

Menu romantico interattivo: i piatti si "pagano" in baci (💋), l'ordine si riepiloga
e parte via email.

## Avvio

```bash
bun install
bun run dev      # server di sviluppo
bun run build    # build di produzione
bun run preview  # anteprima della build
```

## Struttura

- `src/routes/index.tsx` — pagina unica: menu, carrello, riepilogo ordine, galleria, footer
- `src/routes/__root.tsx` — font, metadati, layout di base
- `src/styles.css` — colori, font e animazioni
- `src/assets/` — le foto (vedi sotto)

## Le foto

Le foto sono già nel pacchetto come file reali:
`src/assets/hands.jpeg` e `src/assets/gallery/p1.jpeg` … `p6.jpeg`.

Il progetto le importa tramite i file `.asset.json` (puntatori che funzionano
solo su Lovable). Per usarle come file locali:

1. in `src/routes/index.tsx` cambia
   `import handsAsset from "@/assets/hands.jpeg.asset.json"`
   in `import handsAsset from "@/assets/hands.jpeg"`,
   e fa lo stesso con le sei import `p1` … `p6`;
2. sostituisci ogni `handsAsset.url` con `handsAsset` (e `p1.url` con `p1`, ecc.).

## Email dell'ordine

L'ordine apre il client di posta con tutto già compilato verso
`malfsoloperte@gmail.com`. Per cambiare destinatario, modifica l'indirizzo
nella funzione `mailto` dentro `src/routes/index.tsx`.

## Backend

Il file `.env` non è incluso: contiene le chiavi del backend Lovable Cloud.
Senza di esse il menu funziona comunque (non serve alcun login né database).
