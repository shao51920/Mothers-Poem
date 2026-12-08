import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

await p.goto(`${BASE}/mulu.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);

// 1. 未跳转前读底栏（应只有音乐按钮）
const url1 = p.url();
const btns = await p.evaluate(() => [...document.querySelectorAll('.bottombar .btn')].map(x => x.textContent.trim()));
console.log('mulu 底栏按钮 (URL=' + url1.replace(BASE, '') + '):', JSON.stringify(btns));

// 2. 触发 unmute（点页面空白处——用 verse 区域，避开链接。直接 evaluate 触发 pointerdown 事件更稳）
await p.evaluate(() => {
  const ev = new PointerEvent('pointerdown', { bubbles: true });
  document.querySelector('.mulu-heading').dispatchEvent(ev);
});
await p.waitForTimeout(2500);
const audio = await p.evaluate(() => {
  const els = document.querySelectorAll('audio');
  if (!els.length) return { noAudio: true };
  const a = els[0];
  return { noAudio: false, paused: a.paused, muted: a.muted, volume: a.volume, src: a.src.split('/').pop() };
});
console.log('音乐状态(pointerdown 后):', JSON.stringify(audio));

// 3. 仍在 mulu，点一个链接验证跳转
await p.evaluate(() => {
  const item = [...document.querySelectorAll('.mulu-item')].find(a => a.textContent.includes('无题之一'));
  if (item) item.click();
});
await p.waitForTimeout(1500);
console.log('点击后 URL:', p.url().replace(BASE, ''));
const single = await p.evaluate(() => ({
  title: document.querySelector('.title')?.textContent,
  cls: document.querySelector('.poem')?.className,
}));
console.log('单页:', JSON.stringify(single));

console.log('console errors:', errs.length ? errs : '无');
await b.close();