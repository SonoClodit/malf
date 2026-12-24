import { useEffect, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { AudioPlayer } from './components/AudioPlayer';
import { CartBar } from './components/CartBar';
import { Dock } from './components/Dock';
import { SettingsSheet } from './components/SettingsSheet';
import { Splash } from './components/Splash';
import { tabOf, useRoute, type Route } from './lib/router';
import { readRoom, STORAGE, writeStorage } from './lib/storage';
import { AlbumScreen, AlbumsScreen } from './screens/Albums';
import { BistroScreen, OrdersScreen } from './screens/Bistro';
import { HomeScreen } from './screens/Home';
import { RooftopScreen } from './screens/Rooftop';
import { AlbumsProvider } from './state/albums';
import { BistroProvider, useBistro } from './state/bistro';
import { ToastProvider } from './state/toast';

// Data belongs to a couple code: changing it remounts the providers and starts clean.
export function App() {
  const [room, setRoom] = useState(readRoom);
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AlbumsProvider key={`albums-${room}`} room={room}>
          <BistroProvider key={`bistro-${room}`} room={room}>
            <Shell room={room} onRoom={(next) => { writeStorage(STORAGE.roomKey, next); setRoom(next); }} />
          </BistroProvider>
        </AlbumsProvider>
      </ToastProvider>
    </MotionConfig>
  );
}

const screenKey = (route: Route) => (route.name === 'album' ? `album:${route.albumId}` : route.name);
const isDetail = (route: Route) => route.name === 'album' || route.name === 'orders';

function Shell({ room, onRoom }: { room: string; onRoom: (room: string) => void }) {
  const route = useRoute();
  const { count } = useBistro();
  const [settings, setSettings] = useState(false);
  const key = screenKey(route);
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
        <motion.div key={key} className="screen" initial={{ opacity: 0, x: from }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
          {route.name === 'home' && <HomeScreen onSettings={() => setSettings(true)} />}
          {route.name === 'albums' && <AlbumsScreen />}
          {route.name === 'album' && <AlbumScreen albumId={route.albumId} photoId={route.photoId} />}
          {route.name === 'bistro' && <BistroScreen />}
          {route.name === 'orders' && <OrdersScreen />}
          {route.name === 'rooftop' && <RooftopScreen />}
        </motion.div>
      </main>
      <footer className="bottom">
        {hasCart && <CartBar />}
        <AudioPlayer />
        <Dock active={tabOf(route)} />
      </footer>
      <SettingsSheet open={settings} onClose={() => setSettings(false)} room={room} onRoom={onRoom} />
    </div>
  );
}
