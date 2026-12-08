import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE = 'http://127.0.0.1:4319';
const b = await chromium.launch({ executablePath: EDGE, headless: true });

// 微信内置浏览器 UA
const ctx = await b.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.44(0x18002c2c) NetType/WIFI Language/zh_CN',
});
const p = await ctx.newPage();
await p.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await p.waitForTimeout(2200);
await p.click('[data-action="share"]');
await p.waitForTimeout(600);
const shown = await p.evaluate(() => {
  const t = document.querySelector('.wx-tip');
  return t ? { on: t.classList.contains('on'), text: t.innerText.replace(/\n+/g, ' | ') } : null;
});
console.log('wx overlay:', JSON.stringify(shown));
await p.screenshot({ path: 'shots3/m5-wxtip.png' });
await p.click('.wx-tip .close');
await p.waitForTimeout(300);
const closed = await p.evaluate(() => !document.querySelector('.wx-tip')?.classList.contains('on'));
console.log('closed ok:', closed);

// 非微信：剪贴板兜底
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
const p2 = await ctx2.newPage();
await p2.goto(BASE + '/index.html', { waitUntil: 'networkidle' });
await p2.waitForTimeout(1800);
await p2.click('[data-action="share"]');
await p2.waitForTimeout(700);
const t = await p2.evaluate(() => document.querySelector('.toast')?.textContent || '');
const clip = await p2.evaluate(() => navigator.clipboard.readText().catch(() => 'NO'));
console.log('toast:', t, '| clip:', String(clip).slice(0, 120));

await b.close();