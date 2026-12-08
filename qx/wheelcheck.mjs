import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));

await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);

const info = await p.evaluate(() => {
  const wheel = document.querySelector('[data-mulu-wheel]');
  const panels = [...document.querySelectorAll('.mulu-panel')];
  return {
    panelCount: panels.length,
    years: panels.map(x => x.dataset.year),
    firstPanelH: panels[0] ? Math.round(panels[0].getBoundingClientRect().height) : 0,
    wheelScrollable: wheel ? wheel.scrollHeight > wheel.clientHeight : false,
    wheelH: wheel ? wheel.clientHeight : 0,
    wheelScrollH: wheel ? wheel.scrollHeight : 0,
    dots: document.querySelectorAll('.mulu-dots span').length,
    yearFontSize: getComputedStyle(document.querySelector('.mulu-year b')).fontSize,
  };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: 'shots4/wheel-2026.png' });

// 滑到 2025
await p.evaluate(() => {
  const w = document.querySelector('[data-mulu-wheel]');
  const p2 = document.querySelector('#yr-2025');
  w.scrollTop = p2.offsetTop;
});
await p.waitForTimeout(900);
const at2025 = await p.evaluate(() => {
  const w = document.querySelector('[data-mulu-wheel]');
  const dots = [...document.querySelectorAll('.mulu-dots span')];
  return { scrollTop: Math.round(w.scrollTop), activeDot: dots.findIndex(d => d.classList.contains('on')) };
});
console.log('滑到2025:', JSON.stringify(at2025));
await p.screenshot({ path: 'shots4/wheel-2025.png' });

console.log('errors:', errs.length ? errs : '无');
await b.close();