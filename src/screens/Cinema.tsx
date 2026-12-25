import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Play, RotateCcw, RotateCw } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { CHRISTMAS_DAY } from '../data/christmas';
import { togetherStats } from '../lib/time';
import type { RoomPhase } from '../scene/Room';
import type { useFilm } from '../state/film';
import { useSong } from '../state/song';
import { useStoryPhotos } from '../state/story';

const RoomScene = lazy(() => import('../scene/Room'));

// The film evening: the bedroom, the projector on the bedside table, our film on the wall.
// The film brings its own sound. If it cannot be fetched, the photos of the albums play with the song.
export function Cinema({ film, onNext }: { film: ReturnType<typeof useFilm>; onNext: () => void }) {
  const story = useStoryPhotos();
  const { playing, play, toggle } = useSong();
  const photos = useMemo(() => story?.map((photo) => photo.data) ?? null, [story]);
  const [phase, setPhase] = useState<RoomPhase>('enter');
  const [large, setLarge] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [held, setHeld] = useState(false);
  const ready = film.failed || (film.url !== null && video !== null);

  // iOS lets a video sound only if it starts inside the tap.
  const start = () => {
    if (film.failed) play();
    else if (video) {
      if (playing) toggle();
      video.currentTime = 0;
      video.play().catch(() => setHeld(true));
    }
    setPhase('film');
  };
  const hold = () => {
    if (!video) return;
    if (video.paused) video.play().catch(() => setHeld(true)); else video.pause();
  };
  const seated = useCallback(() => setPhase('bed'), []);
  const end = useCallback(() => { setLarge(false); setHeld(false); setPhase('end'); }, []);

  // The phone must not go to sleep in the middle of the film.
  useEffect(() => {
    if (phase !== 'film' || held) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    navigator.wakeLock?.request('screen').then((sentinel) => { if (over) void sentinel.release(); else lock = sentinel; }, () => undefined);
    return () => { over = true; void lock?.release(); };
  }, [phase, held]);

  const { days } = togetherStats(CHRISTMAS_DAY);
  return (
    <div className="cinema">
      {film.url && <video ref={setVideo} className="cinema-reel" src={film.url} playsInline preload="auto" aria-hidden="true" tabIndex={-1} onPlay={() => setHeld(false)} onPause={(event) => setHeld(!event.currentTarget.ended)} />}
      <ErrorBoundary fallback={<div className="chapter"><h2>La stanza non si apre</h2><p>Chiudi e riapri l’app, poi riprova.</p><button type="button" className="button primary" onClick={onNext}>Vai alla lettera</button></div>}>
        <Suspense fallback={null}>
          <RoomScene phase={phase} large={large} video={video} photos={photos} onSeated={seated} onEnd={end} />
        </Suspense>
      </ErrorBoundary>
      {phase === 'film' && !film.failed && (
        <button type="button" className="cinema-hold" aria-label={held ? 'Riprendi il film' : 'Metti in pausa il film'} onClick={hold}>{held && <span><Play size={30} fill="currentColor" /></span>}</button>
      )}
      <AnimatePresence>
        {phase === 'bed' && (
          <motion.div key="bed" className="unbox-words cinema-words" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
            <h2>Mettiti comoda</h2>
            <p>Stasera il film l’ho scelto io.</p>
            <button type="button" className="button primary" disabled={!ready} onClick={start}>{ready ? 'Accendi il proiettore' : `Preparo la pellicola… ${Math.round(film.progress * 100)}%`}</button>
          </motion.div>
        )}
        {phase === 'end' && (
          <motion.div key="end" className="unbox-words cinema-words" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.6 }}>
            <h2>{days} giorni insieme fino a qui</h2>
            <p>E questo è il nostro primo Natale.</p>
            <button type="button" className="button primary" onClick={onNext}>C’è una lettera per te</button>
            <button type="button" className="quiet" onClick={start}>Rivedi il film</button>
          </motion.div>
        )}
      </AnimatePresence>
      {phase === 'film' && (
        <motion.button type="button" className={`cinema-turn${large ? ' on' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.5, duration: 0.6 }} onClick={() => setLarge(!large)}>
          {large ? <RotateCcw size={18} /> : <RotateCw size={18} />}<span>{large ? 'Torna dritto' : 'Schermo intero: gira il telefono'}</span>
        </motion.button>
      )}
    </div>
  );
}
