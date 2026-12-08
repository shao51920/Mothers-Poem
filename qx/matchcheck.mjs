import fs from 'node:fs';

const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));

const bodyKeyOf = (s) => (s || '').replace(/[^一-龥]/g, '');
const slugById = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
console.log('poems.json 里有 tid 的:', poems.filter(p => p.tid).length, '/', poems.length);
console.log('poems.json 字段:', Object.keys(poems[0]).join(','));

// 精选 10 首在 all 里能否通过 tid 或正文匹配到
for (const f of poems) {
  const hitTid = slugById.get(f.tid);
  const byBody = all.find(a => bodyKeyOf(a.body) === bodyKeyOf(f.body));
  const byTitle = all.find(a => a.title === f.title);
  console.log(`${f.slug.padEnd(24)} tid命中=${!!hitTid} 正文命中=${!!byBody} 标题命中=${!!byTitle} all中标题=${byTitle ? byTitle.tid : '-'}`);
}