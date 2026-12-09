/*
 * check-links.mjs —— 站内链接与资源检查
 *
 * 检查三类问题：
 *   1. HTML 里引用的本地资源（assets/、img/、p/ 等）是否存在
 *   2. HTML 里的站内链接（href="xxx.html"）指向的页面是否存在
 *   3. p/ 目录里有没有失联的孤儿页（不在目录、不在搜索索引里）
 *
 * 用法：node check-links.mjs [--fix-orphans]
 * 退出码：0 = 全部通过；1 = 发现问题
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const problems = [];

// 收集所有 HTML
function collectHtml(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (f === 'node_modules' || f === '.git' || f === 'art2026' || f === 'agnes-out' ||
          f === 'shots' || /^shots\d+$/.test(f) || f === 'img' || f === 'assets' ||
          f === 'content' || f === '.browser-profile') continue;
      collectHtml(full, out);
      continue;
    }
    if (f.endsWith('.html')) out.push(full);
  }
  return out;
}

const htmlFiles = collectHtml(root);
console.log(`扫描 ${htmlFiles.length} 个 HTML 文件…`);

// 1 & 2：资源与站内链接
const missingAsset = new Map();
const missingPage = new Map();

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);

  // 资源引用
  for (const m of html.matchAll(/(?:src|href|srcset|content)="([^"]*?\.(?:webp|jpg|jpeg|png|css|js|woff2|mp3|ogg|svg|webmanifest))"/g)) {
    const ref = m[1].split(' ')[0];
    if (!ref || /^(https?:|data:|\/\/)/.test(ref)) continue;
    const resolved = path.resolve(dir, ref);
    if (!fs.existsSync(resolved)) {
      if (!missingAsset.has(ref)) missingAsset.set(ref, new Set());
      missingAsset.get(ref).add(path.relative(root, file));
    }
  }

  // 站内页面链接
  for (const m of html.matchAll(/href="([^"#?]*\.html)(?:[#?][^"]*)?"/g)) {
    const ref = m[1];
    if (!ref || /^(https?:|\/\/)/.test(ref)) continue;
    const resolved = path.resolve(dir, ref);
    if (!fs.existsSync(resolved)) {
      if (!missingPage.has(ref)) missingPage.set(ref, new Set());
      missingPage.get(ref).add(path.relative(root, file));
    }
  }
}

if (missingAsset.size) {
  problems.push(`缺失资源 ${missingAsset.size} 个：`);
  for (const [ref, files] of [...missingAsset].slice(0, 20)) {
    problems.push(`  ${ref}  ← ${[...files].slice(0, 2).join(', ')}${files.size > 2 ? ` 等 ${files.size} 处` : ''}`);
  }
}

if (missingPage.size) {
  problems.push(`失效站内链接 ${missingPage.size} 个：`);
  for (const [ref, files] of [...missingPage].slice(0, 20)) {
    problems.push(`  ${ref}  ← ${[...files].slice(0, 2).join(', ')}`);
  }
}

// 3：孤儿页
const idxPath = 'assets/search-index.json';
if (fs.existsSync(idxPath) && fs.existsSync('p')) {
  const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  const inSearch = new Set(idx.map(x => x.slug));
  const muluHtml = fs.existsSync('mulu.html') ? fs.readFileSync('mulu.html', 'utf8') : '';
  const pages = fs.readdirSync('p').filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, ''));
  const orphans = pages.filter(s => !inSearch.has(s) && !muluHtml.includes(s));
  if (orphans.length) {
    problems.push(`孤儿页 ${orphans.length} 个（不在目录、不在搜索索引）：`);
    for (const o of orphans) problems.push(`  p/${o}.html`);
    if (process.argv.includes('--fix-orphans')) {
      let n = 0;
      for (const o of orphans) { fs.unlinkSync(`p/${o}.html`); n++; }
      console.log(`已删除 ${n} 个孤儿页`);
    } else {
      problems.push('  （加 --fix-orphans 可自动删除）');
    }
  }
}

if (!problems.length) {
  console.log('✓ 链接与资源检查通过');
  process.exit(0);
}

console.log('发现问题：\n' + problems.join('\n'));
process.exit(1);
