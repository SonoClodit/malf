import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronsDown, ChevronsUp, MoveHorizontal, Pause, Play, X } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ConfirmSheet } from '../components/Sheet';
import { SnowFall } from '../components/SnowFall';
import { CHRISTMAS_DAY, VOUCHERS, voucherLine } from '../data/christmas';
import type { Photo } from '../lib/api';
import { goBack, navigate } from '../lib/router';
import { closeSounds, wakeSounds } from '../lib/sfx';
import { togetherStats } from '../lib/time';
import type { Gesture, Phase } from '../scene/AirPods';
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
  useEffect(() => { loadAirPods().catch(() => undefined); }, []);
  return (
    <div className="chapter">
      <motion.h1 initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: 0.3, ease: EASE }}>Buon Natale, Mary</motion.h1>
      <motion.p {...rise(1.3)}>Questo pacco è tutto per te.</motion.p>
      <motion.button type="button" className="button primary" onClick={onNext} {...rise(2)}>Guarda cosa c’è dentro</motion.button>
    </div>
  );
}

// The 3D engine loads apart; the first chapter fetches it while its words appear.
const loadAirPods = () => import('../scene/AirPods');
const AirPodsScene = lazy(loadAirPods);

const GIFT_STEPS = {
  ribbon: { title: 'C’è un pacchetto per te', text: 'Tira il fiocco per slegarlo.', icon: ChevronsDown, action: 'Slega il fiocco' },
  paper: { title: 'Adesso strappa la carta', text: 'Scorri sul pacco con il dito.', icon: MoveHorizontal, action: 'Strappa la carta' },
  case: { title: 'Queste le riconosci', text: 'Scorri verso l’alto per aprire la custodia.', icon: ChevronsUp, action: 'Apri la custodia' },
};

function AirPods({ onNext }: { onNext: () => void }) {
  const { play } = useSong();
  const [phase, setPhase] = useState<Phase>('ribbon');
  const [flat, setFlat] = useState(false);
  const gesture = useRef<Gesture>({ active: false, dx: 0, dy: 0, started: 0, auto: false });
  const from = useRef({ id: -1, x: 0, y: 0 });
  const taps = useRef(0);
  useEffect(() => { taps.current = 0; }, [phase]);
  useEffect(() => closeSounds, []);

  const down = (event: ReactPointerEvent) => {
    if (from.current.id !== -1) return;
    wakeSounds();
    event.currentTarget.setPointerCapture(event.pointerId);
    from.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    Object.assign(gesture.current, { active: true, dx: 0, dy: 0, started: gesture.current.started + 1 });
  };
  const move = (event: ReactPointerEvent) => {
    if (event.pointerId !== from.current.id) return;
    gesture.current.dx = event.clientX - from.current.x;
    gesture.current.dy = event.clientY - from.current.y;
  };
  const up = (event: ReactPointerEvent) => {
    if (event.pointerId !== from.current.id) return;
    from.current.id = -1;
    gesture.current.active = false;
    // Whoever only taps is not left behind: the third tap does the gesture.
    if (Math.hypot(gesture.current.dx, gesture.current.dy) < 8 && (taps.current += 1) >= 3) gesture.current.auto = true;
  };
  const wear = (music: boolean) => {
    closeSounds();
    if (music) play();
    if (flat) onNext(); else setPhase('worn');
  };

  const step = phase === 'buds' || phase === 'worn' ? null : GIFT_STEPS[phase];
  return (
    <div className="unbox">
      <div className={`unbox-stage at-${phase}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <ErrorBoundary fallback={<OnFail run={() => { setFlat(true); setPhase('buds'); }} />}>
          <Suspense fallback={null}><AirPodsScene phase={phase} onPhase={setPhase} gesture={gesture} onWorn={onNext} /></Suspense>
        </ErrorBoundary>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={phase === 'worn' ? 'buds' : phase} className="unbox-words" initial={{ opacity: 0, y: 14 }} animate={{ opacity: phase === 'worn' ? 0 : 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4, ease: EASE, delay: phase === 'buds' ? 0.9 : 0.1 }}>
          {step ? (
            <>
              <h2>{step.title}</h2>
              <p>{step.text}</p>
              <span className={`swipe-hint at-${phase}`} aria-hidden="true"><step.icon size={26} strokeWidth={1.6} /></span>
              <button type="button" className="sr-only" onClick={() => { gesture.current.auto = true; }}>{step.action}</button>
            </>
          ) : (
            <>
              <h2>Il primo regalo l’hai già aperto</h2>
              <p>Ora indossa le tue AirPods. Il resto si ascolta con quelle.</p>
              <button type="button" className="button primary" disabled={phase === 'worn'} onClick={() => wear(true)}>Le ho messe, fai partire la canzone</button>
              <button type="button" className="quiet" disabled={phase === 'worn'} onClick={() => wear(false)}>Continua senza musica</button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// Without 3D the chapter goes straight to its words.
function OnFail({ run }: { run: () => void }) {
  useEffect(run, []);
  return null;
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
