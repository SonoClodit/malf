import { useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PalazzoScene, type Zone } from '../scene/Palazzo';

const BADGES: { zone: Zone; label: string }[] = [
  { zone: 'album', label: 'Studio' },
  { zone: 'bistro', label: 'Bistrot' },
  { zone: 'universe', label: 'Universe' },
];
const FLIGHT_MS = 950;

// The palazzo as the central, contained element of the home.
// A tap flies the camera into the chosen zone; the screen changes once the flight has landed.
export function PalazzoStage({ night, onZone }: { night: boolean; onZone: (zone: Zone) => void }) {
  const [flyTo, setFlyTo] = useState<Zone | null>(null);
  const badgeRefs = useRef<Record<Zone, HTMLElement | null>>({ album: null, bistro: null, universe: null });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const launch = (zone: Zone) => {
    if (flyTo) return;
    setFlyTo(zone);
    timer.current = window.setTimeout(() => {
      onZone(zone);
      // The rooftop stays in the home: after landing, the camera eases back to its starting view.
      if (zone === 'universe') setFlyTo(null);
    }, FLIGHT_MS);
  };

  return (
    <section className="palazzo-card" aria-label="MALF CITY, il palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><span className="eyebrow">MALF CITY</span><p>Il palazzo non è disponibile su questo dispositivo.</p></div>}>
        <PalazzoScene night={night} flyTo={flyTo} onZone={launch} badgeRefs={badgeRefs.current} />
      </ErrorBoundary>
      <div className="palazzo-hint"><span className="eyebrow">MALF CITY</span></div>
      <div className="palazzo-badges">
        {BADGES.map((badge) => (
          <div key={badge.zone} className="palazzo-badge" ref={(el) => { badgeRefs.current[badge.zone] = el; }}>
            <button type="button" onClick={() => launch(badge.zone)} aria-label={`Apri ${badge.label}`}>
              {badge.label}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
