import { ArrowRight } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PalazzoScene, type Zone } from '../scene/Palazzo';
import type { Route } from '../lib/router';

const ZONE_ROUTE: Record<Zone, Route> = { album: '/album', bistro: '/bistro', universe: '/' };
const ZONE_LABEL: Record<Zone, string> = { album: 'Album', bistro: 'Bistrot', universe: 'Home' };

export function PalazzoScreen({ night, onNavigate }: { night: boolean; onNavigate: (to: Route) => void }) {
  const go = (zone: Zone) => onNavigate(ZONE_ROUTE[zone]);
  return (
    <div className="palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><span className="eyebrow">MALF CITY</span><p>Il palazzo non è disponibile su questo dispositivo. Scegli una stanza dal menu.</p></div>}>
        <PalazzoScene night={night} onZone={go} />
      </ErrorBoundary>
      <div className="palazzo-hint">
        <span className="eyebrow">MALF CITY</span>
        <p>Ruota il palazzo, tocca una stanza.</p>
        <div className="palazzo-zones">
          {(Object.keys(ZONE_LABEL) as Zone[]).map((zone) => (
            <button key={zone} type="button" className="pill-button small" onClick={() => go(zone)}>{ZONE_LABEL[zone]} <ArrowRight size={13} /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
