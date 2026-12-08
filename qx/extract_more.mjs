import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8')).msglist;
const list = raw;

const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/#[^#\n]+#/g, ' ')          // 话题标签
  .replace(/https?:\/\/\S+/g, ' ')     // 链接
  .replace(/[\u00a0\u200b\u3000]/g, ' ')
  .replace(/\r/g, '')
  .replace(/[^\S\n]+/g, ' ')
  .trim();

// 广义署名行：各种包围符号
const SIGN = /^(?<dots>[★*【\[(:]?[\s_\-.]*)(文|作者|为|我|诗)?\s*[\/／:：]?\s*严美珠(?<suffix>[^，。,。\n]*)[★*】\]):：]?[\s_\-.]*$|^[★*]?(文|作者)?[\/／:：]?严美珠[★*]?[^，。,。\n]{0,6}$|^对句\s*[:：]?\s*严美珠$/;
const SIGN_ANY = /严美珠/;

// 诗行判定：以标点结尾，去标点 5/7 言
function isVerse(line) {
  const t = line.replace(/[，。；！？、：""''（）()\s]/g, '');
  return t.length >= 8 && t.length <= 30 && t.length % 2 === 0;
}

const poems = [];
const seenKeys = new Set();

for (const item of list) {
  const text = clean(item.content);
  if (!SIGN_ANY.test(text)) continue;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) continue;

  // 找署名行（任意位置）
  const signIdx = lines.findIndex(l => SIGN.test(l));
  if (signIdx === -1) continue;

  // 正文候选：全部行，去掉署名+明显的祝福/链接/前置说明
  const pre = lines.slice(0, signIdx);
  const post = lines.slice(signIdx + 1);
  const others = [...pre.slice(0, -1), ...post]; // pre 最后一行可能是标题

  // 标题：pre 第一行（无标点且短）
  const titleCand = pre.length ? pre[0] : '';
  const title = titleCand && titleCand.length < 20 && !/[，。；！？]/.test(titleCand)
    ? titleCand.replace(/[\/／:：]\s*$/,'').replace(/^[★*\-_．.]+|[★*\-_．.]+$/g,'').trim()
    : '(无题)';

  // 正文：从所有行里筛诗行（在大段 prose 里也能抓)
  const candidates = lines.filter(l => !SIGN.test(l) && !/^(图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享|出句|对句|有人|送给|献给|致)/.test(l));
  const verseLines = candidates.filter(isVerse);
  const proseLines = candidates.filter(l => !isVerse(l) && l.length > 4);

  // 判定：至少 2 个诗行 = 一首诗
  if (verseLines.length < 2) continue;

  // 正文 = 诗行 + 紧邻的小注（如"假花生（决明子）""2016年父亲节"）
  let body = verseLines.join('\n');

  // 去重键
  const key = body.replace(/[，。；！？、\s]/g, '');
  if (seenKeys.has(key)) continue;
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
    source: `https://user.qzone.qq.com/571920098/mood/${item.tid}`,
  });
}

// 按时间升序
poems.sort((a, b) => a.ts - b.ts);

// 合并已有的 poems-all（避免重复）
const existing = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const allMap = new Map(existing.map(p => [p.tid + '|' + p.body.replace(/[，。；！？、\s]/g,''), p]));
poems.forEach(p => { const k = p.tid + '|' + p.body.replace(/[，。；！？、\s]/g,''); if (!allMap.has(k)) allMap.set(p.tid, p); });

// 重建
const merged = [];
const seenFinal = new Set();
for (const p of allMap.values()) {
  const k = p.body.replace(/[，。；！？、\s]/g,'');
  if (seenFinal.has(k)) continue;
  seenFinal.add(k);
  merged.push(p);
}
merged.sort((a, b) => a.ts - b.ts);

console.log('新增(独立补充):', poems.length);
console.log('合并后总数:', merged.length);
console.log('年份:');
const yy = {};
for (const p of merged) yy[new Date(p.ts*1000).getFullYear()] = (yy[new Date(p.ts*1000).getFullYear()]||0)+1;
Object.entries(yy).sort((a,b)=>a[0]-b[0]).forEach(([y,n])=>console.log(`  ${y}: ${n}`));

fs.writeFileSync('content/poems-all.json', JSON.stringify(merged, null, 2), 'utf8');
console.log('\n=== 新增的 5 例 ===');
poems.slice(0, 5).forEach(p => console.log(`[${p.date}] ${p.title} | ${p.body.replace(/\n/g,' / ')}`));
console.log('\n=== 总数行数 ===');
console.log('data 文件 KB:', Math.round(fs.readFileSync('content/poems-all.json', 'utf8').length / 1024));