import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));

const gtk = await p.evaluate(() => {
  const m = document.cookie.match(/(?:^|;\s*)p_skey=([^;]+)/) || document.cookie.match(/(?:^|;\s*)skey=([^;]+)/);
  if (!m) return { err: 'no skey', cookie: document.cookie.slice(0, 200) };
  let skey = decodeURIComponent(m[1]);
  let hash = 5381;
  for (let i = 0; i < skey.length; i++) hash += (hash << 5) + skey.charCodeAt(i);
  return { gtk: hash & 0x7fffffff, skeyHead: skey.slice(0, 4), len: skey.length };
});
console.log('GTK:', JSON.stringify(gtk));

const res = await p.evaluate(async (gtkVal) => {
  const url = `https://h5.qzone.qq.com/proxy/domain/b.qzone.qq.com/cgi-bin/blognew/get_abs?hostUin=571920098&uin=846520878&blogType=0&statYear=&reqInfo=3&pos=0&num=3&sortType=0&sourceType=0&ref=&g_tk=${gtkVal}&format=jsonp`;
  const r = await fetch(url, { credentials: 'include' });
  const t = await r.text();
  return { status: r.status, head: t.slice(0, 3000) };
}, gtk.gtk);
console.log('STATUS:', res.status);
console.log('BODY:', res.head);
fs.writeFileSync('qx/probe_abs.txt', JSON.stringify(res, null, 1), 'utf8');
await b.close();
