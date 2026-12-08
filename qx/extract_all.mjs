import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('qx/shuoshuo.json', 'utf8'));
const list = raw.msglist || [];
console.log('说说总条数:', list.length);

// 清洗文本
const clean = (s) => (s || '')
  .replace(/\[em\]e\d+\[\/em\]/g, '')
  .replace(/\[img\][\s\S]*?\[\/img\]/g, '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/\u00a0|\u200b|\u3000/g, ' ')
  .replace(/\r/g, '')
  .trim();

// 署名行：文/严美珠、严美珠、文严美珠、(严美珠)、文/严美珠（梅州）、为/严美珠、我/严美珠 等
const SIGN = /^[（(]?\s*(文|作者|为|我|诗)?\s*[\/／:：]?\s*严美珠\s*[（(]?[^）)]*[）)]?\s*$/;
const SIGN_ANY = /严美珠/;

// 祝福/引用尾巴
const TAIL = /^(图片|图|photo|来源|转|引|祝|愿|感谢|谢谢|点击|更多|点击此处|原文|音乐|视频|歌曲|歌词|收藏|分享)/;

// 诗句判定：以 ，。；！？ 结尾，去标点后 5/7 字占多数
function isVerse(line) {
  const t = line.replace(/[，。；！？、：""''（）\s]/g, '');
  if (t.length < 8 || t.length > 30) return false;
  return t.length % 2 === 0; // 五言/七言都是偶数
}

const poems = [];
const seen = new Set(); // 按正文去重

for (const item of list) {
  const text = clean(item.content);
  if (!SIGN_ANY.test(text)) continue;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length < 2) continue;

  // 找署名行位置
  const signIdx = lines.findIndex(l => SIGN.test(l.replace(/[（(（.]/g, '').trim()) || SIGN.test(l));
  if (signIdx === -1) continue;

  // 标题 = 署名前的第一行（若有）
  const preLines = lines.slice(0, signIdx);
  const title = preLines.length ? preLines[0].replace(/[\/／]\s*$/, '').replace(/\s*[\/／].*$/, '').trim() : '';
  const title2 = preLines.length ? preLines.join(' ') : '';

  // 正文 = 署名后
  const postLines = lines.slice(signIdx + 1).filter(l => !TAIL.test(l) && l.length > 0);
  if (postLines.length < 1) continue;

  // 判定是否诗：至少 2 行像诗句，或总字数 ≥ 20 且行数 ≥ 2
  const verseLines = postLines.filter(l => isVerse(l));
  const isPoem = verseLines.length >= 2 || (postLines.join('').replace(/[，。；！？、\s]/g, '').length >= 20 && postLines.length >= 2);

  if (!isPoem) continue;

  // 去重键：正文去标点
  const key = postLines.join('').replace(/[，。；！？、\s]/g, '');
  if (seen.has(key)) continue;
  seen.add(key);

  const body = postLines.join('\n');
  const ts = item.created_time * 1000;
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}年${pad(d.getMonth() + 1)}月${pad(d.getDate())}日`;

  poems.push({
    tid: item.tid,
    title: title || title2 || '(无题)',
    body,
    lines: postLines,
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

console.log('\n提取诗作:', poems.length, '首');
console.log('年份分布:');
const byYear = {};
for (const p of poems) byYear[new Date(p.ts * 1000).getFullYear()] = (byYear[new Date(p.ts * 1000).getFullYear()] || 0) + 1;
Object.entries(byYear).sort((a, b) => a[0] - b[0]).forEach(([y, n]) => console.log(`  ${y}: ${n} 首`));

// 输出全量
fs.mkdirSync('content', { recursive: true });
fs.writeFileSync('content/poems-all.json', JSON.stringify(poems, null, 2), 'utf8');
console.log('\n已写入 content/poems-all.json');
console.log('\n=== 最早 5 首 ===');
poems.slice(0, 5).forEach(p => console.log(`[${p.date}] ${p.title} | ${p.body.split('\n')[0]}`));
console.log('\n=== 最新 5 首 ===');
poems.slice(-5).forEach(p => console.log(`[${p.date}] ${p.title} | ${p.body.split('\n')[0]}`));