// An installed app can stay open for days: when it comes back on screen, it reloads if a newer version is online.
let busy = 0;
export const holdUpdate = () => { busy += 1; };
export const releaseUpdate = () => { busy -= 1; };

const MIN_GAP = 30_000;
const LONG_AWAY = 120_000;
let last = 0;
let hiddenAt = 0;

// `back`: the app has just come back on screen. After a long absence the gift may reload too: its URL holds the chapter.
async function check(back = false) {
  if (document.visibilityState !== 'visible' || (!back && Date.now() - last < MIN_GAP)) return;
  const away = back && hiddenAt ? Date.now() - hiddenAt : 0;
  last = Date.now();
  const current = document.querySelector<HTMLScriptElement>('script[type="module"][src^="/assets/"]')?.getAttribute('src');
  if (!current) return;
  try {
    const response = await fetch('/index.html', { cache: 'no-store' });
    const html = response.ok ? await response.text() : '';
    const latest = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    const occupied = busy > 0 || document.querySelector(away > LONG_AWAY ? '.sheet, .viewer, .regia' : '.sheet, .viewer, .natale, .regia');
    if (latest && latest !== current && !occupied) window.location.reload();
  } catch { /* offline: next time */ }
}

export function watchUpdates() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check(true);
    else hiddenAt = Date.now();
  });
  window.setInterval(() => void check(), 60_000);
}
