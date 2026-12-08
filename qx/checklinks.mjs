import fs from 'node:fs';
import path from 'node:path';

const mulu = fs.readFileSync('mulu.html', 'utf8');
const links = [...mulu.matchAll(/href="([^"]+\.html)"/g)].map(m => m[1]);
const uniqLinks = [...new Set(links)].filter(l => l !== '404.html');
console.log('mulu 链接总数:', links.length, '去重:', uniqLinks.length);

let missing = 0;
for (const l of uniqLinks) {
  if (!fs.existsSync(l)) { console.log('缺失:', l); missing++; }
}
console.log('缺失链接:', missing);

// p/ 目录实际文件数
const pFiles = fs.readdirSync('p').filter(f => f.endsWith('.html'));
console.log('p/ 文件数:', pFiles.length);

// 检查 mulu 里指向 p/ 的链接是否都能对上
const pLinks = uniqLinks.filter(l => l.startsWith('p/'));
const pMissing = pLinks.filter(l => !fs.existsSync(l));
console.log('目录指向 p/ 的链接:', pLinks.length, '缺失:', pMissing.length);
if (pMissing.length) pMissing.slice(0, 10).forEach(l => console.log('  ✗', l));

// 精选 10 首的 slug 是否都有文件
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const missFeat = poems.filter(p => !fs.existsSync(`${p.slug}.html`));
console.log('精选页缺失:', missFeat.length ? missFeat.map(p => p.slug).join(',') : '无');

// 统计 poemsAll 里 slug 分布
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const dup = all.filter((p, i) => all.findIndex(q => q.slug === p.slug) !== i);
console.log('poemsAll slug 重复:', dup.length ? dup.map(p => p.slug).join(',') : '无');