import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/qingye/AppData/Roaming/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright-core');

const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().find(x => x.url().includes('user.qzone.qq.com'));

const gtk = await p.evaluate(() => {
  const m = document.cookie.match(/(?:^|;\s*)p_skey=([^;]+)/);
  let skey = decodeURIComponent(m[1]);
  let hash = 5381;
  for (let i = 0; i < skey.length; i++) hash += (hash << 5) + skey.charCodeAt(i);
  return hash & 0x7fffffff;
});

const blogid = 1471859644;
const tests = [
  `https://h5.qzone.qq.com/proxy/domain/b.qzone.qq.com/cgi-bin/blognew/blog_get_one?uin=846520878&hostUin=571920098&blogid=${blogid}&g_tk=${gtk}&format=jsonp`,
  `https://user.qzone.qq.com/proxy/domain/b.qzone.qq.com/cgi-bin/blognew/blog_get_one?uin=846520878&hostUin=571920098&blogid=${blogid}&g_tk=${gtk}&format=jsonp`,
  `https://user.qzone.qq.com/cgi-bin/blognew/blog_output_data?uin=846520878&hostUin=571920098&blogid=${blogid}&g_tk=${gtk}`,
];

for (const url of tests) {
  const r = await p.evaluate(async (u) => {
    try {
      const res = await fetch(u, { credentials: 'include' });
      const buf = await res.arrayBuffer();
      let t;
      try { t = new TextDecoder('gbk').decode(buf); } catch { t = new TextDecoder('utf-8').decode(buf); }
      return { status: res.status, len: t.length, head: t.slice(0, 700) };
    } catch (e) { return { err: String(e) }; }
  }, url);
  console.log('\n=====', url.slice(0, 110));
  console.log(JSON.stringify(r, null, 1));
}
await b.close();
