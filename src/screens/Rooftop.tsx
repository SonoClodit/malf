import { useEffect, useMemo, useState } from 'react';
import { Heart, RefreshCw } from 'lucide-react';
import { DEDICATION, QUOTES, TOGETHER_SINCE_LABEL } from '../data/content';
import { togetherStats } from '../lib/time';
import { glowFollow } from '../lib/glow';
import { Stagger } from '../components/Stagger';
import { MalfLogo } from '../components/MalfLogo';

const HEARTS = ['❤️', '💖', '✨', '🌟', '💫', '🌹'];

// The Rooftop is the Universe: the counter, the quotes, the dedication and the way to the rooms.
export function RooftopScreen() {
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

  const nextQuote = () => setQuoteIndex((current) => (current + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length);
  const quote = QUOTES[quoteIndex];

  return (
    <>
      {hearts && (
        <div className="heart-shower" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 12) * 0.075}s`, fontSize: `${14 + (i % 4) * 5}px` }}>{HEARTS[i % HEARTS.length]}</span>
          ))}
        </div>
      )}
      <Stagger className="screen-inner rooftop rooftop-soft">
        <header className="hero">
          <MalfLogo variant="full" className="rooftop-logo" title="MALF" />
          <span className="eyebrow">Malf · our little universe</span>
          <h1>Il tetto, <em>il nostro mondo.</em></h1>
          <p>Il tempo passa. I momenti restano.</p>
        </header>

        <section className="card glow time-card" onPointerMove={glowFollow}>
          <span className="eyebrow">Dal {TOGETHER_SINCE_LABEL}</span>
          <strong className="time-count">{days.toLocaleString('it-IT')}</strong>
          <b>giorni insieme</b>
          <div className="time-meta"><span>{months} mesi</span><span aria-hidden="true">·</span><span>ogni giorno è un nuovo ricordo</span></div>
        </section>

        <section className="card glow quote-card" aria-live="polite" onPointerMove={glowFollow}>
          <span className="eyebrow">Sorpresa del giorno</span>
          <blockquote>“{quote.quote}”</blockquote>
          <p>{quote.sub}</p>
          <button type="button" className="pill-button small" onClick={nextQuote}><RefreshCw size={14} aria-hidden="true" /> Nuova frase</button>
        </section>

        <section className="card glow dedication" onPointerMove={glowFollow}>
          <span className="eyebrow">Una dedica · per Mary</span>
          <h2>Per la mia Mary</h2>
          {DEDICATION.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          <strong>Mary, ti amo.</strong>
        </section>

        <div className="hearts-action">
          <button type="button" className="pill-button" onClick={() => setHearts(true)}><Heart size={14} aria-hidden="true" /> Pioggia di cuori</button>
        </div>
      </Stagger>
    </>
  );
}
