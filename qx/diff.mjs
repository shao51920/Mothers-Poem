import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const gotTids = new Set(all.map(p => p.tid));

const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\u00a0|\u200b|\u3000/g, ' ')
  .replace(/\r/g, '')
  .trim();

// 所有提到严美珠的
const signed = raw.filter(x => /严美珠/.test(clean(x.content)));
console.log('提及严美珠:', signed.length);

// 哪些没进 poems-all
const missed = signed.filter(x => !gotTids.has(x.tid));
console.log('没提取到的:', missed.length);

// 看没提取到的内容形态
const missedInfo = missed.map(x => {
  const t = clean(x.content);
  return {
    tid: x.tid,
    date: x.createTime,
    preview: t.slice(0, 150).replace(/\n/g, '⏎'),
  };
});

fs.writeFileSync('qx/missed.json', JSON.stringify(missedInfo, null, 1), 'utf8');
console.log('\n=== 漏掉的前 30 条 ===');
missedInfo.slice(0, 30).forEach(m => console.log(`[${m.date}] ${m.preview}`));