import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DEDICATION, QUOTES, TOGETHER_SINCE_LABEL } from '../data/content';
import { togetherStats } from '../lib/time';
import type { Route } from '../lib/router';
import { readJsonStorage, STORAGE, writeStorage } from '../lib/storage';
import { Sheet } from '../components/Sheet';

type UserSite = { id: string; title: string; url: string; emoji: string; tag: string; description: string };
const emptySite = { title: '', url: '', emoji: '🌟', tag: 'Speciale', description: '' };

const HUB: { to: Route; emoji: string; title: string; tag: string; text: string }[] = [
  { to: '/album', emoji: '📸', title: 'Malf Album', tag: "6 mesi d'amore", text: 'I nostri ricordi, le foto e i caroselli dei viaggi a Trieste e Brescia.' },
  { to: '/bistro', emoji: '🍽️', title: 'Malf Bistrot', tag: 'Ristorante esclusivo', text: 'Il menù della nostra cena a due, con i piatti del momento.' },
  { to: '/palazzo', emoji: '🏙️', title: 'MALF CITY', tag: 'Il palazzo 3D', text: 'Il palazzo di New York: esplora le stanze, di giorno e di notte.' },
];

const HEARTS = ['❤️', '💖', '✨', '🌟', '💫', '🌹'];

export function Home({ onNavigate }: { onNavigate: (to: Route) => void }) {
  const [now, setNow] = useState(() => new Date());
  const [quoteIndex, setQuoteIndex] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const [hearts, setHearts] = useState(false);
  const { days, months } = useMemo(() => togetherStats(now), [now]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!hearts) return;
    const id = window.setTimeout(() => setHearts(false), 4300);
    return () => window.clearTimeout(id);
  }, [hearts]);

  const [sites, setSites] = useState<UserSite[]>(() => readJsonStorage<UserSite[]>(STORAGE.userSites, []));
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptySite);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const saveSites = (next: UserSite[]) => { setSites(next); writeStorage(STORAGE.userSites, next); };
  const addSite = () => {
    let url = form.url.trim();
    if (!form.title.trim() || !url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
      saveSites([...sites, { id: `site_${Date.now()}`, title: form.title.trim(), url: parsed.toString(), emoji: form.emoji.trim() || '🌟', tag: form.tag.trim() || 'Speciale', description: form.description.trim() || 'Un altro progetto speciale per la nostra storia ❤️' }]);
    } catch { return; }
    setForm(emptySite);
    setAdding(false);
  };

  const nextQuote = () => setQuoteIndex((current) => (current + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length);
  const quote = QUOTES[quoteIndex];

  return (
    <div className="screen-inner home">
      {hearts && (
        <div className="heart-shower" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.075}s`, fontSize: `${14 + (i % 4) * 5}px` }}>{HEARTS[i % HEARTS.length]}</span>
          ))}
        </div>
      )}

      <header className="hero">
        <span className="eyebrow">Malf · our little universe</span>
        <h1>Un mondo <em>nostro.</em></h1>
        <p>Il tempo passa. I momenti restano.</p>
      </header>

      <section className="card time-card">
        <span className="eyebrow">Dal {TOGETHER_SINCE_LABEL}</span>
        <strong className="time-count">{days.toLocaleString('it-IT')}</strong>
        <b>giorni insieme</b>
        <div className="time-meta"><span>{months} mesi</span><span aria-hidden="true">·</span><span>ogni giorno è un nuovo ricordo</span></div>
      </section>

      <section className="card quote-card" aria-live="polite">
        <div className="eyebrow"><Sparkles size={13} /> Sorpresa del giorno</div>
        <blockquote>“{quote.quote}”</blockquote>
        <p>{quote.sub}</p>
        <button type="button" className="pill-button" onClick={nextQuote}>✧ Nuova frase</button>
      </section>

      <section className="hub" aria-label="Dove andiamo">
        <span className="eyebrow">Dove andiamo</span>
        <h2>Le nostre stanze <em>✦</em></h2>
        {HUB.map((item) => (
          <button key={item.to} type="button" className="hub-card" onClick={() => onNavigate(item.to)}>
            <span className="hub-emoji" aria-hidden="true">{item.emoji}</span>
            <span className="hub-copy"><b>{item.title}</b><small>{item.tag}</small><span>{item.text}</span></span>
            <span className="hub-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </section>

      <section className="card dedication">
        <span className="eyebrow">Una dedica · per Mary</span>
        <h2>Per la mia Mary</h2>
        {DEDICATION.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
        <strong>Mary, ti amo.</strong>
      </section>

      <section className="hub" aria-label="Altri spazi">
        <div className="sites-heading">
          <div><span className="eyebrow">Altri spazi</span><h2>I nostri siti speciali <em>✦</em></h2></div>
          <button type="button" className="pill-button small" onClick={() => setAdding(true)}><Plus size={14} /> Aggiungi sito</button>
        </div>
        {sites.length === 0 && <p className="empty-line">Nessun altro spazio per ora.</p>}
        {sites.map((site) => (
          <article className="card site" key={site.id}>
            <div className="site-top"><span className="hub-emoji" aria-hidden="true">{site.emoji}</span><button type="button" className="icon-button danger" aria-label={`Rimuovi ${site.title}`} onClick={() => setRemoveId(site.id)}><Trash2 size={14} /></button></div>
            <h3>{site.title}</h3>
            <span className="eyebrow">{site.tag}</span>
            <p>{site.description}</p>
            <div className="site-bottom"><small>{site.url.replace(/^https?:\/\//, '')}</small><button type="button" className="pill-button small" onClick={() => window.open(site.url, '_blank', 'noopener,noreferrer')}>Apri <ExternalLink size={13} /></button></div>
          </article>
        ))}
      </section>

      <Sheet open={adding} onClose={() => setAdding(false)} label="Aggiungi un sito">
        <span className="eyebrow">Un nuovo capitolo</span>
        <h2>Aggiungi un sito</h2>
        <div className="form-stack">
          <input aria-label="Titolo" placeholder="Titolo, es. Malf Viaggi" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input aria-label="Indirizzo web" placeholder="https://…" inputMode="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <div className="form-row"><input aria-label="Emoji" value={form.emoji} maxLength={4} onChange={(e) => setForm({ ...form, emoji: e.target.value })} /><input aria-label="Tag" value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} /></div>
          <textarea aria-label="Descrizione" rows={3} placeholder="Di cosa si tratta" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="sheet-actions">
          <button type="button" className="pill-button" onClick={() => setAdding(false)}>Annulla</button>
          <button type="button" className="pill-button gold" disabled={!form.title.trim() || !form.url.trim()} onClick={addSite}>Salva sito</button>
        </div>
      </Sheet>

      <Sheet open={removeId !== null} onClose={() => setRemoveId(null)} label="Rimuovi sito">
        <span className="eyebrow">Gestione siti</span>
        <h2>Rimuovere il sito?</h2>
        <p>Il collegamento verrà tolto da questa home.</p>
        <div className="sheet-actions">
          <button type="button" className="pill-button" onClick={() => setRemoveId(null)}>Annulla</button>
          <button type="button" className="pill-button danger" onClick={() => { saveSites(sites.filter((s) => s.id !== removeId)); setRemoveId(null); }}>Rimuovi</button>
        </div>
      </Sheet>

      <div className="hearts-action">
        <button type="button" className="pill-button wide" onClick={() => setHearts(true)}>♡ Pioggia di cuori per Mary</button>
      </div>
    </div>
  );
}
