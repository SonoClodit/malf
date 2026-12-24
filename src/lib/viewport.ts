// Device metrics shown in Settings, so a layout issue on a real iPhone can be fixed from numbers.
// The area below the layout viewport on iOS is not drawable by the page: it is reported, never used.

type Navigator = globalThis.Navigator & { standalone?: boolean };

export type ViewportMetrics = {
  standalone: boolean;
  screenHeight: number;
  innerHeight: number;
  visualHeight: number;
  gap: number;
  safeTop: string;
  safeBottom: string;
  dpr: number;
};

const MAX_GAP = 120;

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator).standalone === true;
}

function safeAreas() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(probe);
  const style = getComputedStyle(probe);
  const result = { top: style.paddingTop, bottom: style.paddingBottom };
  probe.remove();
  return result;
}

// With the translucent status bar (icons installed before Christmas 2026) iOS shifts the page up and leaves an empty
// strip under it, which already clears the home indicator: the bar then needs no padding of its own.
// With the current status bar the page starts below it (no top inset) and reaches the bottom of the screen.
export function watchBottomBand() {
  const update = () => {
    const { gap, safeTop } = measureViewport();
    document.documentElement.classList.toggle('bottom-band', gap > 30 && parseFloat(safeTop) > 30);
  };
  update();
  window.addEventListener('resize', update);
}

export function measureViewport(): ViewportMetrics {
  const standalone = isStandalone();
  const portrait = window.innerHeight >= window.innerWidth;
  // iOS reports screen.width/height in portrait whatever the orientation.
  const screenHeight = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const visualHeight = window.visualViewport?.height ?? window.innerHeight;
  const viewHeight = Math.max(window.innerHeight, visualHeight);
  const raw = Math.round(screenHeight - viewHeight);
  const gap = standalone && raw > 0 && raw < MAX_GAP ? raw : 0;
  const safe = safeAreas();
  return {
    standalone,
    screenHeight,
    innerHeight: window.innerHeight,
    visualHeight: Math.round(visualHeight),
    gap,
    safeTop: safe.top,
    safeBottom: safe.bottom,
    dpr: window.devicePixelRatio,
  };
}
