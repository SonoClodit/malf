import { ArrowRight } from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PalazzoScene, type Zone } from '../scene/Palazzo';

const CHIPS: { zone: Zone; label: string }[] = [
  { zone: 'album', label: 'Album' },
  { zone: 'bistro', label: 'Bistrot' },
  { zone: 'universe', label: 'Universe' },
];

// The palazzo as a contained, central element of the home. Mounted only while the home is on screen.
export function PalazzoStage({ night, onZone }: { night: boolean; onZone: (zone: Zone) => void }) {
  return (
    <section className="palazzo-card" aria-label="MALF CITY, il palazzo">
      <ErrorBoundary fallback={<div className="scene-fallback"><span className="eyebrow">MALF CITY</span><p>Il palazzo non è disponibile su questo dispositivo.</p></div>}>
        <PalazzoScene night={night} onZone={onZone} />
      </ErrorBoundary>
      <div className="palazzo-hint">
        <span className="eyebrow">MALF CITY · ruota e tocca</span>
        <div className="palazzo-zones">
          {CHIPS.map((chip) => (
            <button key={chip.zone} type="button" className="pill-button small" onClick={() => onZone(chip.zone)}>{chip.label} <ArrowRight size={13} /></button>
          ))}
        </div>
      </div>
    </section>
  );
}
