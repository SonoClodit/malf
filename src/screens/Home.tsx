import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { DEDICATION, QUOTES, TOGETHER_SINCE_LABEL } from '../data/content';
import { togetherStats } from '../lib/time';
import type { Route } from '../lib/router';
import { PalazzoStage } from './Palazzo';
import type { Zone } from '../scene/Palazzo';

const HUB: { to: Route; emoji: string; title: string; tag: string; text: string }[] = [
  { to: '/album', emoji: '📸', title: 'Malf Album', tag: "6 mesi d'amore", text: 'I nostri ricordi, le foto e i caroselli dei viaggi a Trieste e Brescia.' },
  { to: '/bistro', emoji: '🍽️', title: 'Malf Bistrot', tag: 'Ristorante esclusivo', text: 'Il menù della nostra cena a due, con i piatti del momento.' },
];

const HEARTS = ['❤️', '💖', '✨', '🌟', '💫', '🌹'];

export function Home({ night, onNavigate }: { night: boolean; onNavigate: (to: Route) => void }) {
  const [now, setNow] = useState(() => new Date());
  const [quoteIndex, setQuoteIndex] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const [hearts, setHearts] = useState(false);
  const universeRef = useRef<HTMLElement>(null);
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

  const nextQuote = () => setQuoteIndex((current) => (current + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length);
  const quote = QUOTES[quoteIndex];

  // The rooftop of the palazzo is the Universe itself: tapping it brings the counter into view.
  const onZone = (zone: Zone) => {
    if (zone === 'universe') universeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else onNavigate(zone === 'album' ? '/album' : '/bistro');
  };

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

      <PalazzoStage night={night} onZone={onZone} />

      <section className="card time-card" ref={universeRef}>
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

      <div className="hearts-action">
        <button type="button" className="pill-button wide" onClick={() => setHearts(true)}>♡ Pioggia di cuori per Mary</button>
      </div>
    </div>
  );
}
