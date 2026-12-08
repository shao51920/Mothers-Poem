import fs from 'node:fs';
let b = fs.readFileSync('build.mjs', 'utf8');

// 精选页：加 withNav，用 poemsAll 时间序邻居
const oldCall = '    bottom: bottomBar({ withNav: false, showIntro: false }),';
const newCall = `    bottom: bottomBar({
      withNav: true,
      prevHref: featuredPrev ? (featuredSlugs.has(featuredPrev.slug) ? \`\${featuredPrev.slug}.html\` : \`p/\${featuredPrev.slug}.html\`) : null,
      nextHref: featuredNext ? (featuredSlugs.has(featuredNext.slug) ? \`\${featuredNext.slug}.html\` : \`p/\${featuredNext.slug}.html\`) : null,
      showIntro: false,
    }),`;

if (!b.includes(oldCall)) { console.log('call not found'); process.exit(1); }
b = b.replace(oldCall, newCall);

// 在精选页循环里计算邻居
const oldLoop = `  fs.writeFileSync(\`\${p.slug}.html\`, html({
    title: \`\${p.title} · 严美珠｜\${cfg.title}\`,`;
const newLoop = `  // 按 poemsAll 时间序找邻居
  const fIdx = allIndexFeatured.get(p.slug);
  const featuredPrev = (fIdx != null && fIdx > 0) ? poemsAll[fIdx - 1] : null;
  const featuredNext = (fIdx != null && fIdx < poemsAll.length - 1) ? poemsAll[fIdx + 1] : null;

  fs.writeFileSync(\`\${p.slug}.html\`, html({
    title: \`\${p.title} · 严美珠｜\${cfg.title}\`,`;

if (!b.includes(oldLoop)) { console.log('loop not found'); process.exit(1); }
b = b.replace(oldLoop, newLoop);

fs.writeFileSync('build.mjs', b, 'utf8');
console.log('withNav added:', b.includes('prevHref: featuredPrev'));
console.log('neighbor calc:', b.includes('allIndexFeatured.get'));