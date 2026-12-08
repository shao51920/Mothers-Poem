import fs from 'node:fs';

// 从 poems-all.json 按标题/正文回填精选 10 首的 tid 和 source
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));

const bodyKeyOf = (s) => (s || '').replace(/[^一-龥]/g, '');
let filled = 0;
for (const p of poems) {
  if (p.tid) continue;
  const hit = all.find(a => a.title === p.title)
    || all.find(a => bodyKeyOf(a.body) === bodyKeyOf(p.body));
  if (hit) {
    p.tid = hit.tid;
    p.source = hit.source;
    filled++;
  }
}
fs.writeFileSync('content/poems.json', JSON.stringify(poems, null, 2), 'utf8');
console.log('回填 tid:', filled, '/', poems.length);
poems.forEach(p => console.log(`  ${p.slug.padEnd(26)} tid=${p.tid || '缺失!'}`));