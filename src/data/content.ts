import type { Album } from '../lib/api';

export const TOGETHER_SINCE_LABEL = '19 marzo 2026';

export const QUOTES: { quote: string; sub: string }[] = [
 { quote: 'Amare è guardarsi dentro e scoprire di avere un intero universo da condividere.', sub: 'Dedicata a Mary con tutto il mio cuore' },
 { quote: 'Ogni giorno vissuto con te è la mia avventura preferita.', sub: 'Dai viaggi a Trieste fino a ogni cena insieme' },
 { quote: 'Sei mesi fa non sapevo cosa significasse amare davvero. Poi sei arrivata tu.', sub: 'Alfo & Mary • 19 Marzo 2026' },
 { quote: 'Prossimo Appuntamento: Serata speciale con il menù del Bistrot e le tue foto preferite!', sub: 'Idea per la nostra prossima serata speciale' },
 { quote: 'Insieme possiamo conquistare qualsiasi cosa e ridere di tutto.', sub: 'Sempre più forti di prima' },
 { quote: 'Scoprire Trieste e Brescia con te ha reso quelle città i posti più belli del mondo.', sub: "E questo è solo l'inizio dei nostri viaggi insieme" },
 { quote: "Non importa dove andiamo o cosa mangiamo, basta che ci sia tu dall'altra parte del tavolo.", sub: 'Dai cibi più strani alle nostre cene preferite' },
 { quote: 'Con te ho imparato a prendermi cura di un’altra persona senza riserve.', sub: 'Sei la mia priorità e il mio posto sicuro' },
 { quote: 'Se potessi tornare indietro a quel giorno di marzo, ti sceglierei di nuovo altre mille volte.', sub: "19 Marzo 2026 • L'inizio della nostra storia" },
 { quote: 'Ogni vostro sorriso nelle foto dell’Album racconta una felicità vera e sincera.', sub: 'Lo Studio • Custode dei nostri ricordi più belli' },
 { quote: 'I momenti difficili ci servono solo a ricordarci quanto siamo imbattibili quando siamo uniti.', sub: 'Sempre mano nella mano' },
 { quote: 'Il regalo più bello di questi 6 mesi? Aver scoperto che la felicità ha il tuo nome.', sub: 'Per la mia Mary, ogni singolo giorno' },
 { quote: 'Sei mesi volati via, ma con la sensazione bellissima di conoscerti da sempre.', sub: 'Una vita intera ancora da vivere insieme ⏳' },
 { quote: 'Hai portato nella mia vita una dolcezza e una serenità che non sapevo neanche di cercare.', sub: 'Grazie di esistere Mary' },
 { quote: 'Ogni risata condivisa con te è un ricordo che custodirò per sempre nel mio cuore.', sub: 'E quante risate ci siamo fatti in questi mesi!' },
 { quote: 'Non sono mai stato così felice di condividere tutto me stesso con un’altra persona.', sub: 'Tu e io, la squadra migliore che potessi desiderare' },
 { quote: 'Da quel giorno di marzo ogni tramonto ha un colore diverso, perché lo guardo con te.', sub: 'Insieme in ogni piccolo e grande momento' },
 { quote: 'Stasera cosa si mangia? Apriamo il menù del Bistrot e lasciamoci ispirare!', sub: 'Cucinare e mangiare insieme è la nostra arte preferita' },
 { quote: "Sei mesi d'amore, infiniti momenti felici e un futuro intero da scrivere insieme.", sub: 'Mary, ti amo con tutto me stesso • Alfo' },
];

export const DEDICATION: string[] = [
  'Amore, da quel giorno di marzo abbiamo riempito il nostro tempo di momenti che porto con me. E dentro di me mi sembra ancora di conoscerti da una vita.',
  'In questi mesi abbiamo affrontato la vita insieme, con tutte le cose, belle o meno semplici, che ha da offrirci. Abbiamo vissuto momenti stupendi, scoperto insieme Trieste e Brescia e condiviso i cibi più diversi, ma abbiamo affrontato anche i momenti difficili, uscendone ogni volta più forti di prima.',
  'Sarò sincero: prima di incontrarti non avrei mai pensato di essere in grado di affrontare una relazione, di sapermi prendere cura di un’altra persona o di trovare qualcuno con cui voler condividere tutto. Ma con te è stato diverso fin dal principio.',
  'Da quel giorno di marzo mi sono ripromesso di esserci per te in un modo totalmente nuovo per me. Con te ho scoperto cosa significa amare nel modo più vero e puro, e ogni giorno voglio continuare a dimostrartelo.',
];

export const ALBUM_LETTER: string[] = [
  'Amore, oggi sono ufficialmente 6 mesi che stiamo insieme. È la metà di un anno, anche se dentro di me mi sembra di conoscerti da una vita.',
  'In questi mesi abbiamo affrontato la vita insieme, con tutte le cose, belle o meno semplici, che ha da offrirci. Abbiamo vissuto momenti stupendi, scoperto insieme Trieste e Brescia e condiviso i cibi più diversi, ma abbiamo affrontato anche i momenti difficili, uscendone ogni volta più forti di prima.',
  'Sarò sincero: sei mesi fa non avrei mai pensato di essere in grado di affrontare una relazione, di sapermi prendere cura di un’altra persona o di trovare qualcuno con cui voler condividere tutto. Ma con te è stato diverso fin dal principio.',
  'Da quel giorno di marzo mi sono ripromesso di esserci per te in un modo totalmente nuovo per me. Con te ho scoperto cosa significa amare nel modo più vero e puro, e ogni giorno voglio continuare a dimostrartelo.',
];

export const LETTERS = [
  { id: 'dedica', title: 'Per la mia Mary', subtitle: 'Una dedica', body: DEDICATION },
  { id: 'sei-mesi', title: 'I primi sei mesi', subtitle: '19 settembre 2026', body: ALBUM_LETTER },
];

// Photos shipped with the app: a read-only album in the Studio, never written to the cloud.
export const BUILT_IN_ALBUM: Album = {
  id: 'noi-due',
  title: 'Noi due',
  photos: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'hands'].map((id) => ({ id, data: `/media/${id}.jpeg`, thumb: `/media/thumb/${id}.jpeg` })),
};

export const song = { videoId: '5ptdEemGjrQ', title: 'La nostra canzone' };
