// An installed app can stay open for days: when it comes back on screen, it reloads if a newer version is online.
let busy = 0;
export const holdUpdate = () => { busy += 1; };
export const releaseUpdate = () => { busy -= 1; };

const MIN_GAP = 30_000;
let last = 0;

async function check() {
  if (document.visibilityState !== 'visible' || Date.now() - last < MIN_GAP) return;
  last = Date.now();
  const current = document.querySelector<HTMLScriptElement>('script[type="module"][src^="/assets/"]')?.getAttribute('src');
  if (!current) return;
  try {
    const response = await fetch('/index.html', { cache: 'no-store' });
    const html = response.ok ? await response.text() : '';
    const latest = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    const occupied = busy > 0 || document.querySelector('.sheet, .viewer, .natale, .regia');
    if (latest && latest !== current && !occupied) window.location.reload();
  } catch { /* offline: next time */ }
}

export function watchUpdates() {
  document.addEventListener('visibilitychange', () => void check());
  window.setInterval(() => void check(), 60_000);
}
