import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { Dock } from './components/Dock';
import { AudioPlayer } from './components/AudioPlayer';
import { useRoute, type Route } from './lib/router';
import { STORAGE, writeStorage } from './lib/storage';
import { Home } from './screens/Home';
import { AlbumScreen } from './screens/Album';
import { BistroScreen } from './screens/Bistro';
import { PalazzoScreen } from './screens/Palazzo';

type LightMode = 'auto' | 'day' | 'night';
const TITLES: Record<Route, string> = { '/': 'MALF', '/album': 'Lo Studio', '/bistro': 'Il Bistrot', '/palazzo': 'MALF CITY' };
const isNightHour = (date: Date) => date.getHours() < 7 || date.getHours() >= 19;

export function App() {
  const [route, navigate] = useRoute();
  const [mode, setMode] = useState<LightMode>(() => (localStorage.getItem(STORAGE.lightMode) as LightMode) || 'auto');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const night = mode === 'night' || (mode === 'auto' && isNightHour(now));
  const cycleMode = () => {
    const next: LightMode = mode === 'auto' ? 'day' : mode === 'day' ? 'night' : 'auto';
    setMode(next);
    writeStorage(STORAGE.lightMode, next);
  };
  const dateLabel = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const modeLabel = mode === 'auto' ? 'Auto' : mode === 'night' ? 'Notte' : 'Giorno';

  return (
    <div className={`app ${night ? 'theme-night' : 'theme-day'}`}>
      <div className="ambient" aria-hidden="true" />
      <header className="topbar">
        <span className="brand" aria-hidden="true">M.</span>
        <div className="topbar-title"><b>{TITLES[route]}</b><small>{dateLabel}</small></div>
        <button type="button" className="mode-button" onClick={cycleMode} aria-label={`Luce: ${modeLabel}. Cambia`}>
          {night ? <Sun size={16} /> : <Moon size={16} />}<span>{modeLabel}</span>
        </button>
      </header>

      <main className="stage">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            className="stage-view"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {route === '/' && <div className="screen"><Home onNavigate={navigate} /></div>}
            {route === '/album' && <div className="screen"><AlbumScreen /></div>}
            {route === '/bistro' && <div className="screen"><BistroScreen /></div>}
            {route === '/palazzo' && <PalazzoScreen night={night} onNavigate={navigate} />}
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
