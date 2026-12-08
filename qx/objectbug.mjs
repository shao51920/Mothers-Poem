import fs from 'node:fs';
// 找 slug 是 [object Object] 或异常的
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const odd = all.filter(p => typeof p.slug !== 'string' || p.slug.includes('object') || p.slug.startsWith('p-') === false && !/^[a-z0-9-]+$/.test(p.slug));
console.log('异常 slug:', odd.length);
odd.slice(0, 10).forEach(p => console.log(JSON.stringify(p).slice(0, 200)));

// p/ 目录里实际生成的文件
const files = fs.readdirSync('p').filter(f => f.endsWith('.html'));
console.log('\np/ 文件数:', files.length);
console.log('含 object:', files.filter(f => f.includes('object')));

// 对比 mulu 里 425 个 p/ 链接 vs 实际 p/ 文件
const mulu = fs.readFileSync('mulu.html', 'utf8');
const pLinks = [...mulu.matchAll(/href="(p\/[^"]+)"/g)].map(m => m[1]);
const linkSet = new Set(pLinks);
const fileSet = new Set(files);
const onlyFiles = [...fileSet].filter(f => !linkSet.has(f));
const onlyLinks = [...linkSet].filter(l => !fileSet.has(l));
console.log('\n链接数:', pLinks.length, '文件数:', files.length);
console.log('仅有文件(不在链接):', onlyFiles.length ? onlyFiles.slice(0, 8) : '无');
console.log('仅有链接(无文件):', onlyLinks.length ? onlyLinks.slice(0, 8) : '无');