import fs from 'node:fs';
const featured = new Set(JSON.parse(fs.readFileSync('content/poems.json', 'utf8')).map(p => p.slug));
console.log('精选 slug 集合:', [...featured]);
const pf = fs.readdirSync('assets/og').filter(f => f.endsWith('.jpg'));
console.log('OG 文字卡数:', pf.length);
console.log('样例:', pf.slice(0, 5));
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const featSlugs = [...featured];
// 检查有没有覆盖精选名的 OG（不该有 lijiang-changwan-og.jpg 之类）
const overlap = pf.filter(f => featSlugs.some(s => f.startsWith(s) || f === `${s}.jpg`));
console.log('覆盖精选名的文字卡:', overlap.length ? overlap : '无');
// 检查是否已有配图 OG（assets/img/x-og.jpg）
const haveImg = all.filter(p => fs.existsSync(`assets/img/${p.slug}-og.jpg`));
console.log('有配图 OG 的诗数:', haveImg.length, haveImg.map(p => p.slug).join(','));