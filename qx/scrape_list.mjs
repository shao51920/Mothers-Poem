import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const HOST = '571920098';
const UIN = '846520878';
const OUT = 'qx/blogs.json';

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));
if (!p) throw new Error('no qzone page');

const gtk = await p.evaluate(() => {
  const m = document.cookie.match(/(?:^|;\s*)p_skey=([^;]+)/);
  let skey = decodeURIComponent(m[1]);
  let hash = 5381;
  for (let i = 0; i < skey.length; i++) hash += (hash << 5) + skey.charCodeAt(i);
  return hash & 0x7fffffff;
});

async function page(pos, num) {
  return await p.evaluate(async ({ pos, num, gtk, HOST, UIN }) => {
    const url = `https://h5.qzone.qq.com/proxy/domain/b.qzone.qq.com/cgi-bin/blognew/get_abs?hostUin=${HOST}&uin=${UIN}&blogType=0&statYear=&reqInfo=3&pos=${pos}&num=${num}&sortType=0&sourceType=0&ref=&g_tk=${gtk}&format=jsonp`;
    const r = await fetch(url, { credentials: 'include' });
    const buf = await r.arrayBuffer();
    let txt;
    try { txt = new TextDecoder('gbk').decode(buf); } catch (e) { txt = new TextDecoder('utf-8').decode(buf); }
    const m = txt.match(/^[^(]*\((.*)\)\s*;?\s*$/s);
    const json = JSON.parse(m ? m[1] : txt);
    return json;
  }, { pos, num, gtk, HOST, UIN });
}

const first = await page(0, 30);
const total = first.data.totalNum;
console.log('total:', total);

const all = [...first.data.list];
for (let pos = 30; pos < total; pos += 30) {
  const r = await page(pos, 30);
  const list = r.data.list || [];
  all.push(...list);
  process.stderr.write(`  pos=${pos} got=${list.length} acc=${all.length}\n`);
  if (!list.length) break;
  await new Promise(r => setTimeout(r, 350));
}

const seen = new Set();
const uniq = all.filter(x => (seen.has(x.blogId) ? false : (seen.add(x.blogId), true)));
console.log('collected:', uniq.length);
fs.writeFileSync(OUT, JSON.stringify(uniq, null, 2), 'utf8');

const cats = {};
for (const x of uniq) cats[x.cate] = (cats[x.cate] || 0) + 1;
console.log('\n=== categories ===');
Object.entries(cats).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`${v}\t${k}`));
await b.close();
