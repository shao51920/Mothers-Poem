/*
 * subset-fonts.mjs — 每页字体子集 + 页头改写（并行）
 * 背景：手机端首屏的大头不是配图（40-140KB），是 KaiShu.woff2 全字集（1.1MB）。
 * 本脚本给每个页面按「该页实际出现的字符」生成几 KB～几百 KB 的小字包，
 * 并把页头的全局字体预载换成小字包预载，另注入页内 @font-face（同族名覆盖全局）。
 * 缺字回落系统楷体；assets/fonts/ 下的文件会被 sw.js 当普通静态资源缓存。
 * 缓存：<slug>.chars 是该页字符集指纹，字符没变就跳过重新生成。
 * 用法：node build.mjs && node subset-fonts.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
process.chdir(dir);

const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const AUTHOR = cfg.author || '严美珠';
const SECT = cfg.sealText || '美珠';
const TITLE = cfg.title || '';
const SUBTITLE = cfg.subtitle || '';

// 与字符集收集保持确定性顺序：正文用字 → 标点/汉字数字 → ASCII → 品牌兜底字
function collectChars(htmlStr) {
  const txt = String(htmlStr)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const set = new Set();
  for (const ch of txt) {
    const c = ch.codePointAt(0);
    if (c > 0x7f || /[0-9A-Za-z]/.test(ch)) set.add(ch);
  }
  '，。、；：！？“”‘’（）《》〈〉【】—…·「」『』～〇一二三四五六七八九十零'
    .split('').forEach(ch => set.add(ch));
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,;:!?()[]{}-–—_ '
    .split('').forEach(ch => set.add(ch));
  for (const ch of `${AUTHOR}${SECT}${TITLE}${SUBTITLE}上一首下一首返回目录随机一首简介关闭播放暂停分享保存搜索首页`) set.add(ch);
  return [...set].join('');
}

// 收集页面：根目录 *.html（root=''）+ p/*.html（root='../'）
const pages = [];
for (const f of fs.readdirSync('.')) {
  if (f.endsWith('.html')) pages.push({ file: f, slug: f.replace(/\.html$/, ''), root: '' });
}
if (fs.existsSync('p')) {
  for (const f of fs.readdirSync('p')) {
    if (f.endsWith('.html')) pages.push({ file: `p/${f}`, slug: f.replace(/\.html$/, ''), root: '../' });
  }
}

let gen = 0, cached = 0, already = 0, fail = 0, rewritten = 0, skippedRewrite = 0;
const sizes = [];

function rewriteHead(page, html) {
  const { file, slug, root } = page;
  const preload = `<link rel="preload" as="font" type="font/woff2" href="${root}assets/KaiShu.woff2" crossorigin>`;
  const styleLink = `<link rel="stylesheet" href="${root}assets/style.css">`;
  if (!html.includes(preload) || !html.includes(styleLink)) {
    skippedRewrite++;
    console.log(`  ? ${file}: 页头没有全局字体预载/样式表行，跳过改写`);
    return;
  }
  const newPreload = `<link rel="preload" as="font" type="font/woff2" href="${root}assets/fonts/${slug}.woff2" crossorigin>`;
  const face = `<style>@font-face{font-family:"KaiShu";src:url("${root}assets/fonts/${slug}.woff2") format("woff2");font-weight:400 700;font-display:swap}</style>`;
  const out = html.replace(preload, newPreload).replace(styleLink, `${styleLink}\n${face}`);
  fs.writeFileSync(file, out, 'utf8');
  rewritten++;
}

function runOne(page) {
  return new Promise((resolve) => {
    const { file, slug } = page;
    let html;
    try { html = fs.readFileSync(file, 'utf8'); } catch (e) { fail++; console.log(`  ! ${file}: ${e.message}`); return resolve(); }
    if (html.includes(`assets/fonts/${slug}.woff2`)) { already++; return resolve(); }
    const chars = collectChars(html);
    fs.mkdirSync('assets/fonts', { recursive: true });
    const charsFile = `assets/fonts/${slug}.chars`;
    const out = `assets/fonts/${slug}.woff2`;
    const prev = fs.existsSync(charsFile) ? fs.readFileSync(charsFile, 'utf8') : '';
    if (prev === chars && fs.existsSync(out)) {
      cached++;
      sizes.push(fs.statSync(out).size);
      rewriteHead(page, html);
      return resolve();
    }
    fs.writeFileSync(charsFile, chars, 'utf8');
    const p = spawn('python', ['-m', 'fontTools.subset', 'assets/KaiShu.woff2',
      `--text-file=${charsFile}`, '--flavor=woff2', `--output-file=${out}`,
      '--layout-features=*', '--no-hinting', '--desubroutinize'],
      { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => { err += d; });
    p.on('error', (e) => { fail++; console.log(`  ! ${slug} spawn: ${e.message}`); resolve(); });
    p.on('close', (code) => {
      if (code === 0 && fs.existsSync(out)) {
        gen++;
        sizes.push(fs.statSync(out).size);
        rewriteHead(page, html);
      } else {
        fail++;
        console.log(`  ! ${slug}: exit ${code} ${(err || '').slice(0, 140)}`);
      }
      resolve();
    });
  });
}

const CONC = 10;
let next = 0;
async function worker() {
  while (next < pages.length) {
    const i = next++;
    if (i % 60 === 0) console.log(`  … ${i}/${pages.length}`);
    await runOne(pages[i]);
  }
}

const t0 = Date.now();
await Promise.all(Array.from({ length: CONC }, () => worker()));
const secs = Math.round((Date.now() - t0) / 1000);
const totalKB = Math.round(sizes.reduce((a, b) => a + b, 0) / 1024);
const avgKB = sizes.length ? Math.round(totalKB / sizes.length) : 0;
console.log(`\n✓ 字体子集完成 ${secs}s：页面 ${pages.length} 个，新生成 ${gen}，缓存命中 ${cached}，页头已是小字包 ${already}，改写页头 ${rewritten}，失败 ${fail}，跳过改写 ${skippedRewrite}`);
console.log(`  字包合计 ${totalKB}KB（平均 ${avgKB}KB/页），原来每页都是 1104KB 的全字集`);
if (fail > 0) console.log(`  ⚠ 有 ${fail} 页失败，这些页保持全局字体预载（回退安全）`);
