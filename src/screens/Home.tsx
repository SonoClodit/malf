import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { TopBar } from '../components/Page';
import { useChristmas } from '../state/christmas';
import { navigate } from '../lib/router';
import { lastView } from '../lib/view';
import type { Zone } from '../scene/Palazzo';

// The 3D engine is most of the app's weight: it loads apart, so the other rooms open without it.
// The signs are painted once, so their letters must be here before them.
const letters = Promise.all(['600 40px "Cormorant Garamond"', '700 40px Manrope'].map((font) => document.fonts.load(font))).catch(() => undefined);
const PalazzoScene = lazy(() => Promise.all([import('../scene/Palazzo'), letters]).then(([module]) => ({ default: module.PalazzoScene })));

const BADGES: { zone: Zone; label: string; to: string }[] = [
  { zone: 'album', label: 'Studio', to: '/album' },
  { zone: 'bistro', label: 'Bistrot', to: '/bistro' },
  { zone: 'universe', label: 'Rooftop', to: '/rooftop' },
];
const GIFT_BADGE = { zone: 'gift' as Zone, label: 'Per Mary', to: '/natale' };
const CINEMA_BADGE = { zone: 'movies' as Zone, label: 'Cinema', to: '/cinema' };
const FLIGHT_MS = 950;
// Longer: the camera arrives, then the box opens.
const GIFT_MS = 2350;

// Home: the palazzo fills the whole screen. A tap flies the camera into a zone, then the room opens.
// It stays mounted behind the other rooms (active = false), so coming back is immediate.
export function HomeScreen({ active, onSettings }: { active: boolean; onSettings: () => void }) {
  const { decor, preview, cinema } = useChristmas();
  const badges = [...BADGES, ...(decor ? [GIFT_BADGE] : []), ...(cinema ? [CINEMA_BADGE] : [])];
  const [flyTo, setFlyTo] = useState<Zone | null>(null);
  const [shown, setShown] = useState(false);
  const view = useMemo(() => lastView({ christmas: decor, cinema }), [decor, cinema]);
  const [today, setToday] = useState(() => new Date());
  const badgeRefs = useRef<Record<Zone, HTMLElement | null>>({ album: null, bistro: null, universe: null, gift: null, movies: null });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const id = window.setInterval(() => setToday(new Date()), 60_000);
    return () => { window.clearInterval(id); window.clearTimeout(timer.current); };
  }, []);

  useEffect(() => { if (!active) { window.clearTimeout(timer.current); setFlyTo(null); } }, [active]);

  const launch = (zone: Zone) => {
    if (flyTo) return;
    setFlyTo(zone);
    timer.current = window.setTimeout(() => navigate([...BADGES, GIFT_BADGE, CINEMA_BADGE].find((badge) => badge.zone === zone)!.to), zone === 'gift' ? GIFT_MS : FLIGHT_MS);
  };

  return (
    <section className={`palazzo-full ${shown ? 'shown' : ''}`} aria-label="MALF CITY, il palazzo">
      {view && <img className="palazzo-view" src={view} alt="" />}
      <ErrorBoundary fallback={<div className="scene-fallback"><p>Il palazzo non è disponibile su questo dispositivo. Apri le stanze dal menù in basso.</p></div>}>
        <Suspense fallback={null}>
          <PalazzoScene flyTo={flyTo} onZone={launch} badgeRefs={badgeRefs.current} christmas={decor} cinema={cinema} active={active} onShown={() => setShown(true)} />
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
