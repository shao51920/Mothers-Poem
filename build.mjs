/*
 * 美珠诗钞 · 静态站生成器
 * 输入：content/poems.json + img/<slug>.png + site.config.json
 * 输出：根目录 index.html / <slug>.html / assets/img/*  / sitemap.xml / robots.txt
 * 用法：node build.mjs  [--site=https://example.com]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let sharp = null;
for (const p of ['sharp', 'C:/Users/qingye/.dsh/profiles/desktop/node_modules/sharp']) {
  try { sharp = require(p); break; } catch {}
}

const ROOT = process.cwd();
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const siteArg = process.argv.find(a => a.startsWith('--site='));
if (siteArg) cfg.siteUrl = siteArg.slice(7);
cfg.siteUrl = cfg.siteUrl.replace(/\/$/, '');

const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));
const NUM = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
const ESC = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 断句成竖排列 ---------- */
function toColumns(body) {
  const out = [];
  for (const line of body.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    const parts = t.match(/[^，。；！？、]+[，。；！？、]?/g) || [t];
    for (const p of parts) if (p.trim()) out.push(p.trim());
  }
  return out;
}

/* ---------- 日期 ---------- */
function niceDate(p) {
  const m = /^(\d{4})年(\d{2})月/.exec(p.date || '');
  return m ? `${m[1]}.${m[2]}` : (p.date || '');
}
function isoDate(p) { return new Date(p.ts * 1000).toISOString().slice(0, 10); }

/* ---------- 图片 ---------- */
fs.mkdirSync('assets/img', { recursive: true });
const imgMeta = {};

async function processImages() {
  for (const p of poems) {
    const src = path.join(ROOT, 'img', p.slug + '.png');
    if (!fs.existsSync(src) || fs.statSync(src).size < 20000) { imgMeta[p.slug] = { missing: true }; console.log('  ! 缺图', p.slug); continue; }
    if (!sharp) { imgMeta[p.slug] = { raw: `img/${p.slug}.png` }; continue; }
    try {
      const base = sharp(src).rotate();
      const meta = await base.metadata();
      await sharp(src).resize({ width: 1200, withoutEnlargement: false }).webp({ quality: 82 }).toFile(`assets/img/${p.slug}-1200.webp`);
      await sharp(src).resize({ width: 800 }).webp({ quality: 80 }).toFile(`assets/img/${p.slug}-800.webp`);
      await sharp(src).resize(1200, 630, { fit: 'cover', position: 'right' }).jpeg({ quality: 84 }).toFile(`assets/img/${p.slug}-og.jpg`);
      imgMeta[p.slug] = { w: meta.width, h: meta.height };
      console.log(`  ✓ ${p.slug} ${meta.width}x${meta.height}`);
    } catch (e) {
      imgMeta[p.slug] = { missing: true };
      console.log('  ! 图片处理失败', p.slug, e.message);
    }
  }
}

/* ---------- 页面片段 ---------- */
function poemSection(p, i, total, { eager = false, headingLevel = 2 } = {}) {
  const cols = toColumns(p.body);
  const linesJson = ESC(JSON.stringify(cols));
  const srcset = fs.existsSync(`assets/img/${p.slug}-800.webp`)
    ? `assets/img/${p.slug}-800.webp 800w, assets/img/${p.slug}-1200.webp 1200w`
    : '';
  const src = fs.existsSync(`assets/img/${p.slug}-1200.webp`)
    ? `assets/img/${p.slug}-1200.webp`
    : `img/${p.slug}.png`;

  const T = headingLevel;
  let delay = 1;
  const colHtml = cols.map(c => `<p class="col" style="--i:${delay++}">${ESC(c)}</p>`).join('\n        ');

  return `
    <section class="poem" id="${p.slug}" data-index="${i}" data-total="${total}"
      data-slug="${p.slug}" data-title="${ESC(p.title)}" data-date="${ESC(p.date)}"
      data-lines="${linesJson}">
      <div class="bg"><img src="${src}"${srcset ? ` srcset="${srcset}" sizes="100vw"` : ''}
        alt="${ESC(p.title)} — 据诗意生成的 AI 水墨插画"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></div>
      <div class="veil"></div>
      <div class="verse">
        <h${T} class="title" style="--i:0">${ESC(p.title)}</h${T}>
        ${colHtml}
        <div class="siggroup" style="--i:${delay}">
          <span class="sig">${ESC(cfg.author)}</span>
          <span class="seal"><i>${ESC(cfg.sealText[0])}</i><i>${ESC(cfg.sealText[1] || '')}</i></span>
        </div>
      </div>
      <div class="footnote">${ESC(niceDate(p))}</div>
      <span class="ai-mark" title="配图为 AI 据诗意生成的水墨插画，不是原作手稿">AI 配图</span>
    </section>`;
}

const topbar = `
  <div class="topbar">
    <a class="brand" href="index.html">${ESC(cfg.title)}</a>
    <span>${ESC(cfg.author)}</span>
  </div>`;

function bottomBar({ withNav = false, prev = null, next = null } = {}) {
  const nav = withNav ? `
      <a class="btn nav" href="${prev ? prev.slug + '.html' : 'javascript:void 0'}" ${prev ? '' : 'aria-disabled="true" style="opacity:.35"'}>上一首</a>
      <a class="btn nav" href="${next ? next.slug + '.html' : 'javascript:void 0'}" ${next ? '' : 'aria-disabled="true" style="opacity:.35"'}>下一首</a>` : '';
  return `
  <div class="bottombar${withNav ? ' compact' : ''}">
    <span class="counter"></span>
    <div class="actions">
      ${nav}
      <button class="btn primary" data-action="share">分享到微信</button>
      <button class="btn" data-action="poster">存图发群</button>
    </div>
  </div>`;
}

function html({ title, desc, canonical, ogImage, bodyClass = '', inner, bottom, head = '' }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${ESC(title)}</title>
<meta name="description" content="${ESC(desc)}">
<meta name="author" content="${ESC(cfg.author)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${ESC(canonical)}">
<meta name="theme-color" content="#f7f3e9">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${ESC(cfg.title)}">
<meta property="og:title" content="${ESC(title)}">
<meta property="og:description" content="${ESC(desc)}">
<meta property="og:url" content="${ESC(canonical)}">
<meta property="og:image" content="${ESC(ogImage)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="assets/style.css">
${head}
</head>
<body class="${bodyClass}" data-site="${ESC(cfg.siteUrl)}" data-seal="${ESC(cfg.sealText)}">
${inner}
${bottom}
<script src="assets/app.js" defer></script>
</body>
</html>`;
}

/* ---------- 生成 ---------- */
await processImages();

const total = poems.length;
const firstPoem = poems[0];

// index.html
const indexInner = `${topbar}
<main class="stage">
${poems.map((p, i) => poemSection(p, i, total, { eager: i === 0, headingLevel: 2 })).join('\n')}
</main>`;

fs.writeFileSync('index.html', html({
  title: `${cfg.title} — ${cfg.subtitle}`,
  desc: cfg.description,
  canonical: `${cfg.siteUrl}/`,
  ogImage: `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`,
  inner: indexInner,
  bottom: bottomBar(),
  head: `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: cfg.title,
    description: cfg.description,
    inLanguage: 'zh-CN',
    hasPart: poems.map(p => ({
      '@type': 'CreativeWork',
      name: p.title,
      author: { '@type': 'Person', name: cfg.author },
      datePublished: isoDate(p),
      url: `${cfg.siteUrl}/${p.slug}.html`,
    })),
  })}</script>`,
}), 'utf8');
console.log('✓ index.html');

// 每首一页
poems.forEach((p, i) => {
  const prev = poems[i - 1] || null;
  const next = poems[i + 1] || null;
  const cols = toColumns(p.body);
  const desc = `${cols.slice(0, 2).join('')} —— 严美珠《${p.title}》，${p.date}。`;
  const inner = `${topbar}
<main class="stage">
${poemSection(p, i, total, { eager: true, headingLevel: 1 })}
</main>`;
  fs.writeFileSync(`${p.slug}.html`, html({
    title: `${p.title} · 严美珠｜${cfg.title}`,
    desc,
    canonical: `${cfg.siteUrl}/${p.slug}.html`,
    ogImage: `${cfg.siteUrl}/assets/img/${p.slug}-og.jpg`,
    inner,
    bottom: bottomBar({ withNav: true, prev, next }),
    head: `<script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: p.title,
      text: cols.join(''),
      inLanguage: 'zh-CN',
      datePublished: isoDate(p),
      author: { '@type': 'Person', name: cfg.author },
      isPartOf: { '@type': 'CollectionPage', name: cfg.title, url: `${cfg.siteUrl}/` },
    })}</script>`,
  }), 'utf8');
});
console.log(`✓ ${total} 首诗页`);

// sitemap
const urls = [
  `<url><loc>${cfg.siteUrl}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
  ...poems.map(p => `<url><loc>${cfg.siteUrl}/${p.slug}.html</loc><lastmod>${isoDate(p)}</lastmod><changefreq>yearly</changefreq><priority>0.8</priority></url>`),
].join('\n');
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`, 'utf8');

fs.writeFileSync('robots.txt', `User-agent: *
Allow: /
Sitemap: ${cfg.siteUrl}/sitemap.xml
`, 'utf8');

// manifest + icon + favicon
fs.writeFileSync('manifest.webmanifest', JSON.stringify({
  name: cfg.title, short_name: cfg.title,
  description: cfg.description,
  start_url: './', scope: './', display: 'standalone',
  background_color: '#f7f3e9', theme_color: '#f7f3e9',
  lang: 'zh-CN',
  icons: [
    { src: 'assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2), 'utf8');

fs.writeFileSync('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="6" fill="#a63a2f"/>
<text x="32" y="44" font-family="songti,serif" font-size="38" fill="#f7f3e9" text-anchor="middle">美</text>
</svg>`, 'utf8');

const iconSvg = (t) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#f7f3e9"/>
<rect x="96" y="96" width="320" height="320" rx="14" fill="#a63a2f"/>
<text x="256" y="330" font-family="songti,SimSun,serif" font-size="196" fill="#f7f3e9" text-anchor="middle">${t}</text>
</svg>`;
if (sharp) {
  await sharp(Buffer.from(iconSvg('美'))).resize(192, 192).png().toFile('assets/img/icon-192.png');
  await sharp(Buffer.from(iconSvg('美'))).resize(512, 512).png().toFile('assets/img/icon-512.png');
  console.log('✓ icons');
} else {
  fs.writeFileSync('assets/img/icon-192.png', Buffer.alloc(0));
  fs.writeFileSync('assets/img/icon-512.png', Buffer.alloc(0));
}

// 404
fs.writeFileSync('404.html', html({
  title: `没有这一页 · ${cfg.title}`,
  desc: cfg.description,
  canonical: `${cfg.siteUrl}/404.html`,
  ogImage: `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`,
  inner: `${topbar}<main class="stage"><section class="poem in" style="justify-content:center">
    <div class="veil" style="background:#f7f3e9"></div>
    <div class="verse" style="padding:0"><h1 class="title">没有这一页</h1></div>
  </section></main>`,
  bottom: bottomBar(),
}), 'utf8');

fs.writeFileSync('.nojekyll', '', 'utf8');

console.log('\n完成：');
console.log('  index.html + ' + total + ' 首 + sitemap/robots/manifest');
console.log('  siteUrl = ' + cfg.siteUrl);
if (/YOUR-USER/.test(cfg.siteUrl)) console.log('  ⚠ 记得改 site.config.json 里的 siteUrl（OG 卡片、sitemap 用得到）');
