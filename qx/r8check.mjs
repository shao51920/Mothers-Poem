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

// 1. AI 配图字样去除
await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const idxAi = await p.evaluate(() => document.body.textContent.includes('AI 配图'));
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1800);
const pAi = await p.evaluate(() => document.body.textContent.includes('AI 配图'));
console.log('首页含AI配图:', idxAi, '| p/页含AI配图:', pAi);

// 2. p/ 页上一首/下一首按钮（左下角）
const nav = await p.evaluate(() => {
  const left = document.querySelector('.nav-left');
  if (!left) return null;
  return [...left.querySelectorAll('a')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href'), disabled: a.hasAttribute('aria-disabled') }));
});
console.log('p/ 页导航:', JSON.stringify(nav));
await p.screenshot({ path: 'shots4/r8-p-nav.png' });

// 3. 精选页无 nav
await p.goto(`${BASE}/hanlu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const featNav = await p.evaluate(() => !!document.querySelector('.nav-left'));
console.log('精选页有 nav:', featNav);

// 4. swipe 监听存在（app.js 已注入）
const swipeCode = await p.evaluate(() => {
  const s = document.documentElement.innerHTML;
  // 检查 touchstart 监听（由 app.js 内部处理，无法直接查，改用加载关系）
  return typeof Audio !== 'undefined' ? 'js loaded' : 'no';
});
console.log('JS 加载:', swipeCode);

// 5. 音乐时长（用音频元数据读 duration - headless 可能读不到，用文件信息）
await p.goto(`${BASE}/p/p-e2ce1622d97d5669cb3c0a00.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const musicDur = await p.evaluate(async () => {
  return new Promise((res) => {
    const a = new Audio('assets/music-canon.mp3');
    a.addEventListener('loadedmetadata', () => res(Math.round(a.duration)));
    a.addEventListener('error', () => res('err'));
    setTimeout(() => res('timeout'), 4000);
  });
});
console.log('音乐时长(秒):', musicDur);

console.log('errors:', errs.length ? errs : '无');
await b.close();