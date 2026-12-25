import { lazy, Suspense, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useStoryPhotos } from '../state/story';
import type { RoomPhase } from '../scene/Room';

const RoomScene = lazy(() => import('../scene/Room'));

// The film evening: the bedroom, the projector on the bedside table, the pictures on the wall.
// Reached only from /regia until the film is ready; until then it plays the photos of the albums.
export function Cinema() {
  const story = useStoryPhotos();
  const photos = useMemo(() => story?.map((photo) => photo.data) ?? null, [story]);
  const [phase, setPhase] = useState<RoomPhase>('enter');
  const [large, setLarge] = useState(false);
  return (
    <div className="cinema">
      <ErrorBoundary fallback={<div className="chapter"><h2>La stanza non si apre</h2><p>Chiudi e riapri l’app, poi riprova.</p></div>}>
        <Suspense fallback={null}>
          <RoomScene phase={phase} large={large} photos={photos} onSeated={() => setPhase('bed')} onEnd={() => { setLarge(false); setPhase('end'); }} />
        </Suspense>
      </ErrorBoundary>
      <AnimatePresence>
        {(phase === 'bed' || phase === 'end') && (
          <motion.div key={phase} className="unbox-words cinema-words" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
            <h2>{phase === 'bed' ? 'Mettiti comoda' : 'Fine del primo tempo'}</h2>
            <p>{phase === 'bed' ? 'Stasera il film l’ho scelto io.' : 'Il secondo lo giriamo insieme.'}</p>
            <button type="button" className="button primary" onClick={() => setPhase('film')}>{phase === 'bed' ? 'Accendi il proiettore' : 'Rivedi il film'}</button>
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
