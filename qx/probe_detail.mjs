import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));

const hits = [];
p.on('response', async (res) => {
  const u = res.url();
  if (!/blog|detail|content/i.test(u)) return;
  if (/\.(js|css|png|jpg|webp|gif|woff2?)(\?|$)/i.test(u)) return;
  let body = '';
  try {
    const buf = await res.body();
    let t;
    try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('gbk').decode(buf); }
    body = t.slice(0, 400);
  } catch (e) { body = '<no body>'; }
  hits.push({ url: u.slice(0, 220), status: res.status(), body });
});

await p.goto('https://user.qzone.qq.com/571920098/blog/1471859644', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(6000);
console.log('URL:', p.url(), '| title:', await p.title());
console.log('\n=== hits ===');
for (const h of hits) console.log(`\n[${h.status}] ${h.url}\n${h.body}`);
const txt = await p.evaluate(() => document.body.innerText.slice(0, 800));
console.log('\n=== visible text ===\n' + txt);
await b.close();
