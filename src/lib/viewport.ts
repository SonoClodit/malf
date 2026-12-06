// iOS Home Screen web apps with a translucent status bar can get a layout viewport that is
// shorter than the physical screen, so `position: fixed; inset: 0` stops above the real bottom
// edge and leaves an empty band. We measure that difference at runtime and expose it as
// --viewport-gap; the shell, the stage and the bottom bar extend down by exactly that amount.
// Outside standalone mode (Safari tabs, desktop) the gap is always 0.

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

export function installViewportFix() {
  const apply = () => {
    document.documentElement.style.setProperty('--viewport-gap', `${measureViewport().gap}px`);
  };
  apply();
  window.addEventListener('resize', apply);
  window.visualViewport?.addEventListener('resize', apply);
  window.addEventListener('orientationchange', () => window.setTimeout(apply, 300));
}
