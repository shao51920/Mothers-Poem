import fs from 'node:fs';

const file = 'content/poems-all.json';
const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
const log = [];

// 1. 标题为 "1" 且 body 首行像标题 → 用首行当标题
for (const p of arr) {
  if ((p.title || '').trim() !== '1') continue;
  const lines = (p.body || '').split('\n');
  const first = (lines[0] || '').trim();
  // 首行不含标点、字数 2-12，且不以逗号句号结尾 → 当标题
  if (first && !/[，。；！？、,.;!?]$/.test(first) && first.length >= 2 && first.length <= 12) {
    log.push({ tid: p.tid, from: '1', to: first, removed: first });
    p.title = first;
    p.body = lines.slice(1).join('\n').replace(/^\n+/, '');
  }
}

// 2. body 首行是 "xxx/2018"、"xxx/二〇一八" 这类标注行 → 删除
for (const p of arr) {
  const lines = (p.body || '').split('\n');
  const first = (lines[0] || '').trim();
  if (/^[^，。；！？]{1,14}[\/／](20\d{2}|二〇[\d一二三四五六七八九〇]+)$/.test(first)) {
    log.push({ tid: p.tid, title: p.title, removedMark: first });
    p.body = lines.slice(1).join('\n').replace(/^\n+/, '');
  }
}

fs.writeFileSync(file, JSON.stringify(arr, null, 2), 'utf8');
console.log('处理记录:');
for (const l of log) console.log(' ', JSON.stringify(l));

// 验证
const after = JSON.parse(fs.readFileSync(file, 'utf8'));
console.log('\n剩余标题为纯数字的:', after.filter(p => /^\d+$/.test((p.title || '').trim())).length);
console.log('剩余首行带 /2018 的:', after.filter(p => /^[^，。；！？]{1,14}[\/／](20\d{2}|二〇\d+)$/.test(((p.body || '').split('\n')[0] || '').trim())).length);