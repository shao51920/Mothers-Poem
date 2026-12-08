import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
// 找 date 字段不规范的
const odd = all.filter(p => !/^\d{4}年\d{2}月\d{2}日$/.test(p.date || ''));
console.log('date 不规范:', odd.length);
odd.slice(0, 15).forEach(p => console.log(`  [${p.tid}] ${JSON.stringify(p.date)} | ${p.title} | ${p.body.split('\n')[0]}`));