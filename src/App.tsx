import { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Dock } from './components/Dock';
import { AudioPlayer } from './components/AudioPlayer';
import { useRoute, type Route } from './lib/router';
import { STORAGE, writeStorage } from './lib/storage';
import { HomeScreen } from './screens/Home';
import { RooftopScreen } from './screens/Rooftop';
import { AlbumScreen } from './screens/Album';
import { BistroScreen } from './screens/Bistro';

type LightMode = 'auto' | 'day' | 'night';
const TITLES: Record<Route, string> = { '/': 'MALF CITY', '/album': 'Lo Studio', '/bistro': 'Il Bistrot', '/rooftop': 'Il Rooftop' };
const MODES: { value: LightMode; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'day', label: 'Giorno' },
  { value: 'night', label: 'Notte' },
];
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
  const theme = night ? 'night' : 'day';

  // Tokens live on <html>, so the theme also colours the overscroll and the body.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#0B0D14' : '#F7F4EF');
  }, [theme, night]);

  const chooseMode = (next: LightMode) => {
    setMode(next);
    writeStorage(STORAGE.lightMode, next);
  };
  const dateLabel = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

  return (
    <div className={`app ${route === '/' ? 'route-home' : ''}`} data-theme={theme}>
      <div className="ambient" aria-hidden="true" />
      <header className="topbar">
        <span className="brand" aria-hidden="true">M.</span>
        <div className="topbar-title"><b>{TITLES[route]}</b><small>{dateLabel}</small></div>
        <LayoutGroup id="mode">
          <div className="mode-control" role="radiogroup" aria-label="Luce">
            {MODES.map((item) => {
              const active = mode === item.value;
              return (
                <button key={item.value} type="button" role="radio" aria-checked={active} className={active ? 'active' : ''} onClick={() => chooseMode(item.value)}>
                  {active && <motion.span layoutId="mode-indicator" className="mode-indicator" transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.8 }} />}
                  <span style={{ position: 'relative' }}>{item.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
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
            {route === '/' && <HomeScreen night={night} onNavigate={navigate} />}
            {route === '/album' && <div className="screen"><AlbumScreen /></div>}
            {route === '/bistro' && <div className="screen"><BistroScreen /></div>}
            {route === '/rooftop' && <div className="screen"><RooftopScreen onNavigate={navigate} /></div>}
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
