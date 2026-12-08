import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));

// 统计 slug 分布
const bySlug = {};
for (const p of all) {
  bySlug[p.slug] = (bySlug[p.slug] || 0) + 1;
}
const dups = Object.entries(bySlug).filter(([, n]) => n > 1);
console.log('总条数:', all.length);
console.log('独特 slug:', Object.keys(bySlug).length);
console.log('重复 slug 数:', dups.length);
console.log('\n=== 重复的 slug（前 20）===');
dups.slice(0, 20).forEach(([s, n]) => console.log(`  ${s}: ${n} 条`));

// 无 tid 的数量
const noTid = all.filter(p => !p.tid);
console.log('\n无 tid 条数:', noTid.length);

// 有 tid 的重复情况
const tidMap = new Map();
for (const p of all) if (p.tid) tidMap.set(p.tid, (tidMap.get(p.tid) || 0) + 1);
const tidDups = [...tidMap.entries()].filter(([, n]) => n > 1);
console.log('tid 重复数:', tidDups.length);

// slug 归属 tid 是否都是 slugById 命中才有名
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const known = new Set(poems.map(p => p.slug));
const allSlugs = new Set(all.map(p => p.slug));
const unknown = [...allSlugs].filter(s => !known.has(s));
console.log('非精选 slug 数:', unknown.length, '（其中 p-undefined 样式:', unknown.filter(s => /^p-/.test(s)).length, '）');
console.log('样例:', unknown.slice(0, 8));