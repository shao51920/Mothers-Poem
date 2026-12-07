import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages();
for (const p of pages) {
  const u = p.url();
  if (u.startsWith('edge://sync-confirmation-dialog')) { await p.close(); continue; }
}
const qq = ctx.pages().find(p => p.url().includes('i.qq.com'));
if (qq) {
  await qq.bringToFront();
  await qq.waitForTimeout(1500);
  console.log('URL:', qq.url());
  console.log('TITLE:', await qq.title());
  const frames = qq.frames().map(f => f.url());
  console.log('FRAMES:', JSON.stringify(frames, null, 1));
  const hasQr = await qq.evaluate(() => {
    const t = document.body ? document.body.innerText.slice(0, 300) : '';
    return { text: t, imgs: document.images.length };
  }).catch(e => ({ err: String(e) }));
  console.log('PAGE:', JSON.stringify(hasQr).slice(0, 400));
}
await b.close();