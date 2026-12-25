import { useEffect, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { AudioPlayer } from './components/AudioPlayer';
import { CartBar } from './components/CartBar';
import { Dock } from './components/Dock';
import { SettingsSheet } from './components/SettingsSheet';
import { Splash } from './components/Splash';
import { navigate, tabOf, useRoute, type Route } from './lib/router';
import { readJson, readRoom, STORAGE, writeStorage } from './lib/storage';
import { AlbumScreen, AlbumsScreen } from './screens/Albums';
import { BistroScreen, OrdersScreen } from './screens/Bistro';
import { ChristmasScreen } from './screens/Christmas';
import { ControlScreen } from './screens/Control';
import { FilmRoom } from './screens/FilmRoom';
import { HomeScreen } from './screens/Home';
import { RooftopScreen } from './screens/Rooftop';
import { AlbumsProvider } from './state/albums';
import { BistroProvider, useBistro } from './state/bistro';
import { ChristmasProvider, useChristmas } from './state/christmas';
import { SongProvider } from './state/song';
import { ToastProvider, useToast } from './state/toast';

// Data belongs to a couple code: changing it remounts the providers and starts clean.
export function App() {
  const [room, setRoom] = useState(readRoom);
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <SongProvider>
        <AlbumsProvider key={`albums-${room}`} room={room}>
          <BistroProvider key={`bistro-${room}`} room={room}>
            <ChristmasProvider key={`natale-${room}`} room={room}>
            <Shell room={room} onRoom={(next) => { writeStorage(STORAGE.roomKey, next); setRoom(next); }} />
            </ChristmasProvider>
          </BistroProvider>
        </AlbumsProvider>
        </SongProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

const CINEMA_SEEN = 'malf_cinema_visto';
const screenKey = (route: Route) => (route.name === 'album' ? `album:${route.albumId}` : route.name);
const isDetail = (route: Route) => route.name === 'album' || route.name === 'orders';

function Shell({ room, onRoom }: { room: string; onRoom: (room: string) => void }) {
  const route = useRoute();
  const { count } = useBistro();
  const [settings, setSettings] = useState(false);
  const christmas = useChristmas();
  const toast = useToast();
  const key = screenKey(route);

  // Before the start, the gift does not exist, not even by its address.
  const hidden = (route.name === 'christmas' && !christmas.active) || (route.name === 'cinema' && !christmas.cinema);
  useEffect(() => { if (hidden) navigate('/', { replace: true }); }, [hidden]);
  // Started while the app is open on another room: call Mary to the palazzo.
  const wasStarted = useRef(christmas.started);
  useEffect(() => {
    if (christmas.started && !wasStarted.current && route.name !== 'control' && route.name !== 'home') toast('Nevica sul palazzo. Vieni a vedere.', { onTap: () => navigate('/') });
    wasStarted.current = christmas.started;
  }, [christmas.started, route.name, toast]);

  // The first time the cinema is there, the palazzo says so.
  useEffect(() => {
    if (!christmas.cinema || christmas.preview || route.name !== 'home' || readJson(CINEMA_SEEN, false)) return;
    writeStorage(CINEMA_SEEN, true);
    toast('Nel palazzo ha aperto un cinema. Entra.', { onTap: () => navigate('/cinema') });
  }, [christmas.cinema, christmas.preview, route.name, toast]);

  // The palazzo is the slowest thing to build: once seen it waits behind the rooms. The gift and the cinema need the memory
  // for themselves.
  const isHome = route.name === 'home';
  const visited = useRef(false);
  if (isHome) visited.current = true;
  const full = route.name === 'christmas' || route.name === 'cinema';
  if (full) visited.current = false;

  const hasCart = route.name === 'bistro' && count > 0;

  // Inside a room, details slide in from the right and out to the right; changing room only fades.
  const previous = useRef(route);
  const sameTab = tabOf(previous.current) === tabOf(route);
  const from = !sameTab || isDetail(previous.current) === isDetail(route) ? 0 : isDetail(route) ? 36 : -36;
  useEffect(() => { previous.current = route; }, [route]);

  return (
    <div className={`app ${route.name === 'home' ? 'is-home' : ''} ${hasCart ? 'has-cart' : ''}`}>
      <Splash />
      <main className="stage">
        {visited.current && <div className={isHome ? 'screen kept' : 'screen kept away'} inert={!isHome}><HomeScreen active={isHome} onSettings={() => setSettings(true)} /></div>}
        {!isHome && <motion.div key={key} className="screen" initial={{ opacity: 0, x: from }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
          {route.name === 'albums' && <AlbumsScreen />}
          {route.name === 'album' && <AlbumScreen albumId={route.albumId} photoId={route.photoId} />}
          {route.name === 'bistro' && <BistroScreen />}
          {route.name === 'orders' && <OrdersScreen />}
          {route.name === 'christmas' && !hidden && <ChristmasScreen room={room} step={route.step} />}
          {route.name === 'cinema' && !hidden && <FilmRoom filmId={route.filmId} />}
          {route.name === 'control' && <ControlScreen room={room} />}
          {route.name === 'rooftop' && <RooftopScreen />}
        </motion.div>}
      </main>
      <footer className="bottom" hidden={full}>
        {hasCart && <CartBar />}
        <AudioPlayer />
        <Dock active={tabOf(route)} />
      </footer>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} room={room} onRoom={onRoom} />
    </div>
  );
}
