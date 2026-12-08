import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));
if (!p) throw new Error('no qzone page: ' + ctx.pages().map(x => x.url()).join());

const gtk = await p.evaluate(() => {
  const m = document.cookie.match(/(?:^|;\s*)p_skey=([^;]+)/);
  let skey = decodeURIComponent(m[1]);
  let hash = 5381;
  for (let i = 0; i < skey.length; i++) hash += (hash << 5) + skey.charCodeAt(i);
  return hash & 0x7fffffff;
});
console.log('gtk', gtk);

const r = await p.evaluate(async (gtk) => {
  const url = `https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6?uin=571920098&ftype=0&sort=0&pos=0&num=5&replynum=0&g_tk=${gtk}&callback=_preloadCallback&code_version=1&format=jsonp&need_private_comment=1`;
  const res = await fetch(url, { credentials: 'include' });
  const buf = await res.arrayBuffer();
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('gbk').decode(buf); }
  return { status: res.status, len: t.length, head: t.slice(0, 3000) };
}, gtk);
console.log('status', r.status, 'len', r.len);
console.log(r.head);
await b.close();
