import fs from 'node:fs';
const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;

// 闲时爱书诗 tid: e2ce162261dc235ba25f0600
const item = raw.find(x => x.tid === 'e2ce162261dc235ba25f0600');
if (item) {
  console.log('=== 原始说说内容 ===');
  console.log(item.content);
  console.log('\n=== createTime:', item.createTime);
} else {
  console.log('未找到该 tid');
}

// 也看看 poems-all 里的完整记录
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const p = all.find(x => x.tid === 'e2ce162261dc235ba25f0600');
console.log('\n=== poems-all.json 中的记录 ===');
console.log(JSON.stringify(p, null, 2));