import { measureViewport, type ViewportMetrics } from '../lib/viewport';

// Hidden diagnostic: five taps on the topbar date open it. It shows what the device reports,
// so a layout issue on a real iPhone can be fixed from numbers instead of guesses.
export function ViewportDebug({ onClose }: { onClose: () => void }) {
  const m: ViewportMetrics = measureViewport();
  const rows: [string, string][] = [
    ['Modalità app', m.standalone ? 'sì (Home)' : 'no (browser)'],
    ['Schermo', `${m.screenHeight}px`],
    ['innerHeight', `${m.innerHeight}px`],
    ['visualViewport', `${m.visualHeight}px`],
    ['Differenza schermo/viewport', `${m.gap}px`],
    ['Safe area alto', m.safeTop],
    ['Safe area basso', m.safeBottom],
    ['Pixel ratio', String(m.dpr)],
  ];
  return (
    <div className="viewport-debug" role="dialog" aria-label="Misure del dispositivo" onClick={onClose}>
      <div className="viewport-debug-card">
        <b>Misure del dispositivo</b>
        {rows.map(([label, value]) => (
          <div key={label} className="viewport-debug-row"><span>{label}</span><span>{value}</span></div>
        ))}
        <small>Tocca per chiudere</small>
      </div>
    </div>
  );
}
