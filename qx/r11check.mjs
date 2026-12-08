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
await p.waitForTimeout(2200);
const home = await p.evaluate(() => ({
  badge: document.querySelector('.today-badge')?.textContent.trim(),
  topActions: [...document.querySelectorAll('.home-actions .btn')].map(x => x.textContent.trim() || '♪'),
  mulu: document.querySelector('.home-mulu')?.textContent,
  random: document.querySelector('.home-random')?.textContent,
  intro: document.querySelector('.home-intro')?.textContent,
  navMid: !!document.querySelector('.nav-mid'),
}));
console.log('首页:', JSON.stringify(home));
V('今日推荐无日期', home.badge === '今日推荐');
V('右上角 音乐/分享/保存', home.topActions.length === 3);
V('左目录 + 随机赏诗 + 简介', home.mulu === '目录' && home.random === '随机赏诗' && home.intro === '简介');
V('首页无上一首下一首', !home.navMid);
await p.screenshot({ path: 'shots5/h1.png' });

// 2. 随机赏诗按钮
await p.click('.home-random');
await p.waitForTimeout(2200);
const afterRandom = p.url();
console.log('随机跳转:', afterRandom);
V('随机跳到 2026 诗页', /p-/.test(afterRandom) || /chongyang/.test(afterRandom));

// 3. 单页
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
const pg = await p.evaluate(() => ({
  topActions: [...document.querySelectorAll('.home-actions .btn')].map(x => x.textContent.trim() || '♪'),
  mulu: document.querySelector('.home-mulu')?.textContent,
  intro: document.querySelector('.home-intro')?.textContent,
  navMid: [...document.querySelectorAll('.nav-mid a')].map(a => a.textContent.trim()),
  navHrefs: [...document.querySelectorAll('.nav-mid a')].map(a => a.getAttribute('href')),
  verseTop: Math.round(document.querySelector('.verse').getBoundingClientRect().top),
}));
console.log('单页:', JSON.stringify(pg));
V('单页右上角三按钮', pg.topActions.length === 3);
V('单页左目录+右简介', pg.mulu === '目录' && pg.intro === '简介');
V('单页中间上一首/下一首', pg.navMid.length === 2 && pg.navMid[0] === '上一首');
V('诗文下移(>100px)', pg.verseTop > 100);
await p.screenshot({ path: 'shots5/p1.png' });

// 4. 滑动切换（模拟 touchend）
const swipe = await p.evaluate(() => {
  const t = (type, y) => {
    const ev = new TouchEvent(type, {
      touches: type === 'touchstart' ? [new Touch({ identifier: 1, target: document.body, clientY: y, clientX: 200 })] : [],
      changedTouches: [new Touch({ identifier: 1, target: document.body, clientY: y, clientX: 200 })],
      bubbles: true,
    });
    document.dispatchEvent(ev);
  };
  const before = location.pathname;
  t('touchstart', 400);
  t('touchend', 300);   // 上滑 → 下一首
  return before;
});
await p.waitForTimeout(1500);
console.log('上滑后 URL:', p.url());
V('上滑切下一首', p.url().includes('7bc15c698af80000'));

// 5. 目录页查找按钮
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2000);
const mulu = await p.evaluate(() => ({
  find: document.querySelector('.home-find')?.textContent,
  topSearchIcon: !!document.querySelector('.search-btn-inbar'),
  topMulu: !!document.querySelector('.topbar .mulu-link'),
}));
console.log('目录页:', JSON.stringify(mulu));
V('底部有「查找」', mulu.find === '查找');
V('顶栏无搜索图标', !mulu.topSearchIcon);
await p.screenshot({ path: 'shots5/m1.png' });

// 6. 点查找 → 分类
await p.click('.home-find');
await p.waitForTimeout(900);
const findLayer = await p.evaluate(() => ({
  open: document.querySelector('.search-layer')?.classList.contains('open'),
  cats: [...document.querySelectorAll('.cat-chip')].map(x => x.textContent),
}));
console.log('查找层:', JSON.stringify(findLayer));
V('查找层打开', findLayer.open);
V('有分类 chips', findLayer.cats.length >= 6);
await p.screenshot({ path: 'shots5/f1.png' });

// 7. 点分类「节气」
await p.click('.cat-chip[data-cat="jieqi"]');
await p.waitForTimeout(600);
const catCount = await p.evaluate(() => document.querySelectorAll('.search-item').length);
console.log('节气分类命中:', catCount);
V('节气分类有结果', catCount > 0);
await p.screenshot({ path: 'shots5/f2.png' });

console.log('errors:', errs.length ? errs : '无');
await b.close();