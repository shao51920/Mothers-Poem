import fs from 'node:fs';
import path from 'node:path';

const htmls = fs.readdirSync('.').filter(f => f.endsWith('.html'));
let bad = 0, checked = 0;
const seen = new Set();

for (const h of htmls) {
  const src = fs.readFileSync(h, 'utf8');
  const refs = [...src.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  for (const r of refs) {
    if (/^(https?:|data:|javascript:|mailto:|#)/.test(r)) continue;
    const clean = r.split('#')[0].split('?')[0];
    if (!clean) continue;
    const p = path.resolve(path.dirname(h), clean);
    checked++;
    const key = h + ' -> ' + clean;
    if (!fs.existsSync(p)) { console.log('MISSING', key); bad++; }
    else seen.add(clean);
  }
  // OG 绝对地址
  const og = src.match(/property="og:image" content="([^"]+)"/);
  if (og && !og[1].includes('YOUR-USER')) console.log('og abs:', h, og[1]);
}
console.log(`\nchecked ${checked} local refs, missing ${bad}`);

// 检查每首诗页列数与 data-lines 一致
for (const f of htmls) {
  const src = fs.readFileSync(f, 'utf8');
  const sec = src.match(/data-lines="([^"]+)"/);
  if (!sec) continue;
  const cols = (src.match(/<p class="col"/g) || []).length;
  const lines = JSON.parse(sec[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  if (cols !== lines.length) console.log('COL MISMATCH', f, cols, lines.length);
}
console.log('列数校验完成');

// 体积统计
const size = (p) => fs.statSync(p).size;
const assets = fs.readdirSync('assets/img').filter(f => f.endsWith('.webp') || f.endsWith('.jpg'));
let total = 0;
for (const a of assets) total += size('assets/img/' + a);
console.log(`assets/img: ${assets.length} files, ${(total / 1024 / 1024).toFixed(1)} MB`);
console.log('index.html', (size('index.html') / 1024).toFixed(0) + 'KB');