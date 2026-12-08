import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
console.log('总数:', all.length);

// 1. 重复检查
const seen = new Set();
let dup = 0;
for (const p of all) {
  const k = p.body.replace(/[，。；！？、\s]/g, '');
  if (seen.has(k)) dup++;
  seen.add(k);
}
console.log('重复正文:', dup);

// 2. 字段完整性
let bad = 0;
for (const p of all) {
  if (!p.title || !p.body || !p.date || !p.ts) bad++;
}
console.log('缺字段:', bad);

// 3. 诗句字数检查（应绝大多数为 5/7 言）
const lens = {};
let odd = 0;
for (const p of all) {
  for (const l of p.lines || []) {
    const n = l.replace(/[，。；！？、：""''（）()《》【】\s]/g, '').length;
    lens[n] = (lens[n] || 0) + 1;
    if (n !== 5 && n !== 7) odd++;
  }
}
console.log('诗句长度分布:', JSON.stringify(lens));
console.log('非 5/7 言诗行数:', odd);

// 4. 无题样本抽查
console.log('\n=== 无题样本（前 12）===');
all.filter(p => p.title === '(无题)').slice(0, 12).forEach(p => console.log(`[${p.date}] ${p.body.replace(/\n/g, ' / ')}`));

// 5. 时间顺序验证
let sorted = true;
for (let i = 1; i < all.length; i++) if (all[i].ts < all[i - 1].ts) { sorted = false; break; }
console.log('\n时间升序:', sorted);

// 6. 早期/晚期各条
console.log('\n最早:', all[0].date, all[0].title, '|', all[0].body.split('\n')[0]);
console.log('最晚:', all[all.length - 1].date, all[all.length - 1].title);