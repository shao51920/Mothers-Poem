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
await p.waitForTimeout(2500);

const info = await p.evaluate(() => {
  const badge = document.querySelector('.today-badge')?.textContent?.trim();
  const poems = document.querySelectorAll('.poem').length;
  const acts = document.querySelector('.home-actions');
  const ar = acts?.getBoundingClientRect();
  const mulu = document.querySelector('.home-mulu');
  const mr = mulu?.getBoundingClientRect();
  const intro = document.querySelector('.home-intro');
  const ir = intro?.getBoundingClientRect();
  const modal = document.querySelector('[data-intro-modal]');
  return {
    badge, poemCount: poems,
    actionsPos: ar ? { top: Math.round(ar.top), right: Math.round(window.innerWidth - ar.right) } : null,
    actionsBtns: acts ? [...acts.querySelectorAll('.btn')].map(b => b.textContent.trim() || '♪') : [],
    muluText: mulu?.textContent, muluPos: mr ? { left: Math.round(mr.left), bottom: Math.round(window.innerHeight - mr.bottom) } : null,
    introText: intro?.textContent, introPos: ir ? { right: Math.round(window.innerWidth - ir.right), bottom: Math.round(window.innerHeight - ir.bottom) } : null,
    modalHidden: modal ? !modal.classList.contains('on') : null,
    title: document.querySelector('.title')?.textContent,
  };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: 'shots4/home-new.png' });

// 点简介
await p.click('[data-action="intro"]');
await p.waitForTimeout(600);
const modalOn = await p.evaluate(() => document.querySelector('[data-intro-modal]')?.classList.contains('on'));
console.log('简介弹窗打开:', modalOn);
await p.screenshot({ path: 'shots4/home-intro-modal.png' });
await p.click('[data-action="intro-close"]');
await p.waitForTimeout(400);
const modalOff = await p.evaluate(() => !document.querySelector('[data-intro-modal]')?.classList.contains('on'));
console.log('简介弹窗关闭:', modalOff);

console.log('errors:', errs.length ? errs : '无');
await b.close();