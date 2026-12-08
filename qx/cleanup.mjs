import fs from 'node:fs';

const files = ['content/poems-all.json', 'content/poems.json'];
const report = { dupRemoved: [], bracketFixed: [] };

// 括号 → 中间点（·）
// 全角（）、半角()、方括号【】[]、书名号《》都转成 ·
function fixBrackets(s) {
  if (!s) return s;
  return s
    .replace(/[（(]/g, '·')
    .replace(/[）)]/g, '·')
    .replace(/[【\[]/g, '·')
    .replace(/[】\]]/g, '·')
    .replace(/《/g, '·')
    .replace(/》/g, '·')
    .replace(/·{2,}/g, '·')          // 连续点合并
    .replace(/^·|·$/g, '')            // 首尾点去掉
    .replace(/·(?=[，。；！？、,.;!?\s])/g, '') // 点紧跟标点时去掉
    .replace(/(?<=[，。；！？、,.;!?\s])·/g, '');
}

const norm = s => (s || '').replace(/[，。；！？、\s（）()【】\[\]《》·\/;:]/g, '');

for (const file of files) {
  const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const p of arr) {
    // 1. 去括号
    const oldTitle = p.title || '';
    const oldBody = p.body || '';
    p.title = fixBrackets(oldTitle);
    p.body = fixBrackets(oldBody);
    if (p.title !== oldTitle || p.body !== oldBody) {
      report.bracketFixed.push({ file, tid: p.tid, from: oldTitle, to: p.title });
    }

    // 2. 删除 body 首行与标题重复的行
    const lines = (p.body || '').split('\n');
    if (lines.length > 1 && norm(lines[0]) === norm(p.title) && norm(p.title).length > 1) {
      report.dupRemoved.push({ file, tid: p.tid, title: p.title, removed: lines[0].trim() });
      p.body = lines.slice(1).join('\n').replace(/^\n+/, '');
    }
  }
  fs.writeFileSync(file, JSON.stringify(arr, null, 2), 'utf8');
}

console.log('删除重复标题行:', report.dupRemoved.length, '处');
report.dupRemoved.slice(0, 12).forEach(d => console.log('   -', d.title, '← 删「' + d.removed + '」'));
console.log('\n括号替换:', report.bracketFixed.length, '处');
report.bracketFixed.slice(0, 20).forEach(d => console.log('   -', d.from, '→', d.to));