import fs from 'node:fs';

const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const cur = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));

// 找闲时爱书诗
console.log('=== poems-all.json 里的闲时爱书诗 ===');
all.filter(p => p.title.includes('闲时') || p.body.includes('少学')).forEach(p => {
  console.log(`tid: ${p.tid}`);
  console.log(`title: ${JSON.stringify(p.title)}`);
  console.log(`date: ${p.date}`);
  console.log(`body: ${JSON.stringify(p.body)}`);
  console.log('---');
});

console.log('\n=== poems.json（展示用）里的闲时爱书诗 ===');
cur.filter(p => p.title.includes('闲时') || p.body.includes('少学')).forEach(p => {
  console.log(`slug: ${p.slug}`);
  console.log(`title: ${JSON.stringify(p.title)}`);
  console.log(`body: ${JSON.stringify(p.body)}`);
  console.log('---');
});