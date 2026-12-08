import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);

const info = await p.evaluate(() => {
  const stage = document.querySelector('.stage');
  const intro = document.querySelector('.intro-note');
  const ir = intro.getBoundingClientRect();
  const vh = window.innerHeight;
  return {
    scrollTop: stage.scrollTop,
    stageH: stage.clientHeight,
    introTop: Math.round(ir.top),
    introBottom: Math.round(ir.bottom),
    introH: Math.round(ir.height),
    vh,
    inView: ir.top < vh && ir.bottom > 0,
  };
});
console.log('加载后:', JSON.stringify(info, null, 1));
await b.close();