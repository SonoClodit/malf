import { useEffect, useState } from 'react';
import { ExternalLink, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { Room } from '../components/FloatingDock';

const START = new Date('2026-03-19');
const STORAGE_KEY = 'malf_universe_user_sites';
type Site = { id: string; title: string; emoji: string; tag: string; url: string; description: string; isDefault?: boolean };
const HUB_LINKS: { room: Room; emoji: string; title: string; tag: string; description: string }[] = [
  { room: 'studio', emoji: '📸', title: 'Malf Album', tag: "6 Mesi d'Amore", description: "I nostri ricordi, le foto e i caroselli dei viaggi a Trieste e Brescia." },
  { room: 'bistro', emoji: '🍽️', title: 'Malf Menu', tag: 'Ristorante Esclusivo', description: 'Il menù della nostra cena a due, con i piatti preferiti e la scelta del momento.' },
  { room: 'building', emoji: '🏙️', title: 'MALF CITY', tag: 'Il Palazzo 3D', description: 'Il palazzo di New York: esplora le stanze, di giorno e di notte.' },
];
const ROMANTIC_QUOTES = [
  { quote: "Amare è guardarsi dentro e scoprire di avere un intero universo da condividere.", sub: "Dedicata a Mary con tutto il mio cuore ❤️" },
  { quote: "Ogni giorno vissuto con te è la mia avventura preferita.", sub: "Dai viaggi a Trieste fino a ogni cena insieme ✨" },
  { quote: "Sei mesi fa non sapevo cosa significasse amare davvero. Poi sei arrivata tu.", sub: "Alfo & Mary • 19 Marzo 2026 💖" },
  { quote: "Prossimo Appuntamento: Serata speciale con il nostro Malf Menu e le tue foto preferite!", sub: "Idea per la nostra prossima serata speciale 🍷" },
  { quote: "Insieme possiamo conquistare qualsiasi cosa e ridere di tutto.", sub: "Sempre più forti di prima 💪❤️" },
  { quote: "Scoprire Trieste e Brescia con te ha reso quelle città i posti più belli del mondo.", sub: "E questo è solo l'inizio dei nostri viaggi insieme 🗺️✨" },
  { quote: "Non importa dove andiamo o cosa mangiamo, basta che ci sia tu dall'altra parte del tavolo.", sub: "Dai cibi più strani alle nostre cene preferite 🍕🍝" },
  { quote: "Con te ho imparato a prendermi cura di un'altra persona senza riserve.", sub: "Sei la mia priorità e il mio posto sicuro 🏡❤️" },
  { quote: "Se potessi tornare indietro a quel giorno di marzo, ti sceglierei di nuovo altre mille volte.", sub: "19 Marzo 2026 • L'inizio della nostra storia 🌹" },
  { quote: "Ogni vostro sorriso nelle foto dell'Album racconta una felicità vera e sincera.", sub: "Malf Album • Custode dei nostri ricordi più belli 📸" },
  { quote: "I momenti difficili ci servono solo a ricordarci quanto siamo imbattibili quando siamo uniti.", sub: "Sempre mano nella mano 🤝❤️" },
  { quote: "Il regalo più bello di questi 6 mesi? Aver scoperto che la felicità ha il tuo nome.", sub: "Per la mia Mary, ogni singolo giorno 💌" },
  { quote: "Sei mesi volati via, ma con la sensazione bellissima di conoscerti da sempre.", sub: "Una vita intera ancora da vivere insieme ⏳✨" },
  { quote: "Hai portato nella mia vita una dolcezza e una serenità che non sapevo neanche di cercare.", sub: "Grazie di esistere Mary 🌸" },
  { quote: "Ogni risata condivisa con te è un ricordo che custodirò per sempre nel mio cuore.", sub: "E quante risate ci siamo fatti in questi mesi! 😂❤️" },
  { quote: "Non sono mai stato così felice di condividere tutto me stesso con un'altra persona.", sub: "Tu e io, la squadra migliore che potessi desiderare 🏆" },
  { quote: "Da quel giorno di marzo ogni tramonto ha un colore diverso, perché lo guardo con te.", sub: "Insieme in ogni piccolo e grande momento 🌅" },
  { quote: "Stasera cosa si mangia? Apriamo il Malf Menu e lasciamoci ispirare!", sub: "Cucinare e mangiare insieme è la nostra arte preferita 👨‍🍳👩‍🍳" },
  { quote: "Sei mesi d'amore, infiniti momenti felici e un futuro intero da scrivere insieme.", sub: "Mary, ti amo con tutto me stesso • Alfo ❤️" },
];
const SHOWER = ['❤️', '💖', '✨', '🌟', '💫', '🌹'];

export function MalfHome({ onOpenRoom }: { onOpenRoom: (room: Room) => void }) {
  const [now, setNow] = useState(new Date());
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [userSites, setUserSites] = useState<Site[]>(() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  });
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showStars, setShowStars] = useState(false);
  const [siteTitle, setSiteTitle] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [siteEmoji, setSiteEmoji] = useState('🌟');
  const [siteTag, setSiteTag] = useState('Speciale');
  const [siteDescription, setSiteDescription] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(userSites)); } catch { /* storage non disponibile */ }
  }, [userSites]);
  useEffect(() => {
    if (!showStars) return;
    const id = window.setTimeout(() => setShowStars(false), 4300);
    return () => window.clearTimeout(id);
  }, [showStars]);

  const days = Math.max(0, Math.floor((now.getTime() - START.getTime()) / 86_400_000));
  let months = (now.getFullYear() - START.getFullYear()) * 12 + now.getMonth() - START.getMonth();
  if (now.getDate() < START.getDate()) months -= 1;
  months = Math.max(1, months);
  const allSites = userSites;
  const nextQuote = () => {
    const offset = 1 + Math.floor(Math.random() * (ROMANTIC_QUOTES.length - 1));
    setQuoteIndex((current) => (current + offset) % ROMANTIC_QUOTES.length);
  };
  const addSite = () => {
    const title = siteTitle.trim();
    let url = siteUrl.trim();
    if (!title || !url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
      url = parsed.toString();
    } catch { return; }
    setUserSites((sites) => [...sites, {
      id: `user_site_${Date.now()}`, title, url, emoji: siteEmoji.trim() || '🌟',
      tag: siteTag.trim() || 'Speciale', description: siteDescription.trim() || "Un altro progetto speciale per la nostra storia d’amore ❤️",
    }]);
    setSiteTitle(''); setSiteUrl(''); setSiteEmoji('🌟'); setSiteTag('Speciale'); setSiteDescription(''); setShowAdd(false);
  };
  const openSite = (site: Site) => {
    window.open(site.url, '_blank', 'noopener,noreferrer');
  };
  const removeSite = () => {
    if (deleteId) setUserSites((sites) => sites.filter((site) => site.id !== deleteId));
    setDeleteId(null);
  };

  return (
    <div className="room-scroll rooftop-room malf-home">
      {showStars && <div className="heart-shower" aria-hidden="true">{Array.from({ length: 38 }, (_, i) => <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.075}s`, fontSize: `${14 + (i % 4) * 5}px` }}>{SHOWER[i % SHOWER.length]}</span>)}</div>}
      <header className="room-heading">
        <span className="eyebrow">MALF · OUR LITTLE UNIVERSE</span>
        <h1>Un mondo <em>nostro.</em></h1>
        <p>Il tempo passa. I momenti restano.</p>
      </header>
      <section className="time-card">
        <span>DAL 19 MARZO 2026</span>
        <strong>{days.toLocaleString('it-IT')}</strong>
        <b>giorni insieme</b>
        <div className="time-meta"><span>{months} mesi</span><span>·</span><span>e ogni giorno è un nuovo ricordo</span></div>
        <div className="origin-milestone"><span>19 MARZO 2026</span><b>Il Nostro Inizio</b><small>Alfo & Mary 💖</small></div>
      </section>

      <section className="rooftop-quote-card">
        <div className="quote-kicker"><Sparkles size={14} /> SORPRESA DEL GIORNO</div>
        <blockquote>“{ROMANTIC_QUOTES[quoteIndex].quote}”</blockquote>
        <p>{ROMANTIC_QUOTES[quoteIndex].sub}</p>
        <button className="quote-next" onClick={nextQuote}>✧ Nuova frase</button>
      </section>

      <section className="hub-section">
        <span className="eyebrow">DOVE ANDIAMO</span>
        <h2>Le nostre stanze <em>✦</em></h2>
        <div className="hub-grid">
          {HUB_LINKS.map((link) => <button className="hub-card" key={link.room} onClick={() => onOpenRoom(link.room)}>
            <span className="hub-emoji" aria-hidden="true">{link.emoji}</span>
            <span className="hub-copy"><b>{link.title}</b><small>{link.tag}</small><span>{link.description}</span></span>
            <span className="hub-arrow" aria-hidden="true">→</span>
          </button>)}
        </div>
      </section>

      <section className="site-section">
        <div className="site-section-heading">
          <div><span className="eyebrow">ALTRI SPAZI</span><h2>I nostri siti speciali <em>✦</em></h2><p>Aggiungi qui i progetti che vuoi tenere a portata di mano.</p></div>
          <button className="site-add-button" onClick={() => setShowAdd(true)}><Plus size={15} /> Aggiungi sito</button>
        </div>
        <div className="site-grid">
          {allSites.length === 0 && <p className="site-empty">Nessun altro spazio per ora. Aggiungine uno quando vuoi.</p>}
          {allSites.map((site) => <article className="site-card" key={site.id}>
            <div className="site-card-top"><span className="site-emoji">{site.emoji}</span>{!site.isDefault && <button className="site-delete" aria-label={`Rimuovi ${site.title}`} onClick={() => setDeleteId(site.id)}><Trash2 size={15} /></button>}</div>
            <h3>{site.title}</h3><span className="site-tag">{site.tag}</span>
            <p>{site.description}</p>
            <div className="site-card-bottom"><small>{site.url.replace(/^https?:\/\//, '')}</small><button onClick={() => openSite(site)}>Apri sito <ExternalLink size={13} /></button></div>
          </article>)}
        </div>
      </section>

      <section className="love-letter">
        <span className="eyebrow">UNA DEDICA · PER MARY</span>
        <h2>Per la mia Mary</h2>
        <p>Amore, da quel giorno di marzo abbiamo riempito il nostro tempo di momenti che porto con me. E dentro di me mi sembra ancora di conoscerti da una vita.</p>
        <p>In questi mesi abbiamo affrontato la vita insieme, con tutte le cose, belle o meno semplici, che ha da offrirci. Abbiamo vissuto momenti stupendi, scoperto insieme Trieste e Brescia e condiviso i cibi più diversi, ma abbiamo affrontato anche i momenti difficili, uscendone ogni volta più forti di prima.</p>
        <p>Sarò sincero: prima di incontrarti non avrei mai pensato di essere in grado di affrontare una relazione, di sapermi prendere cura di un'altra persona o di trovare qualcuno con cui voler condividere tutto. Ma con te è stato diverso fin dal principio.</p>
        <p>Da quel giorno di marzo mi sono ripromesso di esserci per te in un modo totalmente nuovo per me. Con te ho scoperto cosa significa amare nel modo più vero e puro, e ogni giorno voglio continuare a dimostrartelo.</p>
        <strong>Mary, ti amo.</strong>
      </section>
      <div className="bento-grid">
        <article className="bento-card"><span>✦</span><h2>La nostra storia</h2><p>Un piccolo universo fatto di gesti, risate e momenti che diventano casa.</p></article>
        <article className="bento-card"><span>☾</span><h2>La prossima pagina</h2><p>Ogni giorno aggiunge qualcosa alla nostra storia.</p></article>
        <article className="bento-card wide"><span>♡</span><h2>Una promessa semplice</h2><p>Continuare a scegliere i momenti insieme, uno alla volta.</p></article>
      </div>
      <div className="star-shower-action"><button onClick={() => setShowStars(true)}>♡ Pioggia di Stelle & Cuori per Mary!</button></div>

      {showAdd && <div className="site-modal-backdrop" onClick={() => setShowAdd(false)}><section className="site-modal" onClick={(event) => event.stopPropagation()}>
        <div className="site-modal-heading"><div><span className="eyebrow">UN NUOVO CAPITOLO</span><h2>Aggiungi un sito</h2></div><button onClick={() => setShowAdd(false)} aria-label="Chiudi"><X size={18} /></button></div>
        <label>Titolo<input value={siteTitle} onChange={(event) => setSiteTitle(event.target.value)} placeholder="es. Malf Viaggi" /></label>
        <label>Indirizzo web<input type="url" value={siteUrl} onChange={(event) => setSiteUrl(event.target.value)} placeholder="https://..." /></label>
        <div className="site-form-pair"><label>Emoji / icona<input value={siteEmoji} onChange={(event) => setSiteEmoji(event.target.value)} /></label><label>Tag / categoria<input value={siteTag} onChange={(event) => setSiteTag(event.target.value)} /></label></div>
        <label>Breve descrizione<textarea rows={3} value={siteDescription} onChange={(event) => setSiteDescription(event.target.value)} placeholder="Descrivi di cosa si tratta..." /></label>
        <div className="site-modal-actions"><button onClick={() => setShowAdd(false)}>Annulla</button><button onClick={addSite} disabled={!siteTitle.trim() || !siteUrl.trim()}>Salva sito</button></div>
      </section></div>}
      {deleteId && <div className="site-modal-backdrop" onClick={() => setDeleteId(null)}><section className="site-modal site-delete-modal" onClick={(event) => event.stopPropagation()}>
        <span className="eyebrow">GESTIONE SITI</span><h2>Rimuovere il sito?</h2><p>Il collegamento verrà rimosso da questo portale.</p>
        <div className="site-modal-actions"><button onClick={() => setDeleteId(null)}>Annulla</button><button onClick={removeSite}>Rimuovi</button></div>
      </section></div>}
    </div>
  );
}
