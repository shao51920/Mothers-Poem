import fs from 'node:fs';

const file = 'content/poems-all.json';
const arr = JSON.parse(fs.readFileSync(file, 'utf8'));

// 明确的标注词（这些是诗体/来源/天气标注，不是标题主体）
const MARKS = new Set([
  '新韵', '平水韵', '七绝', '图意', '题图', '依图作', '藏头诗', ':@@', '2', '首',
  '晴天', '雨天', '下雨', '雨', '已似夏',
  '二〇一八', '二〇一九', '二〇二三年', '二〇二六年', '二〇一八晴天',
  '二〇一九年1月七日', '二〇一九年3月初八', '7月29', '中秋第三天',
  '照片有感', '随想', '小水休闲园',
]);

const changes = [];
for (const p of arr) {
  const t = (p.title || '').trim();
  if (!t.includes('·')) continue;
  const parts = t.split('·').map(x => x.trim()).filter(Boolean);
  if (parts.length < 2) continue;

  // 从后往前删标注
  const keep = [...parts];
  while (keep.length > 1 && MARKS.has(keep[keep.length - 1])) {
    keep.pop();
  }
  // 若主体仍含标注（中间位置），也去掉
  const cleaned = keep.filter((seg, i) => i === 0 || !MARKS.has(seg));

  const newTitle = cleaned.join('');
  if (newTitle && newTitle !== t) {
    changes.push({ tid: p.tid, old: t, new: newTitle });
    p.title = newTitle;
  }
}

fs.writeFileSync(file, JSON.stringify(arr, null, 2), 'utf8');

console.log('处理', changes.length, '个标题：\n');
for (const c of changes) {
  console.log(c.old.padEnd(30), '→', c.new);
}

// 剩余含中点的
const rest = arr.filter(p => (p.title || '').includes('·'));
console.log('\n剩余含中点:', rest.length);
rest.forEach(p => console.log('   ', p.title));