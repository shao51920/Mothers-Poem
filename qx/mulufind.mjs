import fs from 'node:fs';
const p1 = fs.readFileSync('p/' + fs.readdirSync('p')[0], 'utf8');
// 找 ../mulu 上下文
const i = p1.indexOf('../mulu');
console.log('位置:', i);
console.log('上下文:', p1.slice(Math.max(0, i - 120), i + 80).replace(/\s+/g, ' '));
// 也搜 topbar 里的 mulu-link
const j = p1.indexOf('mulu-link');
console.log('\nmulu-link 位置:', j);
console.log('上下文:', p1.slice(Math.max(0, j - 60), j + 120).replace(/\s+/g, ' '));