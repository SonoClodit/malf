import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TopBar } from '../components/Page';
import { useChristmas } from '../state/christmas';
import { navigate } from '../lib/router';
import type { Zone } from '../scene/Palazzo';

// The 3D engine is most of the app's weight: it loads apart, so the other rooms open without it.
const PalazzoScene = lazy(() => import('../scene/Palazzo').then((module) => ({ default: module.PalazzoScene })));

const BADGES: { zone: Zone; label: string; to: string }[] = [
  { zone: 'album', label: 'Studio', to: '/album' },
  { zone: 'bistro', label: 'Bistrot', to: '/bistro' },
  { zone: 'universe', label: 'Rooftop', to: '/rooftop' },
];
const GIFT_BADGE = { zone: 'gift' as Zone, label: 'Per Mary', to: '/natale' };
const FLIGHT_MS = 950;
// Longer: the camera arrives, then the box opens.
const GIFT_MS = 2350;

// Home: the palazzo fills the whole screen. A tap flies the camera into a zone, then the room opens.
export function HomeScreen({ onSettings }: { onSettings: () => void }) {
  const { decor, preview } = useChristmas();
  const badges = decor ? [...BADGES, GIFT_BADGE] : BADGES;
  const [flyTo, setFlyTo] = useState<Zone | null>(null);
  const [today, setToday] = useState(() => new Date());
  const badgeRefs = useRef<Record<Zone, HTMLElement | null>>({ album: null, bistro: null, universe: null, gift: null });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setToday(new Date()), 60_000);
    return () => { window.clearInterval(id); window.clearTimeout(timer.current); };
  }, []);

  const launch = (zone: Zone) => {
    if (flyTo) return;
    setFlyTo(zone);
    timer.current = window.setTimeout(() => navigate([...BADGES, GIFT_BADGE].find((badge) => badge.zone === zone)!.to), zone === 'gift' ? GIFT_MS : FLIGHT_MS);
  };

  return (
    <section className="palazzo-full" aria-label="MALF CITY, il palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><p>Il palazzo non è disponibile su questo dispositivo. Apri le stanze dal menù in basso.</p></div>}>
        <Suspense fallback={null}>
          <PalazzoScene flyTo={flyTo} onZone={launch} badgeRefs={badgeRefs.current} christmas={decor} />
          <div className={flyTo ? 'palazzo-badges leaving' : 'palazzo-badges'}>
            {badges.map((badge) => (
              <div key={badge.zone} className={`palazzo-badge ${badge.zone}`} ref={(el) => { badgeRefs.current[badge.zone] = el; }}>
                <button type="button" onClick={() => launch(badge.zone)} aria-label={`Apri ${badge.label}`}>{badge.label}</button>
              </div>
            ))}
          </div>
        </Suspense>
      </ErrorBoundary>
      {flyTo === 'gift' && <div className="gift-flash" />}
      <TopBar
        title="MALF CITY"
        subtitle={preview ? 'Anteprima, la vedi solo tu' : new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(today)}
        action={<button type="button" className="bar-button" aria-label="Impostazioni" onClick={onSettings}><Settings size={20} /></button>}
      />
    </section>
  );
}
