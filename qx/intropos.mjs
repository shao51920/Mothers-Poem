import fs from 'node:fs';
const idx = fs.readFileSync('index.html', 'utf8');
// intro-note 位置
const i = idx.indexOf('intro-note');
console.log('intro-note 在文件位置:', i);
// 看它前后文结构
const before = idx.slice(Math.max(0, i - 300), i);
const after = idx.slice(i, i + 300);
console.log('\n=== 前文 ===');
console.log(before.replace(/\s+/g, ' ').slice(-300));
console.log('\n=== intro-note 起 ===');
console.log(after.replace(/\s+/g, ' ').slice(0, 300));
console.log('\n=== main 标签位置 ===');
console.log('main 数量:', (idx.match(/<main/g) || []).length);
const m = idx.indexOf('<main');
console.log('第一个 main 与 intro 相对:', m < i ? 'main 在 intro 前' : 'intro 在 main 前');