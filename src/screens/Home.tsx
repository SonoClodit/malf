import { useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PalazzoScene, type Zone } from '../scene/Palazzo';
import type { Route } from '../lib/router';

const BADGES: { zone: Zone; label: string }[] = [
  { zone: 'album', label: 'Studio' },
  { zone: 'bistro', label: 'Bistrot' },
  { zone: 'universe', label: 'Rooftop' },
];
const ZONE_ROUTE: Record<Zone, Route> = { album: '/album', bistro: '/bistro', universe: '/rooftop' };
const FLIGHT_MS = 950;

// Home: the palazzo fills the whole screen. A tap flies the camera into a zone, then the room opens.
export function HomeScreen({ night, onNavigate }: { night: boolean; onNavigate: (to: Route) => void }) {
  const [flyTo, setFlyTo] = useState<Zone | null>(null);
  const badgeRefs = useRef<Record<Zone, HTMLElement | null>>({ album: null, bistro: null, universe: null });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const launch = (zone: Zone) => {
    if (flyTo) return;
    setFlyTo(zone);
    timer.current = window.setTimeout(() => onNavigate(ZONE_ROUTE[zone]), FLIGHT_MS);
  };

  return (
    <section className="palazzo-full" aria-label="MALF CITY, il palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><span className="eyebrow">MALF CITY</span><p>Il palazzo non è disponibile su questo dispositivo. Usa le stanze dal menu in basso.</p></div>}>
        <PalazzoScene night={night} flyTo={flyTo} onZone={launch} badgeRefs={badgeRefs.current} />
      </ErrorBoundary>
      <div className="palazzo-hint"><span className="eyebrow">MALF CITY · ruota e tocca</span></div>
      <div className="palazzo-badges">
        {BADGES.map((badge) => (
          <div key={badge.zone} className="palazzo-badge" ref={(el) => { badgeRefs.current[badge.zone] = el; }}>
            <button type="button" onClick={() => launch(badge.zone)} aria-label={`Apri ${badge.label}`}>{badge.label}</button>
          </div>
        ))}
      </div>
    </section>
  );
}
