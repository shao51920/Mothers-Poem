import fs from 'node:fs';
const list = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/[\u00a0\u200b\u3000]/g, ' ')
  .replace(/\r/g, '').trim();
for (const x of list) {
  const t = clean(x.content);
  if (/珠雪儿/.test(t)) console.log(`[${x.createTime}] ${x.tid}\n${t}\n---`);
}