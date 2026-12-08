import fs from 'node:fs';
// 用字体目录直接看文件名
const dirs = ['C:\\Windows\\Fonts', 'C:\\Users\\qingye\\AppData\\Local\\Microsoft\\Windows\\Fonts'];
const names = [];
for (const d of dirs) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) names.push(f);
}
const cjk = names.filter(n => /msyh|simsun|simhei|simkai|simfang|simli|stkai|stsong|stfang|stxing|sthupo|stliti|stxinwei|stzhongsong|stcaiyun|stxihei|stheit|deng|fz|sourcehan|noto|han|zhuan|seal/i.test(n));
console.log('=== CJK 字体文件 (' + cjk.length + ') ===');
cjk.sort().forEach(n => console.log('  ' + n));
console.log('\n=== 全部字体数量: ' + names.length + ' ===');
