import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));

await p.goto(`${BASE}/index.html`, { waitUntil: 'networkidle' });
await p.waitForTimeout(3000);
await p.screenshot({ path: 'shots4/v3-title-lijiang.png' });

// 检查标题字体与音乐按钮
const check = await p.evaluate(() => {
  const title = document.querySelector('.poem .title');
  const cs = title ? getComputedStyle(title) : null;
  const musicBtn = document.querySelector('[data-action="music"]');
  const sheetHint = null;
  return {
    titleFont: cs ? cs.fontFamily : null,
    titleWeight: cs ? cs.fontWeight : null,
    musicBtnText: musicBtn ? musicBtn.textContent.trim() : null,
    fontLoaded: document.fonts ? document.fonts.check('16px LXGWWenKaiTitle') : 'n/a',
    woff2Loaded: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.cssText && r.cssText.includes('LXGWWenKaiTitle')); } catch { return false; } }),
  };
});
console.log(JSON.stringify(check, null, 1));

// 点击音乐按钮测试
await p.click('[data-action="music"]');
await p.waitForTimeout(600);
const audioState = await p.evaluate(() => {
  const btn = document.querySelector('[data-action="music"]');
  const audios = [...document.querySelectorAll('audio')];
  return { btnOn: btn.classList.contains('on'), audioCount: audios.length, paused: audios[0] ? audios[0].paused : 'no-audio' };
});
console.log('音乐按钮点击后:', JSON.stringify(audioState));
await p.screenshot({ path: 'shots4/v3-music-btn.png' });

console.log('console errors:', errs.length ? errs : 'none');
await b.close();