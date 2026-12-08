import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERR ' + e.message));

// 1. 目录页箭头
await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const mulu = await p.evaluate(() => {
  const row = document.querySelector('.mulu-row');
  const year = row?.querySelector('.mulu-year');
  const arrow = row?.querySelector('.mulu-arrow');
  const yAfter = year ? getComputedStyle(year, '::after').content : null;
  return {
    yearHasAfterArrow: yAfter && yAfter !== 'none' && yAfter !== '""' && yAfter !== 'normal',
    arrowExists: !!arrow,
    arrowContent: arrow?.textContent,
    arrowColor: arrow ? getComputedStyle(arrow).color : null,
  };
});
console.log('目录箭头:', JSON.stringify(mulu));
await p.screenshot({ path: 'shots4/r6-mulu-arrow.png' });

// 2. 音乐轮播逻辑（模拟：打开随机一首，ended 后下一首）
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const music = await p.evaluate(() => {
  // 触发 unmute 需要交互，headless 下 audio 可能不播；检查 TRACKS 引用和 nextTrack 逻辑存在性
  const a = document.querySelector('audio');
  const btn = document.querySelector('[data-action="music"]');
  return { hasAudio: !!a, btnOn: btn?.classList.contains('on'), musicSrc: a?.src };
});
console.log('音乐(未交互):', JSON.stringify(music));

// 3. 保存修复：点保存2次不同诗，验证每次重新生成（DOM img.src 变化）
// 进入第一首诗保存后滚到第二首再保存
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(500);
await p.click('[data-action="poster"]');
await p.waitForTimeout(1500);
const p1 = await p.evaluate(() => document.querySelector('.sheet img')?.src.slice(-40));
// 关闭
await p.evaluate(() => { const s = document.querySelector('.sheet'); if (s) s.classList.remove('on'); });
// 滚到第二首
await p.evaluate(() => window.scrollBy(0, window.innerHeight));
await p.waitForTimeout(1000);
await p.click('[data-action="poster"]');
await p.waitForTimeout(1500);
const p2 = await p.evaluate(() => document.querySelector('.sheet img')?.src.slice(-40));
console.log('第一次保存图:', p1);
console.log('第二次保存图:', p2);
console.log('两次不同:', p1 !== p2);

// 4. 滚动顶走
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(400);
await p.evaluate(() => window.scrollBy(0, 700));
await p.waitForTimeout(500);
const scroll = await p.evaluate(() => {
  const r = document.querySelector('.intro-note').getBoundingClientRect();
  return { introTop: Math.round(r.top), introInView: r.bottom > 0 && r.top < innerHeight };
});
console.log('滚动后介绍词:', JSON.stringify(scroll));

console.log('console errors:', errs.length ? errs : '无');
await b.close();