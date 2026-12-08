import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const list = raw;

const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/#[^#\n]+#/g, ' ')
  .replace(/https?:\/\/\S+/g, ' ')
  .replace(/[\u00a0\u200b\u3000]/g, ' ')
  .replace(/\r/g, '')
  .replace(/[^\S\n]+/g, ' ')
  .trim();

// 广义署名行
const SIGN = /^(?:[★*【\[(:]?[\s_\-.]*)(?:文|作者|为|我|诗)?\s*[\/／:：]?\s*严美珠(?:\s*[（(][^）)]*[）)])?\s*[★*】\]):：]?[\s_\-.]*$|^(?:文|作者)?[\/／:：]?严美珠\s*随笔?[\-—.．]*$|^对句\s*[:：]?\s*严美珠$/;
const SIGN_ANY = /严美珠/;

// 严格诗行：七言=7字+标点，五言=5字+标点
function verseType(line) {
  const t = line.replace(/[，。；！？、：""''（）()《》【】\s]/g, '');
  if (t.length === 7) return 7;
  if (t.length === 5) return 5;
  return 0;
}

const poems = [];
const seenKeys = new Set();

for (const item of list) {
  const text = clean(item.content);
  if (!SIGN_ANY.test(text)) continue;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) continue;

  const signIdx = lines.findIndex(l => SIGN.test(l));
  if (signIdx === -1) continue;

  const pre = lines.slice(0, signIdx);
  // 标题候选：署名前第一行，短、无句读
  let title = '';
  if (pre.length) {
    const t0 = pre[0].replace(/[\/／:：]\s*$/, '').replace(/^[★*\-_．.·\s]+|[★*\-_．.·\s]+$/g, '').trim();
    if (t0.length >= 2 && t0.length <= 14 && !/[，。；！？]/.test(t0)) title = t0;
  }

  // 正文候选：非署名非祝福行
  const candidates = lines.filter(l => !SIGN.test(l) && !/^(图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给|致|送给|送给)/.test(l));

  // 诗行
  const verseLines = candidates.filter(l => verseType(l) > 0);
  if (verseLines.length < 2) continue;

  // 全部诗行必须同为五言或七言（或 2/3 混合——词牌允许）
  const types = new Set(verseLines.map(verseType));
  const mixed = types.size > 1 && verseLines.length >= 3 && types.has(5) && types.has(7);
  // 过严则放宽：至少 2 行是同一言
  const count7 = verseLines.filter(l => verseType(l) === 7).length;
  const count5 = verseLines.filter(l => verseType(l) === 5).length;
  if (Math.max(count7, count5) < 2) continue;

  // 断句：如果原始正文有一行是 "xxx/yyy"（两诗行挤一行），拆开
  let body = verseLines.join('\n');

  // 去重
  const key = body.replace(/[，。；！？、\s]/g, '');
  if (seenKeys.has(key) || key.length < 16) continue;
  seenKeys.add(key);

  const ts = item.created_time * 1000;
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}年${pad(d.getMonth() + 1)}月${pad(d.getDate())}日`;

  poems.push({
    tid: item.tid,
    title: title || '(无题)',
    body,
    lines: verseLines,
    date,
    iso: new Date(ts).toISOString(),
    ts: item.created_time,
    author: '严美珠',
    comments: item.cmtnum || 0,
    pics: (item.pic || []).length,
    verses: verseLines.length,
    source: `https://user.qzone.qq.com/571920098/mood/${item.tid}`,
  });
}

poems.sort((a, b) => a.ts - b.ts);
console.log('严格过滤后诗作:', poems.length, '首');
console.log('年份:');
const yy = {};
for (const p of poems) yy[new Date(p.ts * 1000).getFullYear()] = (yy[new Date(p.ts * 1000).getFullYear()] || 0) + 1;
Object.entries(yy).sort((a, b) => a[0] - b[0]).forEach(([y, n]) => console.log(`  ${y}: ${n}`));

// 无题比例
const noTitle = poems.filter(p => p.title === '(无题)').length;
console.log('\n无题:', noTitle, '首');

fs.writeFileSync('content/poems-all.json', JSON.stringify(poems, null, 2), 'utf8');
console.log('已写入 content/poems-all.json (', Math.round(fs.readFileSync('content/poems-all.json', 'utf8').length / 1024), 'KB )');

// 输出一些样例供检查
console.log('\n=== 最近 12 首 ===');
poems.slice(-12).forEach(p => console.log(`[${p.date}] ${p.title} | ${p.body.split('\n')[0]}…(${p.verses}句)`));