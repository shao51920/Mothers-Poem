import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const HOST = '571920098';
const UIN = '846520878';
const NUM = 20;
const OUT = 'qx/shuoshuo.json';

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const qz = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));
if (!qz) throw new Error('no qzone page: ' + ctx.pages().map(x => x.url()).join(' | '));

const cookies = await ctx.cookies('https://user.qzone.qq.com');
const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
const pskey = cookies.find(c => c.name === 'p_skey');
let skey = pskey.value;
let hash = 5381;
for (let i = 0; i < skey.length; i++) hash += (hash << 5) + skey.charCodeAt(i);
const gtk = hash & 0x7fffffff;
console.log('cookies:', cookies.length, 'gtk:', gtk);

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0';

async function fetchPage(pos, tries = 4) {
  const url = `https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6?uin=${HOST}&ftype=0&sort=0&pos=${pos}&num=${NUM}&replynum=0&g_tk=${gtk}&callback=_preloadCallback&code_version=1&format=jsonp&need_private_comment=1`;
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { Cookie: cookieHeader, Referer: `https://user.qzone.qq.com/${HOST}`, 'User-Agent': UA } });
      const buf = Buffer.from(await res.arrayBuffer());
      let t;
      try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('gbk').decode(buf); }
      const m = t.match(/^[^(]*\((.*)\)\s*;?\s*$/s);
      const json = JSON.parse(m ? m[1] : t);
      if (json.code !== 0) throw new Error('code=' + json.code + ' msg=' + json.message);
      return json;
    } catch (e) {
      lastErr = e;
      await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw lastErr;
}

const first = await fetchPage(0);
const total = first.total || 0;
console.log('total:', total);
const all = [...(first.msglist || [])];

for (let pos = NUM; pos < total; pos += NUM) {
  const r = await fetchPage(pos);
  const list = r.msglist || [];
  if (!list.length) { console.log(`pos=${pos} empty, stop`); break; }
  all.push(...list);
  if (pos % 200 < NUM) console.log(`pos=${pos} acc=${all.length}`);
  await new Promise(r2 => setTimeout(r2, 420));
}

const seen = new Set();
const uniq = all.filter(x => {
  const k = x.tid || (x.created_time + '|' + (x.content || '').slice(0, 16));
  if (seen.has(k)) return false;
  seen.add(k); return true;
});
console.log('collected unique:', uniq.length);
fs.writeFileSync(OUT, JSON.stringify({ host: HOST, total, fetchedAt: new Date().toISOString(), msglist: uniq }, null, 1), 'utf8');
console.log('written', OUT);
await b.close();
