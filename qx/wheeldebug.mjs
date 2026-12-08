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
  const g = (s) => document.querySelector(s);
  const wheel = g('[data-mulu-wheel]');
  const verse = g('.mulu-verse');
  const stage = g('.stage');
  const panel = g('.mulu-panel');
  const cs = (el, ...props) => { const c = getComputedStyle(el); return props.map(x => `${x}=${c[x]}`).join(' '); };
  return {
    wheel: { scrollH: wheel.scrollHeight, clientH: wheel.clientHeight, offsetH: wheel.offsetHeight, ...{} , css: cs(wheel, 'display', 'overflowY', 'flex', 'height', 'minHeight') },
    verse: { h: verse.offsetHeight, css: cs(verse, 'display', 'flexDirection', 'height', 'maxHeight', 'overflow') },
    stage: { h: stage.offsetHeight, css: cs(stage, 'display', 'overflow', 'height') },
    panel: { offsetH: panel.offsetHeight, css: cs(panel, 'display', 'height', 'flex', 'boxSizing') },
    lastPanelOffsetTop: [...document.querySelectorAll('.mulu-panel')].pop().offsetTop,
  };
});
console.log(JSON.stringify(d, null, 1));
await b.close();