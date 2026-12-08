import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const d = await p.evaluate(() => {
  const panels = [...document.querySelectorAll('.mulu-panel')];
  return {
    positions: panels.map((x, i) => ({
      year: x.dataset.year,
      offsetTop: x.offsetTop,
      offsetH: x.offsetHeight,
      rectTop: Math.round(x.getBoundingClientRect().top),
      position: getComputedStyle(x).position,
    })),
  };
});
console.log(JSON.stringify(d.positions.slice(0, 6), null, 1));
await b.close();