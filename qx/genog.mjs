import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp');

// 全量诗：为没有配图 OG 的 p/ 单页生成"诗名+首句"文字卡（1200x630，纸色+朱字+墨字）
const all = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8'));
const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const featured = new Set(poems.map(p => p.slug));

// slug 映射: 精选按 slug；其余按 tid 生成 p-<tid>（与 build.mjs 一致）
const bodyKeyOf = (s) => (s || '').replace(/[^一-龥]/g, '');
const slugById = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
const bodyKeyToSlug = new Map(poems.map(p => [bodyKeyOf(p.body), p.slug]));
let anon = 0;
for (const p of all) {
  if (p.slug) continue;
  p.slug = slugById.get(p.tid) || bodyKeyToSlug.get(bodyKeyOf(p.body)) || `p-${p.tid || ++anon}`;
}
console.log('精选10首 slug 样例:', [...featured].slice(0, 3));

// 标题用字是否在子集字体里（用于选择字体族）
const fontFamily = `'LXGWWenKaiTitle','Noto Serif SC','Songti SC',serif`;

function escXml(s) {
  return String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}

// 抽取首句（第一行诗，去藏头标记）
function firstLine(body) {
  const l = (body || '').split('\n')[0] || '';
  return l.replace(/^[^一-龥]*/, '').replace(/[，。；！？、].*$/, '') || l;
}

function ogSvg(p) {
  const title = (p.title || '').slice(0, 10);
  const first = firstLine(p.body);
  const date = (p.date || '').replace(/年|月/g, '.').replace(/日$/, '');
  // 竖排标题：每字一列（最多10字），右侧大字；左侧首句竖排小字 + 落款
  const titleChars = [...title];
  let titleCols = '';
  titleChars.forEach((c, i) => {
    titleCols += `<text x="${840 - i * 52}" y="300" font-family="${fontFamily}" font-size="72" fill="#1b1a17" text-anchor="middle">${escXml(c)}</text>`;
  });
  // 首句竖排（放标题左边）
  const firstChars = [...first];
  let firstCols = '';
  firstChars.forEach((c, i) => {
    firstCols += `<text x="${840 - titleChars.length * 52 - 46 - i * 44}" y="296" font-family="'Noto Serif SC','Songti SC',serif" font-size="34" fill="#4a463c" text-anchor="middle">${escXml(c)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <!-- 纸色底 + 右侧淡朱晕 -->
  <rect width="1200" height="630" fill="#f7f3e9"/>
  <rect x="1040" y="0" width="160" height="630" fill="#f2e8d8"/>
  <rect x="1064" y="0" width="136" height="630" fill="#ecdcc6"/>
  <!-- 顶部品牌 + 落款 -->
  <text x="48" y="86" font-family="'Noto Serif SC',serif" font-size="30" fill="#a63a2f" letter-spacing="6">美珠诗钞</text>
  <text x="48" y="522" font-family="'Noto Serif SC',serif" font-size="26" fill="#8a8578">${escXml(date)}</text>
  <text x="48" y="566" font-family="'Noto Serif SC',serif" font-size="26" fill="#a63a2f" letter-spacing="4">严美珠</text>
  <!-- 朱印 -->
  <rect x="44" y="586" width="40" height="24" rx="2" fill="#a63a2f"/>
  <text x="64" y="604" font-family="'Noto Serif SC',serif" font-size="17" fill="#f7f3e9" text-anchor="middle">美珠</text>
  <!-- 竖排标题 + 首句 -->
  ${titleCols}
  ${firstCols}
  </svg>`;
}

// 生成（覆盖式，便于重试）
fs.mkdirSync('assets/og', { recursive: true });
let n = 0, err = 0;
for (const p of all) {
  if (featured.has(p.slug)) continue;   // 精选10首已有配图 OG
  const out = `assets/og/${p.slug}.jpg`;
  try {
    const svg = ogSvg(p);
    await sharp(Buffer.from(svg)).jpeg({ quality: 86 }).toFile(out);
    n++;
  } catch (e) { err++; if (err <= 5) console.log('  ✗', p.slug, e.message); }
}
console.log('生成 OG 文字卡:', n, '张（失败', err, '）');

// 精选10首的 slur 列表（确认被跳过）
console.log('跳过精选:', featured.size, '首');