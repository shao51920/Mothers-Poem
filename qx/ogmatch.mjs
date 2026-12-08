import fs from 'node:fs';

// og 目录实际文件名
const ogFiles = fs.readdirSync('assets/og').filter(f => f.endsWith('.jpg'));
console.log('og 文件数:', ogFiles.length);
console.log('og 样例:', ogFiles.slice(0, 3));

// p/ 单页引用 og 的文件名
const pFiles = fs.readdirSync('p').filter(f => f.endsWith('.html'));
let mismatch = 0, checked = 0;
for (const f of pFiles) {
  const h = fs.readFileSync(`p/${f}`, 'utf8');
  const m = h.match(/og:image" content="[^"]*\/([^/"]+)"/);
  if (!m) continue;
  checked++;
  if (!ogFiles.includes(m[1])) { if (mismatch < 5) console.log('找不到 og:', m[1], '←', f); mismatch++; }
}
console.log('检查 p/ 页:', checked, 'og 缺失:', mismatch);

// 精选10首 og 引用
const ten = ['lijiang-changwan','yuhou-lantian','mumianhua','xiwang-jinqiu','ren-zai-taxiang','chongyang-siqin','hanlu','dongzhi-23','xianshi-aishushi','chongyang-xiangqiuguang'];
const tenMissing = ten.filter(s => !fs.existsSync(`assets/img/${s}-og.jpg`));
console.log('精选10首配图 OG 缺失:', tenMissing.length ? tenMissing : '无');