import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');
const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/mulu.html?v=${Date.now()}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const d = await p.evaluate(() => {
  const panel = document.querySelector('.mulu-panel');
  const cs = getComputedStyle(panel);
  const wheel = document.querySelector('[data-mulu-wheel]');
  const wcs = getComputedStyle(wheel);
  // 遍历 panel 的祖先，看是否有 position/tranform 影响
  const anc = [];
  let el = panel;
  while (el && el !== document.documentElement) {
    const c = getComputedStyle(el);
    if (c.position !== 'static' || c.transform !== 'none' || c.display === 'flex' || c.display === 'grid') {
      anc.push({ tag: el.tagName, cls: el.className, position: c.position, transform: c.transform, display: c.display, height: c.height });
    }
    el = el.parentElement;
  }
  return {
    panel: { position: cs.position, display: cs.display, height: cs.height, top: cs.top, inset: cs.inset, transform: cs.transform },
    wheel: { display: wcs.display, height: wcs.height, position: wcs.position, scrollSnapType: wcs.scrollSnapType },
    ancestors: anc,
  };
});
console.log(JSON.stringify(d, null, 1));
await b.close();