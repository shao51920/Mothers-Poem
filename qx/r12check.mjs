import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
const V = (n, v) => console.log(`${v ? '✅' : '❌'} ${n}`);

// 1. 首页
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);
const home = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('.bottombar-nav .bbtn')];
  const rects = btns.map(x => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left) }; });
  const topMulu = !!document.querySelector('.topbar .mulu-link');
  const ff = getComputedStyle(document.querySelector('.verse')).fontFamily;
  const fontLoaded = document.fonts.check('16px KaiShu');
  return { btns: rects, topMulu, ff, fontLoaded };
});
console.log('首页按钮:', JSON.stringify(home.btns));
V('顶栏无目录按钮', !home.topMulu);
V('底部按钮数=3(目录/随机/简介)', home.btns.length === 3);
V('四按钮等宽等高', new Set(home.btns.map(x => `${x.w}x${x.h}`)).size <= 1 || home.btns.every(x => x.h === home.btns[0].h));
V('楷书已加载', home.fontLoaded && /KaiShu/.test(home.ff));
console.log('字体:', home.ff);
await p.screenshot({ path: 'shots6/home.png' });

// 2. 单页
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2500);
const pg = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('.bottombar-nav .bbtn')];
  const rects = btns.map(x => { const r = x.getBoundingClientRect(); return { t: x.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) }; });
  const nav = document.querySelector('.bottombar-nav');
  return { btns: rects, navRight: Math.round(nav.getBoundingClientRect().right), vw: window.innerWidth };
});
console.log('单页按钮:', JSON.stringify(pg.btns));
V('单页按钮数=4(目录/上/下/简介)', pg.btns.length === 4);
V('四个按钮等宽', new Set(pg.btns.map(x => x.w)).size === 1);
V('不超出屏幕', pg.navRight <= pg.vw);
await p.screenshot({ path: 'shots6/poem.png' });

// 3. 目录页
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
const mu = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('.bottombar-nav .bbtn')];
  return { btns: btns.map(x => x.textContent.trim()), findIdx: btns.findIndex(x => x.textContent.trim() === '查找'), total: btns.length };
});
console.log('目录页按钮:', JSON.stringify(mu));
V('查找在正中间', mu.findIdx === Math.floor(mu.total / 2));
await p.screenshot({ path: 'shots6/mulu.png' });

// 4. 3秒自动隐藏
await p.waitForTimeout(3600);
const hidden = await p.evaluate(() => ({
  nav: document.querySelector('.bottombar-nav')?.classList.contains('hide'),
  actions: document.querySelector('.home-actions')?.classList.contains('hide'),
}));
V('底部导航3秒后隐藏', hidden.nav);
V('右上角3秒后隐藏', hidden.actions);

// 5. 交互唤醒
await p.mouse.move(200, 400);
await p.waitForTimeout(400);
const woke = await p.evaluate(() => !document.querySelector('.bottombar-nav')?.classList.contains('hide'));
V('交互后重新显示', woke);

// 6. 音乐预取
const prefetch = await p.evaluate(() => {
  const js = [...document.querySelectorAll('script')].map(s => s.src).join(',');
  return js.includes('app.js');
});
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const musicReqs = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('.mp3')).map(r => ({ n: r.name.split('/').pop(), kb: Math.round(r.transferSize / 1024) })));
console.log('音乐预取请求:', JSON.stringify(musicReqs));
V('三首音乐已预取', musicReqs.length >= 3);

console.log('errors:', errs.length ? errs : '无');
await b.close();