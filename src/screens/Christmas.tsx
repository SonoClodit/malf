import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronsDown, ChevronsUp, MoveHorizontal, Pause, Play, X } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ConfirmSheet } from '../components/Sheet';
import { SnowFall } from '../components/SnowFall';
import { VOUCHERS, voucherLine } from '../data/christmas';
import { goBack, navigate } from '../lib/router';
import { closeSounds, wakeSounds } from '../lib/sfx';
import type { Gesture, Phase } from '../scene/AirPods';
import { Cinema } from './Cinema';
import { useBistro } from '../state/bistro';
import { useChristmas } from '../state/christmas';
import { useSong } from '../state/song';
import { useFilm } from '../state/film';
import { useToast } from '../state/toast';

const STEPS = ['inizio', 'airpods', 'cinema', 'lettera', 'buoni'] as const;
type Step = (typeof STEPS)[number];
const EASE = [0.22, 1, 0.36, 1] as const;
const rise = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease: EASE } });

// The gift, one chapter at a time. The URL holds the chapter; going back always returns to where it was opened.
export function ChristmasScreen({ room, step }: { room: string; step?: string }) {
  const { playing, play, toggle } = useSong();
  const current: Step = STEPS.find((item) => item === step) ?? 'inizio';
  const film = useFilm(room, current === 'cinema'); // on its way since the first page
  // Past the film, the palazzo gets its cinema.
  const { started, cinema, update } = useChristmas();
  const over = current === 'lettera' || current === 'buoni';
  useEffect(() => { if (over && started && !cinema) void update({ cinema: true }); }, [over, started, cinema, update]);
  const go = (next: Step) => navigate(`/natale/${next}`, { replace: true });
  return (
    <section className={`natale step-${current}`} aria-label="Il regalo di Natale">
      {current !== 'cinema' && <SnowFall />}
      <AnimatePresence mode="wait">
        <motion.div key={current} className="natale-step" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
          {current === 'inizio' && <Opening onNext={() => go('airpods')} />}
          {current === 'cinema' && <Cinema film={film} onNext={() => { play(); go('lettera'); }} />}
          {current === 'lettera' && <Letter onNext={() => go('buoni')} />}
          {current === 'buoni' && <Vouchers />}
        </motion.div>
      </AnimatePresence>
      {/* Behind the first page the parcel is already being prepared, so it is there at the tap. */}
      <AnimatePresence>
        {(current === 'inizio' || current === 'airpods') && (
          <motion.div key="airpods" className={current === 'airpods' ? 'natale-step kept' : 'natale-step kept away'} inert={current !== 'airpods'} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
            <AirPods live={current === 'airpods'} onNext={() => go('cinema')} />
          </motion.div>
        )}
      </AnimatePresence>
      <header className="natale-bar">
        <button type="button" className="bar-button" aria-label="Chiudi" onClick={() => goBack('/')}><X size={22} /></button>
        {current !== 'cinema' && <button type="button" className="bar-button" aria-label={playing ? 'Metti in pausa la canzone' : 'Riproduci la canzone'} onClick={toggle}>{playing ? <Pause size={19} /> : <Play size={19} />}</button>}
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

const AirPodsScene = lazy(() => import('../scene/AirPods'));

const GIFT_STEPS = {
  ribbon: { title: 'C’è un pacchetto per te', text: 'Tira il fiocco per slegarlo.', icon: ChevronsDown, action: 'Slega il fiocco' },
  paper: { title: 'Adesso strappa la carta', text: 'Scorri sul pacco con il dito.', icon: MoveHorizontal, action: 'Strappa la carta' },
  case: { title: 'Queste le riconosci', text: 'Scorri verso l’alto per aprire la custodia.', icon: ChevronsUp, action: 'Apri la custodia' },
};

function AirPods({ live, onNext }: { live: boolean; onNext: () => void }) {
  const { playing, toggle } = useSong();
  const [phase, setPhase] = useState<Phase>('ribbon');
  const [flat, setFlat] = useState(false);
  const [shown, setShown] = useState(false);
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
  // The song waits for the film.
  const wear = () => {
    closeSounds();
    if (playing) toggle();
    if (flat) onNext(); else setPhase('worn');
  };

  const step = phase === 'buds' || phase === 'worn' ? null : GIFT_STEPS[phase];
  return (
    <div className="unbox">
      <div className={`unbox-stage at-${phase} ${shown ? 'shown' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <ErrorBoundary fallback={<OnFail run={() => { setFlat(true); setPhase('buds'); }} />}>
          <Suspense fallback={null}><AirPodsScene live={live} onShown={() => setShown(true)} phase={phase} onPhase={setPhase} gesture={gesture} onWorn={onNext} /></Suspense>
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
              <button type="button" className="button primary" disabled={phase === 'worn'} onClick={wear}>Le ho messe</button>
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
