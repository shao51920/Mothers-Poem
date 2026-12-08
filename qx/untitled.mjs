import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
// 找标题里含"无题"但没被编号的
const unnumbered = all.filter(p => p.title && p.title.includes('无题') && !/^无题之/.test(p.title));
console.log('含"无题"但未编号:', unnumbered.length);
unnumbered.slice(0, 20).forEach(p => console.log(`  [${p.date}] "${p.title}" | ${p.body.split('\n')[0]}`));

// 也看看 build 改完的内存状态（从 mulu.html 看）
const m = fs.readFileSync('mulu.html', 'utf8');
const titles = [...m.matchAll(/mulu-title">([^<]+)</g)].map(x => x[1]);
const untitledLeft = titles.filter(t => t.includes('无题') && !/^无题之/.test(t));
console.log('\nmulu 里未编号无题:', untitledLeft.length ? untitledLeft.slice(0, 10) : '无');