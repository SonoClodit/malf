import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pause, Play, X } from 'lucide-react';
import { ConfirmSheet } from '../components/Sheet';
import { SnowFall } from '../components/SnowFall';
import { CHRISTMAS_DAY, VOUCHERS, voucherLine } from '../data/christmas';
import type { Photo } from '../lib/api';
import { goBack, navigate } from '../lib/router';
import { togetherStats } from '../lib/time';
import { useAlbums } from '../state/albums';
import { useBistro } from '../state/bistro';
import { useChristmas } from '../state/christmas';
import { useSong } from '../state/song';
import { useToast } from '../state/toast';

const STEPS = ['inizio', 'airpods', 'foto', 'lettera', 'buoni'] as const;
type Step = (typeof STEPS)[number];
const EASE = [0.22, 1, 0.36, 1] as const;
const rise = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease: EASE } });

// The gift, one chapter at a time. The URL holds the chapter; going back always returns to where it was opened.
export function ChristmasScreen({ step }: { step?: string }) {
  const { playing, toggle } = useSong();
  const current: Step = STEPS.find((item) => item === step) ?? 'inizio';
  const go = (next: Step) => navigate(`/natale/${next}`, { replace: true });
  return (
    <section className={`natale step-${current}`} aria-label="Il regalo di Natale">
      {current !== 'foto' && <SnowFall />}
      <AnimatePresence mode="wait">
        <motion.div key={current} className="natale-step" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
          {current === 'inizio' && <Opening onNext={() => go('airpods')} />}
          {current === 'airpods' && <AirPods onNext={() => go('foto')} />}
          {current === 'foto' && <Photos onNext={() => go('lettera')} />}
          {current === 'lettera' && <Letter onNext={() => go('buoni')} />}
          {current === 'buoni' && <Vouchers />}
        </motion.div>
      </AnimatePresence>
      <header className="natale-bar">
        <button type="button" className="bar-button" aria-label="Chiudi" onClick={() => goBack('/')}><X size={22} /></button>
        <button type="button" className="bar-button" aria-label={playing ? 'Metti in pausa la canzone' : 'Riproduci la canzone'} onClick={toggle}>{playing ? <Pause size={19} /> : <Play size={19} />}</button>
      </header>
    </section>
  );
}

function Opening({ onNext }: { onNext: () => void }) {
  return (
    <div className="chapter">
      <motion.h1 initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: 0.3, ease: EASE }}>Buon Natale, Mary</motion.h1>
      <motion.p {...rise(1.3)}>Questo pacco è tutto per te.</motion.p>
      <motion.button type="button" className="button primary" onClick={onNext} {...rise(2)}>Guarda cosa c’è dentro</motion.button>
    </div>
  );
}

function AirPods({ onNext }: { onNext: () => void }) {
  const { play } = useSong();
  return (
    <div className="chapter">
      <motion.svg className="airpods" viewBox="0 0 200 170" aria-hidden="true" {...rise(0.1)}>
        {[1, -1].map((side) => (
          <g key={side} transform={`translate(100 0) scale(${side} 1) translate(-100 0)`}>
            <g transform="rotate(9 62 70)">
              <rect x="56" y="58" width="21" height="88" rx="10.5" fill="#E9DDD6" />
              <rect x="56" y="58" width="9" height="88" rx="4.5" fill="#F9F4EA" />
              <ellipse cx="62" cy="52" rx="29" ry="31" fill="#F9F4EA" />
              <ellipse cx="85" cy="49" rx="13" ry="18" fill="#D9C9C6" transform="rotate(-12 85 49)" />
              <ellipse cx="89" cy="48" rx="7" ry="11" fill="#5A3440" transform="rotate(-12 89 48)" />
              <rect x="50" y="34" width="6" height="15" rx="3" fill="#5A3440" transform="rotate(18 53 41)" />
              <rect x="59" y="137" width="15" height="5" rx="2.5" fill="#B9A6A6" />
            </g>
          </g>
        ))}
      </motion.svg>
      <motion.h2 {...rise(0.4)}>Il primo regalo l’hai già aperto</motion.h2>
      <motion.p {...rise(0.8)}>Metti le tue AirPods. Il resto si ascolta con quelle.</motion.p>
      <motion.button type="button" className="button primary" onClick={() => { play(); onNext(); }} {...rise(1.3)}>Le ho messe, fai partire la canzone</motion.button>
      <motion.button type="button" className="quiet" onClick={onNext} {...rise(1.6)}>Continua senza musica</motion.button>
    </div>
  );
}

const MAX_PHOTOS = 24;
const PHOTO_MS = 4200;
const FALLBACK: Photo[] = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'hands'].map((id) => ({ id, data: `/media/${id}.jpeg` }));

function Photos({ onNext }: { onNext: () => void }) {
  const { albums, status } = useAlbums();
  // Chosen once the albums are here, evenly across all of them; later syncs must not restart the story.
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => {
    if (photos || status === 'loading') return;
    const all = albums.flatMap((album) => album.photos);
    const count = Math.min(MAX_PHOTOS, all.length);
    setPhotos(count ? Array.from({ length: count }, (_, i) => all[Math.floor((i * all.length) / count)]) : FALLBACK);
  }, [albums, status, photos]);

  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const last = photos !== null && index >= photos.length;
  const photo = photos?.[index];
  const show = (next: number) => { setReady(false); setIndex(Math.max(0, next)); };

  // The clock of a photo starts when it is on screen, so a slow connection never skips one.
  useEffect(() => {
    if (!ready || last) return;
    const id = window.setTimeout(() => show(index + 1), PHOTO_MS);
    return () => window.clearTimeout(id);
  }, [ready, index, last]);
  useEffect(() => { const next = photos?.[index + 1]; if (next) new Image().src = next.data; }, [photos, index]);

  const { days } = togetherStats(CHRISTMAS_DAY);
  if (last) {
    return (
      <div className="chapter">
        <motion.strong className="big-number" {...rise(0.2)}>{days}</motion.strong>
        <motion.h2 {...rise(0.7)}>giorni insieme fino a qui</motion.h2>
        <motion.p {...rise(1.1)}>E questo è il nostro primo Natale.</motion.p>
        <motion.button type="button" className="button primary" onClick={onNext} {...rise(1.8)}>C’è una lettera per te</motion.button>
      </div>
    );
  }
  return (
    <div className="story">
      <AnimatePresence>
        {photo && (
          <motion.div key={photo.id} className="story-photo" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
            <img className="story-back" src={photo.data} alt="" />
            <motion.img
              className="story-front"
              src={photo.data}
              alt={photo.caption || 'Una nostra foto'}
              onLoad={() => setReady(true)}
              onError={() => show(index + 1)}
              initial={{ scale: index % 2 ? 1.07 : 1 }}
              animate={{ scale: index % 2 ? 1 : 1.07 }}
              transition={{ duration: PHOTO_MS / 1000 + 1.2, ease: 'linear' }}
            />
            {photo.caption && <p>{photo.caption}</p>}
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" className="story-tap left" aria-label="Foto precedente" onClick={() => show(index - 1)} disabled={index === 0} />
      <button type="button" className="story-tap right" aria-label="Foto successiva" onClick={() => show(index + 1)} />
      <div className="story-progress" aria-hidden="true">{photos?.map((item, i) => <span key={`${item.id}-${i}`} className={i < index ? 'done' : i === index && ready ? 'now' : ''} />)}</div>
    </div>
  );
}

function Letter({ onNext }: { onNext: () => void }) {
  const { letter } = useChristmas();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className="chapter">
        <motion.button type="button" className="envelope" aria-label="Apri la lettera" onClick={() => setOpen(true)} initial={{ opacity: 0, y: 40, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ duration: 1, ease: EASE }} whileTap={{ scale: 0.97 }}>
          <span className="flap" /><span className="to">Per Mary</span><span className="seal">A</span>
        </motion.button>
        <motion.p {...rise(0.9)}>Tocca la busta per aprirla.</motion.p>
      </div>
    );
  }
  return (
    <div className="reading">
      <motion.article className="paper" initial={{ opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: EASE }}>
        {letter.split(/\n{2,}/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
      </motion.article>
      <motion.button type="button" className="button primary" onClick={onNext} {...rise(1)}>C’è ancora qualcosa nel pacco</motion.button>
    </div>
  );
}

function Vouchers() {
  const { orders, ordersStatus, redeem } = useBistro();
  const { preview } = useChristmas();
  const toast = useToast();
  const [asking, setAsking] = useState<(typeof VOUCHERS)[number] | null>(null);
  const [chosen, setChosen] = useState(VOUCHERS[0]);
  const [sending, setSending] = useState('');
  const used = useMemo(() => new Map(orders.flatMap((order) => order.lines.map((line) => [line.name, order.status] as const))), [orders]);

  const use = async () => {
    if (preview) { toast('È solo un’anteprima: il buono resta intatto.'); return; }
    setSending(chosen.id);
    if (await redeem(voucherLine(chosen.title))) toast('Buono riscattato 💋 Alfo lo sa già.');
    setSending('');
  };

  return (
    <div className="reading">
      <motion.h2 {...rise(0.1)}>Promesse da riscattare</motion.h2>
      <motion.p {...rise(0.3)}>Ognuna vale una volta, quando vuoi tu. Le ritrovi sempre sul Rooftop.</motion.p>
      <div className="vouchers">
        {VOUCHERS.map((voucher, i) => {
          const status = used.get(voucherLine(voucher.title));
          return (
            <motion.article key={voucher.id} className={status ? 'voucher used' : 'voucher'} {...rise(0.45 + i * 0.09)}>
              <div><h3>{voucher.title}</h3><p>{voucher.text}</p></div>
              {status
                ? <span className="voucher-state"><Check size={16} />{status === 'servito' ? 'Goduto' : 'Riscattato'}</span>
                : <button type="button" disabled={(ordersStatus !== 'ready' && !preview) || sending !== ''} aria-label={`Usa: ${voucher.title}`} onClick={() => { setChosen(voucher); setAsking(voucher); }}>{sending === voucher.id ? '…' : 'Usa'}</button>}
            </motion.article>
          );
        })}
      </div>
      <motion.button type="button" className="button" onClick={() => goBack('/')} {...rise(1.2)}>Torna al palazzo</motion.button>
      <ConfirmSheet open={asking !== null} onClose={() => setAsking(null)} title={chosen.title} text="Vuoi usarlo adesso? Vale una volta sola." action="Usa il buono" onConfirm={() => void use()} />
    </div>
  );
}
