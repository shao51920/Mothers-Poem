import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

// 1. 回退上一版脆弱的链式 replace，改回简单调用
const badStart = b.indexOf("  const sectionHtml = hasImg");
const badEnd = b.indexOf("  const inner = `${topbar('../')}", badStart);
if (badStart < 0 || badEnd < 0) { console.log('bounds fail'); process.exit(1); }

const simple = `  const sectionHtml = hasImg
    ? poemSection(p, 0, 1, { eager: true, headingLevel: 1, root: '../' })
    : poemSection(p, 0, 1, { eager: true, headingLevel: 1, root: '../', bgSlug: DEFAULT_BG }).replace('class="poem ', 'class="poem defaultbg ');
`;
b = b.slice(0, badStart) + simple + b.slice(badEnd);

// 2. poemSection 签名加 bgSlug，图片路径优先用它
b = b.replace(
  'function poemSection(p, i, total, { eager = false, headingLevel = 2, root = \'\', noImg = false, titleLink = null, scrollHint = false } = {}) {',
  'function poemSection(p, i, total, { eager = false, headingLevel = 2, root = \'\', noImg = false, titleLink = null, scrollHint = false, bgSlug = null } = {}) {'
);

// 3. 图片源用 bgSlug（若有）
b = b.replace(
  "  const srcset = fs.existsSync(`assets/img/${p.slug}-800.webp`)",
  "  const imgSlug = bgSlug || p.slug;\n  const srcset = fs.existsSync(`assets/img/${imgSlug}-800.webp`)"
);
b = b.replace(
  "    ? `${root}assets/img/${p.slug}-800.webp 800w, ${root}assets/img/${p.slug}-1200.webp 1200w`",
  "    ? `${root}assets/img/${imgSlug}-800.webp 800w, ${root}assets/img/${imgSlug}-1200.webp 1200w`"
);
b = b.replace(
  "  const src = fs.existsSync(`assets/img/${p.slug}-1200.webp`)\n    ? `${root}assets/img/${p.slug}-1200.webp`\n    : `${root}img/${p.slug}.png`;",
  "  const src = fs.existsSync(`assets/img/${imgSlug}-1200.webp`)\n    ? `${root}assets/img/${imgSlug}-1200.webp`\n    : `${root}img/${imgSlug}.png`;"
);
b = b.replace(
  "  const dim = imgMeta[p.slug] || {};",
  "  const dim = imgMeta[imgSlug] || {};"
);

fs.writeFileSync('build.mjs', b, 'utf8');
console.log('bgSlug param:', b.includes('bgSlug = null'));
console.log('imgSlug used:', b.includes('const imgSlug = bgSlug || p.slug;'));
console.log('call ok:', b.includes('bgSlug: DEFAULT_BG'));