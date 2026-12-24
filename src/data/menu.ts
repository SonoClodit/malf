export type Dish = { id: string; name: string; description?: string; price: number; multiple?: boolean };
export type Section = { title: string; items: Dish[] };
export const MENU: Section[] = [
 { title: 'Per iniziare', items: [
  { id: 'provoline', name: 'Provoline Affumicate', description: 'Provoline affumicate servite calde.', price: 2 },
  { id: 'bruschette', name: 'Bruschette dello Chef', description: 'Pane croccante con datterini freschi, burrata e basilico.', price: 3 },
  { id: 'tagliere', name: 'Tagliere Italiano', description: 'Selezione di salumi, formaggi, olive e taralli.', price: 5 }] },
 { title: 'Primi', items: [
  { id: 'carbonara', name: 'Carbonara Classica', description: 'Guanciale croccante, crema di tuorlo, pecorino romano e pepe nero.', price: 8 },
  { id: 'orecchiette', name: 'Orecchiette alla Positanese', description: 'Salsiccia, datterini, burrata e stracciatella.', price: 9 },
  { id: 'gnocchetti', name: 'Gnocchetti dello Chef', description: 'Crema di zucchine, guanciale croccante, burrata e stracciatella.', price: 9 },
  { id: 'trofie', name: 'Trofie al Pesto', description: 'Pesto di basilico, burrata, granella di pistacchio e scorza di limone.', price: 8 },
  { id: 'risotto-zafferano', name: 'Risotto allo Zafferano e Salsiccia', description: 'Riso Carnaroli mantecato allo zafferano con salsiccia sgranata e rosolata.', price: 9 },
  { id: 'risotto-gorgonzola', name: 'Risotto Gorgonzola e Noci', description: 'Cremoso risotto al gorgonzola DOP con granella di noci tostate.', price: 8 }] },
 { title: 'Secondi', items: [
  { id: 'smash-burger', name: 'Smash Burger Speciale', description: 'Bun morbido, hamburger succoso, uovo al tegamino, cheddar fuso, bacon croccante, pomodorini, insalata fresca e salsa BBQ.', price: 10 },
  { id: 'pollo-limone', name: 'Pollo al Limone e Rosmarino', description: 'Bocconcini di petto di pollo morbidi dorati in padella con crema al limone e rosmarino.', price: 7 },
  { id: 'cotoletta', name: 'Cotoletta alla Milanese', description: 'Petto di pollo panato super croccante servito con contorno di patatine.', price: 7 },
  { id: 'frittata', name: 'Frittata Ricca Primavera', description: 'Morbida frittata con zucchine, provola filante e pomodorini.', price: 6 },
  { id: 'involtini', name: 'Involtini Filanti', description: 'Fettine di carne farcite con prosciutto cotto e formaggio fuso.', price: 8 }] },
 { title: 'Dolci', items: [ { id: 'tiramisu', name: 'Tiramisù', price: 5 }, { id: 'fragole', name: 'Fragole e Cioccolato', price: 4 }, { id: 'gelato', name: 'Gelato con Topping a scelta', price: 3 }] },
 { title: 'Bevande', items: [ { id: 'acqua', name: 'Acqua Naturale o Frizzante', price: 0 }, { id: 'bibita', name: 'Bibita', price: 1 }, { id: 'vino', name: 'Calice di vino', price: 2 }] },
 { title: 'Menù Degustazione', items: [ { id: 'degustazione', name: '"Mi affido allo Chef"', description: 'Lascia scegliere tutto allo chef.', price: 20 }] },
 { title: 'Extra', items: [ { id: 'abbraccio', name: 'Abbraccio di 30 secondi', price: 1, multiple: true }, { id: 'mano', name: 'Mano nella mano durante il film', price: 2, multiple: true }, { id: 'massaggio', name: 'Massaggio di 15 minuti', price: 8, multiple: true }, { id: 'imboccata', name: 'Dolce condiviso con imboccata dello chef', price: 5, multiple: true }, { id: 'bonus', name: 'Bacio Bonus (utilizzabile una sola volta)', price: 0 }] }
];

export const baci = (n: number) => (n === 0 ? 'Gratis' : `${n} ${n === 1 ? 'bacio' : 'baci'}`);
