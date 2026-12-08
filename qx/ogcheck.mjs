import fs from 'node:fs';
const files = fs.readdirSync('p').filter(f => f.endsWith('.html'));
const ogs = {};
for (const f of files) {
  const h = fs.readFileSync(`p/${f}`, 'utf8');
  const m = h.match(/og:image" content="([^"]+)/);
  if (m) ogs[m[1]] = (ogs[m[1]] || 0) + 1;
}
console.log('p/ 单页 OG 图种类数:', Object.keys(ogs).length);
Object.entries(ogs).forEach(([u, n]) => console.log(' ', u.split('/').pop(), '×', n));