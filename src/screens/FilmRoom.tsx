import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clapperboard, X } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { coverOf, filmById, FILMS, KINDS } from '../data/films';
import { goBack, navigate } from '../lib/router';
import { readJson, writeStorage } from '../lib/storage';

const RoomScene = lazy(() => import('../scene/Room'));

const LAST = 'malf_cinema_film';
const CARD = 76; // one cover of the strip with its gap, in pixels: the same as in .films
const SETTLE_MS = 160;
let walked = false; // the walk to the bed happens once, not every time
const nothing = () => undefined;
const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));

// The cinema: the bedroom, with the covers on the projector. Choosing one (/cinema/:film) dresses the room as that film.
export function FilmRoom({ filmId }: { filmId?: string }) {
  const chosen = filmById(filmId);
  const [index, setIndex] = useState(() => Math.max(0, FILMS.indexOf(chosen ?? filmById(readJson(LAST, '')) ?? FILMS[0])));
  const [shown, setShown] = useState(index); // the strip runs, the wall follows when it stops
  const [entering, setEntering] = useState(() => !walked && !chosen);
  const [looked, setLooked] = useState(false);
  const gaze = useRef({ x: 0, y: 0 });
  const from = useRef({ id: -1, x: 0, y: 0, gx: 0, gy: 0 });

  const film = chosen ?? FILMS[shown];
  const title = useMemo(() => ({ ...film, cover: coverOf(film.id) }), [film]);
  useEffect(() => { walked = true; }, []);
  useEffect(() => { if (filmId && !chosen) navigate('/cinema', { replace: true }); }, [filmId, chosen]);
  useEffect(() => { gaze.current = { x: 0, y: 0 }; if (chosen) writeStorage(LAST, chosen.id); }, [chosen]);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(index), SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  const seated = useCallback(() => setEntering(false), []);

  const down = (event: ReactPointerEvent) => {
    if (!chosen || from.current.id !== -1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    from.current = { id: event.pointerId, x: event.clientX, y: event.clientY, gx: gaze.current.x, gy: gaze.current.y };
  };
  const move = (event: ReactPointerEvent) => {
    const start = from.current;
    if (event.pointerId !== start.id) return;
    gaze.current.x = limit(start.gx + (event.clientX - start.x) * 0.0036, 0.95);
    gaze.current.y = limit(start.gy + (event.clientY - start.y) * 0.0026, 0.42);
    if (Math.abs(event.clientX - start.x) > 40) setLooked(true);
  };
  const up = (event: ReactPointerEvent) => { if (event.pointerId === from.current.id) from.current.id = -1; };

  return (
    <section className="cinema film-room" aria-label="Il cinema">
      <div className="film-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <ErrorBoundary fallback={<div className="chapter"><h2>La stanza non si apre</h2><p>Chiudi e riapri l’app, poi riprova.</p></div>}>
          <Suspense fallback={null}>
            <RoomScene phase={chosen ? 'theme' : entering ? 'enter' : 'browse'} title={title} gaze={gaze} quick large={false} video={null} photos={null} onSeated={seated} onEnd={nothing} />
          </Suspense>
        </ErrorBoundary>
      </div>
      <AnimatePresence>
        {!chosen && !entering && (
          <motion.div key="choose" className="film-choose" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.35 }}>
            <Chooser index={index} onIndex={setIndex} />
            <button type="button" className="button primary" onClick={() => navigate(`/cinema/${FILMS[index].id}`, { replace: true })}>Scegli questo film</button>
          </motion.div>
        )}
        {chosen && (
          <motion.div key="room" className="film-now" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: 1.6 }}>
            {!looked && <p>Trascina per guardarti intorno</p>}
            <div><h2>{chosen.title}</h2><button type="button" className="button small" onClick={() => navigate('/cinema', { replace: true })}><Clapperboard size={17} />Cambia</button></div>
          </motion.div>
        )}
      </AnimatePresence>
      <header className="natale-bar"><button type="button" className="bar-button" aria-label="Esci dal cinema" onClick={() => goBack('/')}><X size={22} /></button></header>
    </section>
  );
}

function Chooser({ index, onIndex }: { index: number; onIndex: (index: number) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const kinds = useRef<HTMLDivElement>(null);
  const film = FILMS[index];
  const go = (to: number, behavior: ScrollBehavior = 'smooth') => strip.current?.scrollTo({ left: to * CARD, behavior });
  useEffect(() => { go(index, 'instant'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const bar = kinds.current; const on = bar?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (bar && on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }, [film.kind]);
  return (
    <>
      <div className="film-kinds" ref={kinds}>
        {KINDS.map((kind) => <button key={kind} type="button" aria-pressed={kind === film.kind} onClick={() => go(FILMS.findIndex((item) => item.kind === kind))}>{kind}</button>)}
      </div>
      <div className="films" ref={strip} onScroll={(event) => { const at = Math.min(FILMS.length - 1, Math.max(0, Math.round(event.currentTarget.scrollLeft / CARD))); if (at !== index) onIndex(at); }}>
        {FILMS.map((item, i) => <Cover key={item.id} id={item.id} title={item.title} on={i === index} onTap={() => go(i)} />)}
      </div>
      <p className="film-title" aria-live="polite"><b>{film.title}</b> <span>{film.year}</span></p>
    </>
  );
}

function Cover({ id, title, on, onTap }: { id: string; title: string; on: boolean; onTap: () => void }) {
  const [missing, setMissing] = useState(false);
  return (
    <button type="button" className={on ? 'film-card on' : 'film-card'} aria-label={title} aria-pressed={on} onClick={onTap}>
      {missing ? <span>{title}</span> : <img src={coverOf(id)} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setMissing(true)} />}
    </button>
  );
}
