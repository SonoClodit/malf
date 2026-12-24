export const CHRISTMAS_DAY = new Date(2026, 11, 25);
// Snow and lights leave the palazzo after the Epiphany; the gift stays on the Rooftop.
export const DECOR_END = new Date(2027, 0, 7);

// Draft of the letter. The text saved from /regia replaces it.
export const LETTER_DRAFT = `Buon Natale, amore.

Questo è il nostro primo Natale insieme, e volevo che avessi qualcosa da aprire che non si trova in nessun negozio. Così ho acceso il palazzo per te.

Da quel giorno di marzo ci sono stati Trieste e Brescia, i cibi più diversi, le risate e anche i momenti difficili, quelli da cui siamo usciti ogni volta più forti di prima.

Prima di incontrarti non pensavo di sapermi prendere cura di qualcuno così. Con te mi viene naturale.

Le AirPods le hai già aperte. Questo regalo invece continua: ci sono le nostre foto, la nostra canzone e qualche promessa da riscattare quando vuoi.

Il regalo più grande, però, l'ho ricevuto io, il 19 marzo.

Mary, ti amo.
Alfo`;

export const VOUCHERS: { id: string; title: string; text: string }[] = [
  { id: 'cena', title: 'Cena dello chef', text: 'Scegli tu il menù. Cucino io, e lavo anche i piatti.' },
  { id: 'colazione', title: 'Colazione a letto', text: 'Tu resta sotto le coperte. Al resto penso io.' },
  { id: 'massaggio', title: 'Massaggio di 30 minuti', text: 'Il doppio di quello del menù, e senza pagare in baci.' },
  { id: 'film', title: 'Film scelto da te', text: 'Qualunque film. Lo guardo fino alla fine, senza proteste.' },
  { id: 'giornata', title: 'Una giornata decisa da te', text: 'Dove, quando e cosa: comandi tu dalla mattina alla sera.' },
  { id: 'ragione', title: 'Hai ragione tu', text: 'Vale per chiudere una discussione. Usalo con saggezza.' },
];

// A used voucher travels as an order, so it shows up on the other phone like every other wish.
export const voucherLine = (title: string) => `Buono di Natale: ${title}`;
