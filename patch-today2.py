import sys

path = 'build.mjs'
src = open(path, encoding='utf-8').read()

# 找 todayTemplates 定义整段替换为 JSON 池
i = src.find("/*\n * 把整个候选池渲染成 <template>")
if i < 0:
    print('ERROR: 找不到 todayTemplates 起点'); sys.exit(1)
j = src.find("const todaySection = poemSection(", i)
if j < 0:
    print('ERROR: 找不到 todaySection'); sys.exit(1)

new = r'''/*
 * 候选池数据：只存每首必需的几个字段（约 20KB），由 assets/today.js
 * 在浏览器里按「今天是第几天」自己拼诗块 —— 不用每天重新构建，也不会锁死在某个年份。
 * 只收带图的诗，避免首页出现空白纸页。
 */
const todayPoolData = todayPool
  .filter(p => fs.existsSync(`assets/img/${p.slug}-1200.webp`))
  .map(p => {
    const cols = toColumns(p.body).filter(c =>
      c.replace(/[，。；！？、\s]/g, '') !== (p.title || '').replace(/[，。；！？、\s]/g, ''));
    const L = LAYOUT[p.slug] || { v: 'right' };
    const cls = [];
    if (L.rules) cls.push('rules');
    if (L.air) cls.push('air');
    if (L.tag) cls.push('tagged');
    if (L.sink) cls.push('sink');
    if (L.sky) cls.push('sky');
    if (L.defaultbg) cls.push('defaultbg');
    if (L.blank) cls.push('blank-' + L.blank);
    const dim = imgMeta[p.slug] || {};
    return {
      s: p.slug,
      t: p.title,
      d: p.date,
      f: niceDate(p),
      a: cfg.author,
      p: featuredSlugs.has(p.slug) ? `${p.slug}.html` : `p/${p.slug}.html`,
      i: p.slug,
      v: L.v || 'right',
      c: cls.join(' '),
      l: cols,
      w: dim.outW || 0,
      h: dim.outH || 0,
      o: `${cfg.siteUrl}/assets/img/${p.slug}-og.jpg`,
    };
  });

const todayPoolJson = JSON_SAFE(JSON.stringify(todayPoolData));

'''

src = src[:i] + new + src[j:]

# 把 today-template 容器改成空 + 注入 JSON
old_inner = '''  <div class="today-mount">${todaySection}</div>
  <div class="today-pool" hidden aria-hidden="true">${todayTemplates}</div>'''
new_inner = '''  <div class="today-mount">${todaySection}</div>
<script>window.__TODAY_POOL__ = ${todayPoolJson};</script>'''
if old_inner not in src:
    print('ERROR: 找不到 indexInner 里的模板容器'); sys.exit(1)
src = src.replace(old_inner, new_inner)

# 去掉 todayTemplates 的残留引用（现在已不存在）
if 'todayTemplates' in src:
    print('提示: todayTemplates 仍有残留引用')
else:
    print('todayTemplates 已彻底移除')

open(path, 'w', encoding='utf-8').write(src)
print('今日推荐改为 JSON 数据驱动')
