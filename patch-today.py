import re, sys, io

path = 'build.mjs'
src = open(path, encoding='utf-8').read()

old_start = "// index.html —— 今日推荐（每天从 2026 年的诗里挑一首，按日期序号轮换）"
i = src.find(old_start)
if i < 0:
    print('ERROR: 找不到今日推荐块起点'); sys.exit(1)

old_end_marker = "console.log(`✓ index.html（今日推荐：${todayPoem.title}）`);"
j = src.find(old_end_marker)
if j < 0:
    print('ERROR: 找不到今日推荐块结尾'); sys.exit(1)
j += len(old_end_marker)

new_block = r'''// index.html —— 今日推荐（前端按天轮换，不再写死）
const introHeading = `读妈妈的诗`;
const introText = `这里是梅州诗人严美珠的原创诗文小站，一共 ${poemsAll.length} 首。

她把日子写成了诗。`;

/*
 * 今日推荐候选池：全站所有「有配图」的诗，不再只限 2026 年。
 * 有图优先，无图的兜底（保证池子永不空）。
 * 排序固定（按时间倒序），保证同一份构建产物里索引稳定。
 */
const withImg = poemsAll.filter(p => fs.existsSync(`img/${p.slug}.webp`) || fs.existsSync(`img/${p.slug}.png`));
const todayPool = (withImg.length ? withImg : poemsAll).slice()
  .sort((a, b) => b.ts - a.ts);

// 构建期先算一个「今天」的，用于首屏静态内容与 meta（前端会用 today.js 覆盖成真正的今天）
const yearStart = new Date(new Date().getFullYear(), 0, 1);
const dayOfYear = Math.floor((Date.now() - yearStart.getTime()) / 86400000);
const todayPoem = todayPool[((dayOfYear % todayPool.length) + todayPool.length) % todayPool.length];
const todayHref = featuredSlugs.has(todayPoem.slug) ? `${todayPoem.slug}.html` : `p/${todayPoem.slug}.html`;
const todayHasImg = fs.existsSync(`img/${todayPoem.slug}.webp`) || fs.existsSync(`img/${todayPoem.slug}.png`);

/*
 * 把整个候选池渲染成 <template>，由 assets/today.js 按「今天是第几天」挑一首显示。
 * 只渲染带图的诗（无图的不进模板，避免首页出现空白纸页）。
 */
const todayTemplates = todayPool.filter(p => fs.existsSync(`img/${p.slug}.webp`) || fs.existsSync(`img/${p.slug}.png`))
  .map((p, idx) => {
    const href = featuredSlugs.has(p.slug) ? `${p.slug}.html` : `p/${p.slug}.html`;
    const hasSvg = fs.existsSync(`assets/img/${p.slug}-1200.webp`);
    if (!hasSvg) return '';
    const sec = poemSection(p, 0, 1, {
      eager: false, headingLevel: 1, root: '',
      noImg: false,
      titleLink: null,
      pageHref: href,
    });
    return `<template class="today-item" data-day="${idx}" data-slug="${ESC(p.slug)}" data-title="${ESC(p.title)}" data-date="${ESC(p.date)}" data-page="${ESC(href)}" data-img="${ESC(cfg.siteUrl + '/assets/img/' + p.slug + '-og.jpg')}">${sec}</template>`;
  }).filter(Boolean).join('\n');

const todaySection = poemSection(
  { ...todayPoem, body: todayPoem.body },
  0, 1,
  {
    eager: true, headingLevel: 1, root: '',
    noImg: !todayHasImg,
    titleLink: null,
    pageHref: todayHref,
  }
).replace(/class="poem /, `class="poem ${todayHasImg ? '' : 'plain '}`);

const indexInner = `${topbar('', { hideMulu: true })}
<main class="stage">
  <div class="today-badge">今日推荐</div>
  <div class="today-mount">${todaySection}</div>
  <div class="today-pool" hidden aria-hidden="true">${todayTemplates}</div>
</main>
${introDialog()}`;

fs.writeFileSync('index.html', html({
  title: `${cfg.title} — ${cfg.subtitle}`,
  desc: cfg.description,
  canonical: `${cfg.siteUrl}/`,
  ogImage: todayHasImg
    ? `${cfg.siteUrl}/assets/img/${todayPoem.slug}-og.jpg`
    : `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`,
  preloadSlug: todayHasImg ? todayPoem.slug : '',
  ogImageAlt: `${todayPoem.title} — 诗意水墨插画`,
  inner: indexInner,
  bottom: bottomBar({ showIntro: true, showRandom: true }),
  head: `<script src="assets/today.js" defer></script>
<script type="application/ld+json">${JSON_SAFE({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: cfg.title,
    description: cfg.description,
    inLanguage: 'zh-CN',
    hasPart: poemsAll.slice(0, 50).map(p => ({
      '@type': 'CreativeWork',
      name: p.title,
      author: { '@type': 'Person', name: cfg.author },
      datePublished: isoDate(p),
      url: `${cfg.siteUrl}/${featuredSlugs.has(p.slug) ? p.slug + '.html' : 'p/' + p.slug + '.html'}`,
    })),
  })}</script>`,
}), 'utf8');
console.log(`✓ index.html（今日推荐前端轮换，候选池 ${todayPool.length} 首；构建期示例：${todayPoem.title}）`);'''

src = src[:i] + new_block + src[j:]
open(path, 'w', encoding='utf-8').write(src)
print('已替换今日推荐块，原块', j - i, '字符 → 新块', len(new_block), '字符')
