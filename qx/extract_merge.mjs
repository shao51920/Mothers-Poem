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

// 广义署名：文/严美珠、文/严美珠（梅州）、★严美珠★、严美珠随笔、对句:严美珠、严美珠(在行内被★包)
const SIGN = /^(?:(?:文|作者|为|我|诗)?\s*[\/／:：]?\s*)?[★*]?\s*严美珠\s*(?:[（(][^）)]*[）)])?\s*(?:随笔|诗词)?[\-—.．:：]?\s*[★*]?[，。,。]?$/;
const SIGN_INLINE = /严美珠/;

// 诗行判定：去标点后为 5 或 7 个字（兼容"两句挤一行"=10/14 字，拆分成两个诗行）
const PUNCT = /[，。；！？、：""''（）()《》【】\s]/g;
function verseParts(line) {
  const t = line.replace(PUNCT, '');
  if (t.length === 5 || t.length === 7) return [t];
  if (t.length === 10 || t.length === 14) {
    // 两句挤一行：按长度对半拆
    const half = t.length / 2;
    return [t.slice(0, half), t.slice(half)];
  }
  return null;
}

// 祝福/引用/说明行
const NOT_VERSE = /^(?:图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给|致|特别|因为).+$/;
const NOT_VERSE_S = /^(?:图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给|致|特别|因为)$/;

const poems = [];
const seenKeys = new Set();

for (const item of list) {
  const text = clean(item.content);
  if (!SIGN_INLINE.test(text)) continue;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) continue;

  // 找署名行（任意位置）
  const signIdx = lines.findIndex(l => SIGN.test(l));
  if (signIdx === -1) continue;

  const pre = lines.slice(0, signIdx);
  const post = lines.slice(signIdx + 1);

  // 标题：署名前第一行
  let title = '';
  if (pre.length) {
    const t0 = pre[0].replace(/[\/／:：]\s*$/, '').replace(/^[★*\-_．.·\s]+|[★*\-_．.·\s]+$/g, '').trim();
    if (t0.length >= 2 && t0.length <= 16 && !/[，。；！？]/.test(t0)) title = t0;
    // 标题也可能在正文后面（早期诗），从 pre 里找更合理的一个
    if (!title && pre.length > 1) {
      // pre 里第一个短行当标题
      for (let i = 0; i < pre.length; i++) {
        const c = pre[i].replace(/^[★*\-_．.·\s]+|[★*\-_．.·\s]+$/g, '').trim();
        if (c.length >= 2 && c.length <= 16 && !/[，。；！？]/.test(c)) { title = c; break; }
      }
    }
  }
  // post 末尾也可能有标题（如"3.12植树节随感/"）
  if (!title) {
    for (const l of [...post].reverse()) {
      const c = l.replace(/[\/／]\s*$/, '').replace(/^[★*\-_．.·\s]+|[★*\-_．.·\s]+$/g, '').trim();
      if (c.length >= 2 && c.length <= 16 && !/[，。；！？]/.test(c) && !SIGN.test(c)) { title = c; break; }
    }
  }

  // 正文：所有行里，能拆成 5/7 言诗行的
  const verseLines = [];
  // 已知标题/说明行集合（来自 pre/post 判定为标题的那一行 + 无标点短说明）
  for (const l of lines) {
    if (SIGN.test(l) || NOT_VERSE_S.test(l) || NOT_VERSE.test(l)) continue;
    // 标题行（无标点且与其相同文字出现在 pre/post 首行）剔除 —— 只保留纯诗行
    const isTitleLine = title && l.replace(/[\/／:：]\s*$/, '').replace(/^[★*\-_．.·\s]+|[★*\-_．.·\s]+$/g, '').trim() === title;
    if (isTitleLine) continue;
    // 说明性尾注（"假花生（决明子）"、"2016年父亲节"、"祝天下的父亲幸福" 这类）
    if (/[（(][^）)]{2,6}[）)]$/.test(l) && l.length <= 12) continue;
    if (/^(?:祝|愿|送给|献给)/.test(l)) continue;
    // 含链接残留
    if (/url\.cn|i\.y\.qq|y\.qq/i.test(l)) continue;
    const parts = verseParts(l);
    if (parts) verseLines.push(...parts);
  }
  if (verseLines.length < 2) continue;

  // 重建带标点正文：如果原行拆过，补上顿号分隔
  // 绝大多数情况是原样拼接即可，标点不影响阅读
  const body = verseLines.join('\n');

  const key = body.replace(/[，。；！？、\s]/g, '');
  if (seenKeys.has(key) || key.length < 12) continue;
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
console.log('综合提取:', poems.length, '首');
const yy = {};
for (const p of poems) yy[new Date(p.ts * 1000).getFullYear()] = (yy[new Date(p.ts * 1000).getFullYear()] || 0) + 1;
Object.entries(yy).sort((a, b) => a[0] - b[0]).forEach(([y, n]) => console.log(`  ${y}: ${n}`));

const noTitle = poems.filter(p => p.title === '(无题)').length;
console.log('无题:', noTitle);

fs.writeFileSync('content/poems-all.json', JSON.stringify(poems, null, 2), 'utf8');
console.log('已写入 (', Math.round(fs.readFileSync('content/poems-all.json', 'utf8').length / 1024), 'KB )');

console.log('\n=== 随机抽查 15 首 ===');
const idx = [0, 5, 12, 20, 35, 50, 70, 90, 110, 130, 150, 180, 210, 240, poems.length - 1];
for (const i of idx) {
  if (i >= poems.length) continue;
  const p = poems[i];
  console.log(`[${p.date}] ${p.title}${p.title === '(无题)' ? ' ⚠' : ''}\n   ${p.body.replace(/\n/g, ' / ')}`);
}