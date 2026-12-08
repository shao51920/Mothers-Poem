import fs from 'node:fs';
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
for (const item of manifest) {
  const p = all.find(x => x.tid === item.tid);
  const isFeat = p && featured.has(p.slug);
  console.log(`${item.index.toString().padStart(2)} ${item.title.padEnd(16)} slug=${p ? p.slug : '?'} ${isFeat ? '【精选已有布局】' : ''}`);
}
console.log('\n精选10首 slug:', [...featured].join(', '));