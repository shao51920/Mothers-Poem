import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
// 禁用 service worker，绕开缓存
await ctx.route('**/*', async (route) => {
  const req = route.request();
  if (req.url().includes('/mulu.html') || req.url().includes('style.css')) {
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'cache-control': 'no-store' } });
  } else {
    await route.continue();
  }
});

await p.goto(`${BASE}/mulu.html?v=${Date.now()}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);

const info = await p.evaluate(() => {
  const wheel = document.querySelector('[data-mulu-wheel]');
  const panels = [...document.querySelectorAll('.mulu-panel')];
  return {
    wheelH: wheel.clientHeight,
    wheelScrollH: wheel.scrollHeight,
    scrollable: wheel.scrollHeight > wheel.clientHeight,
    panelH: panels.map(x => x.offsetHeight).slice(0, 3),
    panelTops: panels.map(x => x.offsetTop).slice(0, 4),
    years: panels.map(x => x.dataset.year),
  };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: 'shots4/wheel-a.png' });

// 滑到 2025
await p.evaluate(() => {
  const w = document.querySelector('[data-mulu-wheel]');
  const el = document.querySelector('#yr-2025');
  w.scrollTop = el.offsetTop;
});
await p.waitForTimeout(800);
const s = await p.evaluate(() => {
  const w = document.querySelector('[data-mulu-wheel]');
  const dots = [...document.querySelectorAll('.mulu-dots span')];
  return { scrollTop: Math.round(w.scrollTop), active: dots.findIndex(d => d.classList.contains('on')) };
});
console.log('滑到2025:', JSON.stringify(s));
await p.screenshot({ path: 'shots4/wheel-b.png' });
await b.close();