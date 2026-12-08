import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);

// 直接用 JS 触发按钮点击（绕过遮罩），验证 showPoster 行为
const s1 = await p.evaluate(async () => {
  const btn = document.querySelector('[data-action="poster"]');
  // 模拟点击事件
  const sheet = document.querySelector('.sheet');
  const before = sheet ? sheet.classList.contains('on') : false;
  btn.click();
  await new Promise(r => setTimeout(r, 2500));
  const img = document.querySelector('.sheet img');
  return { before, after: document.querySelector('.sheet').classList.contains('on'), src: img ? img.src.slice(-50) : null, natW: img ? img.naturalWidth : 0, natH: img ? img.naturalHeight : 0 };
});
console.log('第一次保存:', JSON.stringify(s1));

// 滚到第二首诗
await p.evaluate(() => window.scrollBy(0, window.innerHeight));
await p.waitForTimeout(1200);
// 关闭上一张
await p.evaluate(() => { const s = document.querySelector('.sheet'); if (s) s.classList.remove('on'); });
await p.waitForTimeout(400);

const s2 = await p.evaluate(async () => {
  const btn = document.querySelector('[data-action="poster"]');
  btn.click();
  await new Promise(r => setTimeout(r, 2500));
  const img = document.querySelector('.sheet img');
  return { src: img ? img.src.slice(-50) : null, natW: img ? img.naturalWidth : 0, natH: img ? img.naturalHeight : 0 };
});
console.log('第二次保存:', JSON.stringify(s2));
console.log('两次图不同:', JSON.stringify(s1.src) !== JSON.stringify(s2.src));
console.log('图完整(1080x1620):', s1.natW === 1080 && s1.natH === 1620 ? '✅' : `${s1.natW}x${s1.natH}`);

await p.screenshot({ path: 'shots4/r6-poster2.png' });
console.log('errors:', errs.length ? errs : '无');
await b.close();