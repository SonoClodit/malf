import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sun, Moon, ArrowLeft, Sparkles } from 'lucide-react';
import { FloatingDock, type Room } from './components/FloatingDock';
import { PersistentAudioPlayer } from './components/PersistentAudioPlayer';
import { ErrorBoundary } from './components/ErrorBoundary';
const NYCBuildingScene = lazy(() => import('./scene/NYCBuildingScene').then((module) => ({ default: module.NYCBuildingScene })));
const StudioAlbumRoom = lazy(() => import('./rooms/StudioAlbumRoom').then((module) => ({ default: module.StudioAlbumRoom })));
const BistrotMenuRoom = lazy(() => import('./rooms/BistrotMenuRoom').then((module) => ({ default: module.BistrotMenuRoom })));
const MalfHome = lazy(() => import('./rooms/MalfHome').then((module) => ({ default: module.MalfHome })));

function getNight() { const hour = new Date().getHours(); return hour < 7 || hour >= 19; }

const titles: Record<Room, string> = { home: 'MALF', studio: 'Lo Studio', bistro: 'Il Bistrot', building: 'MALF CITY' };

export default function App() {
  const [room, setRoom] = useState<Room>('home');
  const [mode, setMode] = useState<'auto' | 'day' | 'night'>(() => (localStorage.getItem('malf-light-mode') as 'auto' | 'day' | 'night') || 'auto');
  const [clock, setClock] = useState(new Date());
  useEffect(() => { const timer = window.setInterval(() => setClock(new Date()), 60_000); return () => window.clearInterval(timer); }, []);
  const night = mode === 'night' || (mode === 'auto' && getNight());
  const changeMode = () => setMode((current) => {
    const next = current === 'auto' ? (getNight() ? 'day' : 'night') : current === 'day' ? 'night' : 'auto';
    localStorage.setItem('malf-light-mode', next);
    return next;
  });
  const dateLabel = useMemo(() => new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(clock), [clock]);
  // The palazzo mounts once, on first visit, and is then paused (not unmounted) when hidden:
  // unmounting the R3F canvas with drei Html labels throws removeChild errors.
  const [sceneMounted, setSceneMounted] = useState(false);
  useEffect(() => { if (room === 'building') setSceneMounted(true); }, [room]);
  const inRoom = room !== 'building';

  return (
    <main className={`app-shell ${night ? 'night' : 'day'}`}>
      <div className="ambient-glow" />
      <header className="topbar">
        <div className="brand-mark">M.</div>
        <div className="top-center"><b>{titles[room]}</b><small>{dateLabel}</small></div>
        <button className="mode-button" onClick={changeMode} aria-label="Cambia modalità luce">{night ? <Sun size={18} /> : <Moon size={18} />}<span>{mode === 'auto' ? 'AUTO' : night ? 'NOTTE' : 'GIORNO'}</span></button>
      </header>
      <section className="stage">
        {sceneMounted && (
          <ErrorBoundary fallback={room === 'building' ? <div className="scene-fallback"><span className="eyebrow">MALF CITY</span><p>Il palazzo non è disponibile su questo dispositivo. Scegli una stanza dal menu.</p></div> : null}>
            <Suspense fallback={room === 'building' ? <div className="scene-loading">MALF CITY</div> : null}>
              <NYCBuildingScene active={room === 'building'} night={night} onEnter={setRoom} />
            </Suspense>
          </ErrorBoundary>
        )}
        {room === 'building' ? (
          <div className="home-copy">
            <span className="eyebrow"><Sparkles size={12} /> IL PALAZZO</span>
            <div className="scene-hints"><span>↻ RUOTA IL PALAZZO</span><span>✦ TOCCA UNA STANZA</span></div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={room} className="room-overlay" initial={{ opacity: 0, y: 18, filter: 'blur(14px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: 12, filter: 'blur(14px)' }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}>
              {inRoom && room !== 'home' && <button className="back-button" onClick={() => setRoom('home')}><ArrowLeft size={16} /> Torna alla Home</button>}
              <Suspense fallback={<div className="scene-loading">Apro la stanza…</div>}>
                {room === 'studio' ? <StudioAlbumRoom /> : room === 'bistro' ? <BistrotMenuRoom /> : <MalfHome onOpenRoom={setRoom} />}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        )}
      </section>
      <PersistentAudioPlayer />
      <FloatingDock active={room} onChange={setRoom} />
    </main>
  );
}
