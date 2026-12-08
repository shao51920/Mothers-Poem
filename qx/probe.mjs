import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
console.log('PAGES:', ctx.pages().map(p => p.url()));
const p = ctx.pages().find(x => x.url().includes('qq.com')) || ctx.pages()[0];
await p.bringToFront();
await p.waitForLoadState('domcontentloaded').catch(() => {});
await p.waitForTimeout(2500);
console.log('URL:', p.url());
console.log('TITLE:', await p.title());
const info = await p.evaluate(() => ({
  text: (document.body ? document.body.innerText : '').slice(0, 1200),
  iframes: [...document.querySelectorAll('iframe')].map(f => f.src).slice(0, 20),
  links: [...document.querySelectorAll('a')].map(a => a.href).filter(h => /qzone|\/mood|blog/.test(h)).slice(0, 20),
}));
console.log('INFO:', JSON.stringify(info, null, 1));
console.log('FRAMES:', p.frames().map(f => f.url()));
await b.close();
