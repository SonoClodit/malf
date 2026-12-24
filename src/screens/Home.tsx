import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TopBar } from '../components/Page';
import { navigate, type Tab } from '../lib/router';
import type { Zone } from '../scene/Palazzo';

// The 3D engine is most of the app's weight: it loads apart, so the other rooms open without it.
const PalazzoScene = lazy(() => import('../scene/Palazzo').then((module) => ({ default: module.PalazzoScene })));

const BADGES: { zone: Zone; label: string; to: Tab }[] = [
  { zone: 'album', label: 'Studio', to: '/album' },
  { zone: 'bistro', label: 'Bistrot', to: '/bistro' },
  { zone: 'universe', label: 'Rooftop', to: '/rooftop' },
];
const FLIGHT_MS = 950;

// Home: the palazzo fills the whole screen. A tap flies the camera into a zone, then the room opens.
export function HomeScreen({ onSettings }: { onSettings: () => void }) {
  const [flyTo, setFlyTo] = useState<Zone | null>(null);
  const [today, setToday] = useState(() => new Date());
  const badgeRefs = useRef<Record<Zone, HTMLElement | null>>({ album: null, bistro: null, universe: null });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setToday(new Date()), 60_000);
    return () => { window.clearInterval(id); window.clearTimeout(timer.current); };
  }, []);

  const launch = (zone: Zone) => {
    if (flyTo) return;
    setFlyTo(zone);
    timer.current = window.setTimeout(() => navigate(BADGES.find((badge) => badge.zone === zone)!.to), FLIGHT_MS);
  };

  return (
    <section className="palazzo-full" aria-label="MALF CITY, il palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><p>Il palazzo non è disponibile su questo dispositivo. Apri le stanze dal menù in basso.</p></div>}>
        <Suspense fallback={null}>
          <PalazzoScene flyTo={flyTo} onZone={launch} badgeRefs={badgeRefs.current} />
          <div className={flyTo ? 'palazzo-badges leaving' : 'palazzo-badges'}>
            {BADGES.map((badge) => (
              <div key={badge.zone} className="palazzo-badge" ref={(el) => { badgeRefs.current[badge.zone] = el; }}>
                <button type="button" onClick={() => launch(badge.zone)} aria-label={`Apri ${badge.label}`}>{badge.label}</button>
              </div>
            ))}
          </div>
        </Suspense>
      </ErrorBoundary>
      <TopBar
        title="MALF CITY"
        subtitle={new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(today)}
        action={<button type="button" className="bar-button" aria-label="Impostazioni" onClick={onSettings}><Settings size={20} /></button>}
      />
    </section>
  );
}
