// Renders the brand SVGs to the PNG/ICO assets in public/. Uses the bundled Chromium.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const BURGUNDY_DEEP = '#3D1120';
const inline = (rel) => fs.readFileSync(path.join(PUB, rel), 'utf-8');

const jobs = [
  { svg: 'icons/icon-square.svg', w: 180, h: 180, out: 'icons/apple-touch-icon.png' },
  { svg: 'icons/icon-square.svg', w: 192, h: 192, out: 'icons/icon-192.png' },
  { svg: 'icons/icon-square.svg', w: 512, h: 512, out: 'icons/icon-512.png' },
  { svg: 'icons/icon-maskable.svg', w: 512, h: 512, out: 'icons/icon-maskable-512.png' },
  { svg: 'icons/icon-square.svg', w: 256, h: 256, out: 'icons/favicon-256.png' },
];

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const job of jobs) {
    await page.setViewportSize({ width: job.w, height: job.h });
    // Inline the SVG: a setContent page cannot load file:// images.
    await page.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${job.w}px;height:${job.h}px">${inline(job.svg).replace('<svg ', `<svg width="${job.w}" height="${job.h}" `)}</div></body></html>`, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(PUB, job.out), omitBackground: false, clip: { x: 0, y: 0, width: job.w, height: job.h } });
    console.log('rendered', job.out);
  }
  // Open Graph card: burgundy-deep background, full logo centred.
  await page.setViewportSize({ width: 1200, height: 630 });
  const logo = inline('icons/logo-full.svg').replace('<svg ', '<svg style="height:330px;width:auto" ');
  await page.setContent(`<html><body style="margin:0;width:1200px;height:630px;background:${BURGUNDY_DEEP};display:flex;align-items:center;justify-content:center">${logo}</body></html>`, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(PUB, 'og-image.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  console.log('rendered og-image.png');
  await browser.close();
})();
