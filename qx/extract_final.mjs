import fs from 'node:fs';

const list = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;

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

// 两个署名：珠雪儿（网名，2012-2015）、严美珠（真名，2015起）
// 变体：**珠雪儿**、*珠雪儿*、～珠雪儿~、^O^珠雪儿^O^、珠雪儿随笔、珠雪儿习作、文字**珠雪儿**、文/严美珠（梅州）、★严美珠★、严美珠随笔-.-、对句:严美珠 等
const SIGN = /^(?:(?:文|作者|为|我|诗|文字|习作)?\s*[\/／:：]?\s*)?[★*~^【\[(:．.\-]*\s*(?:珠雪儿|严美珠)\s*(?:[（(][^）)]*[）)])?\s*(?:随笔|诗词|习作)?[\-—.．:：~^★*）)\]】]*$/;
const SIGN_INLINE = /(珠雪儿|严美珠)/;
const SIGN_NAME = /(珠雪儿|严美珠)/;

// 诗行：含句读标点，去标点后拆分为 5 或 7 字（两句挤一行则 10/14 拆半）
// 保留原标点与藏头【】标记
const HAS_PUNCT = /[，。；！？]/;
const PUNCT_CHARS = new Set(`，。；！？、：""''（）()《》【】`.split(''));
function splitLine(line) {
  const chars = [...line];
  const validIdx = [];
  chars.forEach((c, i) => { if (!PUNCT_CHARS.has(c) && !/\s/.test(c)) validIdx.push(i); });
  const len = validIdx.length;
  if (len === 5 || len === 7) return [line.trim()];
  if (len !== 10 && len !== 14) return null;
  const half = len / 2;
  const cut1 = validIdx[half - 1] + 1;
  let first = line.slice(0, cut1).trim();
  let second = line.slice(cut1).trim();
  // 逗号被切到第二行开头时，挪回第一行末尾（保持句读在诗行内）
  const leadPunct = second.match(/^[，。；！？、]/);
  if (leadPunct) {
    first += leadPunct[0];
    second = second.slice(1).trim();
  }
  return [first, second];
}

// 藏头标记检测：行首是 "某】"（如"中】年越觉越重情"）
const HIDDEN_HEAD = /^([^】\s])\]?/;

// 祝福/说明/引用行
const TAIL_S = /^(?:图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给|致|特别|因为)$/;
const TAIL_L = /^(?:图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给).+$/;

const poems = [];
const seenKeys = new Set();

for (const item of list) {
  const text = clean(item.content);
  if (!SIGN_INLINE.test(text)) continue;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) continue;

  const signIdx = lines.findIndex(l => SIGN.test(l));
  if (signIdx === -1) continue;

  const pre = lines.slice(0, signIdx);
  const post = lines.slice(signIdx + 1);

  // ---- 诗行：所有行中带句读的 5/7 言 ----
  const verseLines = [];
  for (const l of lines) {
    if (SIGN.test(l) || TAIL_S.test(l) || TAIL_L.test(l)) continue;
    if (/url\.cn|i\.y\.qq|y\.qq/i.test(l)) continue;
    if (l.length > 45) continue;              // 长散文行跳过
    const parts = splitLine(l);
    if (parts) verseLines.push(...parts);
  }
  if (verseLines.length < 2) continue;

  // ---- 标题：署名前第一个"短、无句读、非祝福"行 ----
  const cleanTitle = (s) => s.replace(/[\/／:：]\s*$/, '').replace(/^[★*\-_．.·~^【\[ ]+|[★*\-_．.·~^】\] ]+$/g, '').trim();
  let title = '';
  for (const l of pre) {
    const c = cleanTitle(l);
    if (!c) continue;
    if (TAIL_S.test(c) || TAIL_L.test(c) || /^[0-9０-９]{4}年/.test(c)) continue;
    if (c.length >= 2 && c.length <= 18 && !HAS_PUNCT.test(c)) { title = c; break; }
  }
  if (!title) {
    for (const l of post) {
      const c = cleanTitle(l);
      if (c.length >= 2 && c.length <= 18 && !HAS_PUNCT.test(c) && !SIGN.test(c)) { title = c; break; }
    }
  }

  // ---- 藏头诗自动补标题：仅当诗行首字带【】标记时连词（如"中】年…秋】见…"→"中秋…"） ----
  if (!title || title === '(无题)') {
    // 检查是否带藏头标记
    const allHidden = verseLines.length >= 4 && verseLines.every(l => /^[^】\s]】/.test(l.trim()));
    if (allHidden) {
      const firsts = verseLines.map(l => l.trim()[0]).join('');
      if (firsts.length >= 4 && firsts.length <= 8) title = firsts;
    }
  }

  // 去重（只用汉字部分）
  const body = verseLines.join('\n');
  const hanzOnly = body.replace(/[^一-龥]/g, '');
  const key = hanzOnly;
  if (seenKeys.has(key) || hanzOnly.length < 12) continue;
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
    signature: SIGN_NAME.test(text) ? (text.match(SIGN_NAME)[1]) : '',
    comments: item.cmtnum || 0,
    pics: (item.pic || []).length,
    verses: verseLines.length,
    source: `https://user.qzone.qq.com/571920098/mood/${item.tid}`,
  });
}

poems.sort((a, b) => a.ts - b.ts);
console.log('全量提取:', poems.length, '首');
console.log('含"珠雪儿"署名:', poems.filter(p => p.signature === '珠雪儿').length);
const yy = {};
for (const p of poems) yy[new Date(p.ts * 1000).getFullYear()] = (yy[new Date(p.ts * 1000).getFullYear()] || 0) + 1;
Object.entries(yy).sort((a, b) => a[0] - b[0]).forEach(([y, n]) => console.log(`  ${y}: ${n} 首`));
const noTitle = poems.filter(p => p.title === '(无题)').length;
console.log('无题:', noTitle);

fs.writeFileSync('content/poems-all.json', JSON.stringify(poems, null, 2), 'utf8');
console.log('已写入 content/poems-all.json (', Math.round(fs.readFileSync('content/poems-all.json', 'utf8').length / 1024), 'KB )');

console.log('\n=== 抽样（按时间）===');
const idx = [0, 2, 5, 10, 20, 40, 70, 100, 140, 180, 220, 260, 300, poems.length - 1];
for (const i of idx) {
  if (i >= poems.length) continue;
  const p = poems[i];
  console.log(`[${p.date}] ${p.title}${p.title === '(无题)' ? ' ⚠' : ''} (${p.signature})\n   ${p.body.replace(/\n/g, ' / ')}`);
}