import fs from 'node:fs';
import path from 'node:path';

const manifest = JSON.parse(fs.readFileSync('2026年全部19首诗配图/2026诗作配图清单.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const featured = new Set(poems.map(p => p.slug));
const slugByTid = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
const bodyKey = s => (s || '').replace(/[^一-龥]/g, '');
const bodyToSlug = new Map(poems.map(p => [bodyKey(p.body), p.slug]));
for (const p of all) {
  if (p.slug) continue;
  p.slug = slugByTid.get(p.tid) || bodyToSlug.get(bodyKey(p.body)) || `p-${p.tid}`;
}

fs.mkdirSync('img', { recursive: true });
let copied = 0;
for (const item of manifest) {
  const p = all.find(x => x.tid === item.tid);
  if (!p) { console.log('! 找不到:', item.title); continue; }
  // 精选的重阳享秋光已有自己的 AI 图，跳过（避免覆盖）；其余 18 首拷贝
  if (featured.has(p.slug) && p.slug !== 'chongyang-xiangqiuguang') continue;
  if (p.slug === 'chongyang-xiangqiuguang') { console.log('跳过(已有精选图):', p.slug); continue; }
  const src = path.join('2026年全部19首诗配图', item.file);
  const dst = path.join('img', p.slug + '.webp');
  fs.copyFileSync(src, dst);
  copied++;
  console.log(`✓ ${item.title} → img/${p.slug}.webp`);
}
console.log('拷贝完成:', copied, '张');