import fs from 'node:fs';
const m = fs.readFileSync('mulu.html', 'utf8');
const titles = [...m.matchAll(/mulu-title">([^<]+)</g)].map(x => x[1]);
const noT = titles.filter(t => t.includes('无题'));
const un = titles.filter(t => t.includes('无题') && !/^无题之/.test(t));
console.log('无题总数:', noT.length, '未编号残留:', un.length, un.slice(0, 5).join(','));
const nums = noT.map(t => (t.match(/无题之(.+)/) || [])[1]).filter(Boolean);
console.log('前15编号:', nums.slice(0, 15).join(' '));
console.log('最后5编号:', nums.slice(-5).join(' '));
// 检查重复
const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
console.log('重复编号:', dup.length ? dup : '无');