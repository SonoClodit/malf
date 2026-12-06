import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Dock } from './components/Dock';
import { AudioPlayer } from './components/AudioPlayer';
import { MalfLogo } from './components/MalfLogo';
import { Splash } from './components/Splash';
import { ViewportDebug } from './components/ViewportDebug';
import { useRoute, type Route } from './lib/router';
import { HomeScreen } from './screens/Home';
import { RooftopScreen } from './screens/Rooftop';
import { AlbumScreen } from './screens/Album';
import { BistroScreen } from './screens/Bistro';

const TITLES: Record<Route, string> = { '/': 'MALF CITY', '/album': 'Lo Studio', '/bistro': 'Il Bistrot', '/rooftop': 'Il Rooftop' };

// The app is always in night mode: the palette and the palazzo are night-only.
export function App() {
  const [route, navigate] = useRoute();
  const [now, setNow] = useState(() => new Date());
  const [debug, setDebug] = useState(false);
  const taps = useRef<number[]>([]);
  const onDateTap = () => {
    const t = Date.now();
    taps.current = [...taps.current.filter((x) => t - x < 3000), t];
    if (taps.current.length >= 5) { taps.current = []; setDebug(true); }
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const dateLabel = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  return (
    <div className={`app ${route === '/' ? 'route-home' : ''} ${route === '/rooftop' ? 'route-rooftop' : ''}`}>
      <div className="ambient" aria-hidden="true" />
      <Splash />
      {debug && <ViewportDebug onClose={() => setDebug(false)} />}
      <header className="topbar">
        <MalfLogo variant="monogram" className="brand-mark" title="MALF" />
        <div className="topbar-title"><b>{TITLES[route]}</b><small onClick={onDateTap}>{dateLabel}</small></div>
        <span className="brand-spacer" aria-hidden="true" />
      </header>

      <main className="stage">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            className="stage-view"
            initial={{ opacity: 0, filter: 'blur(10px)', scale: 0.985 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, filter: 'blur(10px)', scale: 1.015 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {route === '/' && <HomeScreen onNavigate={navigate} />}
            {route === '/album' && <div className="screen"><AlbumScreen /></div>}
            {route === '/bistro' && <div className="screen"><BistroScreen /></div>}
            {route === '/rooftop' && <div className="screen"><RooftopScreen /></div>}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="bottom">
        <AudioPlayer />
        <Dock active={route} onNavigate={navigate} />
      </footer>
    </div>
  );
}
