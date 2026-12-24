import { useEffect, useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { Page } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { LETTERS, QUOTES, TOGETHER_SINCE_LABEL } from '../data/content';
import { VOUCHERS, voucherLine } from '../data/christmas';
import { navigate } from '../lib/router';
import { useBistro } from '../state/bistro';
import { useChristmas } from '../state/christmas';
import { dayIndex, formatDate, nextMilestones, togetherStats } from '../lib/time';

const inDays = (n: number) => (n === 0 ? 'Oggi' : n === 1 ? 'Domani' : `Tra ${n} giorni`);

// The Rooftop is about the two of them: time together, dates to come, the sentence of the day, the letters.
export function RooftopScreen() {
  const [now, setNow] = useState(() => new Date());
  const [skip, setSkip] = useState(0);
  const [letterId, setLetterId] = useState<string | null>(null);
  // Kept while the sheet slides away, so its text does not vanish before it does.
  const [lastLetter, setLastLetter] = useState(LETTERS[0]);

  useEffect(() => {
    const refresh = () => setNow(new Date());
    const id = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', refresh); };
  }, []);

  const { active } = useChristmas();
  const { orders } = useBistro();
  const left = VOUCHERS.filter((voucher) => !orders.some((order) => order.lines.some((line) => line.name === voucherLine(voucher.title)))).length;
  const { days, span } = togetherStats(now);
  const quote = QUOTES[(dayIndex(now, QUOTES.length) + skip) % QUOTES.length];

  return (
    <Page id="rooftop" title="Rooftop" className="rooftop">
      <section className="counter">
        <strong>{days.toLocaleString('it-IT')}</strong>
        <b>giorni insieme</b>
        <p>{span}, dal {TOGETHER_SINCE_LABEL}</p>
      </section>

      {active && (
        <section>
          <h2>Natale 2026</h2>
          <ul className="rows">
            <li><button type="button" className="row" onClick={() => navigate('/natale')}><span className="row-main"><b>Il tuo regalo</b><span>Riaprilo dall’inizio</span></span><ChevronRight size={18} /></button></li>
            <li><button type="button" className="row" onClick={() => navigate('/natale/buoni')}><span className="row-main"><b>Promesse da riscattare</b><span>{left ? `${left} ancora da usare` : 'Tutte riscattate'}</span></span><ChevronRight size={18} /></button></li>
          </ul>
        </section>
      )}

      <section>
        <h2>Prossime date</h2>
        <ul className="rows">
          {nextMilestones(now).map((item) => (
            <li className="row" key={item.label}>
              <span className="row-main"><b>{item.label}</b><span>{formatDate(item.date)}</span></span>
              <span className="row-end">{inDays(item.inDays)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="quote">
        <h2>{skip === 0 ? 'La frase di oggi' : 'Un’altra frase'}</h2>
        <blockquote aria-live="polite">{quote.quote}</blockquote>
        <p>{quote.sub}</p>
        <button type="button" className="button small" onClick={() => setSkip(skip + 1)}><RefreshCw size={15} /> Un’altra</button>
      </section>

      <section>
        <h2>Lettere</h2>
        <ul className="rows">
          {LETTERS.map((letter) => (
            <li key={letter.id}>
              <button type="button" className="row" onClick={() => { setLastLetter(letter); setLetterId(letter.id); }}>
                <span className="row-main"><b>{letter.title}</b><span>{letter.subtitle}</span></span>
                <ChevronRight size={18} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Sheet open={letterId !== null} onClose={() => setLetterId(null)} title={lastLetter.title}>
        <div className="letter">
          {lastLetter.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <strong>Mary, ti amo.</strong>
        </div>
      </Sheet>
    </Page>
  );
}
