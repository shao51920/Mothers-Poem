/*
 * 美珠诗钞 · 静态站生成器
 * 输入：content/poems.json + img/<slug>.png + site.config.json
 * 输出：根目录 index.html / <slug>.html / assets/img/*  / sitemap.xml / robots.txt
 * 用法：node build.mjs  [--site=https://example.com]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let sharp = null;
try { sharp = require('sharp'); } catch {
  // 本机自定义 sharp 位置通过环境变量指定，绝不把绝对路径写进仓库
  if (process.env.SHARP_PATH) {
    try { sharp = require(process.env.SHARP_PATH); } catch {}
  }
}
if (!sharp) console.log('  ! 未找到 sharp（可 npm i sharp 或设置 SHARP_PATH），本次跳过图片重处理');

const ROOT = process.cwd();
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const siteArg = process.argv.find(a => a.startsWith('--site='));
if (siteArg) cfg.siteUrl = siteArg.slice(7);
cfg.siteUrl = cfg.siteUrl.replace(/\/$/, '');

const poems = JSON.parse(fs.readFileSync('content/poems.json', 'utf8'));

// 全量诗库（目录页 + 全量单页用），含早期"珠雪儿"网名作品
let poemsAll = [];
try { poemsAll = JSON.parse(fs.readFileSync('content/poems-all.json', 'utf8')); } catch (e) { console.log('  ! 未找到 poems-all.json：', e.message); }

// AI 赏析（479 首，默认折叠、点开才看；按 tid 对应）
const appreciationByTid = new Map();
try {
  for (const a of JSON.parse(fs.readFileSync('content/appreciations.json', 'utf8'))) {
    if (a.tid && a.appreciation) appreciationByTid.set(a.tid, a.appreciation);
  }
} catch (e) { console.log('  ! 未找到 appreciations.json，诗页不带赏析：', e.message); }

// 给全量诗补 slug：精选十首命中用其 slug，其余用 p-<tid>
const slugById = new Map(poems.filter(p => p.tid).map(p => [p.tid, p.slug]));
const bodyKeyOf = (s) => (s || '').replace(/[^一-龥]/g, '');
const bodyKeyToSlug = new Map(poems.map(p => [bodyKeyOf(p.body), p.slug]));
let anon = 0;
for (const p of poemsAll) {
  if (!p.slug) p.slug = slugById.get(p.tid) || bodyKeyToSlug.get(bodyKeyOf(p.body)) || `p-${p.tid || ++anon}`;
}
// 静态资源版本号（内容哈希）：引用处带 ?v= 强制拿新版，防旧缓存配新页面
const ASSET_VER = (() => {
  const h = crypto.createHash('md5')
    .update(fs.readFileSync('assets/style.css'))
    .update(fs.readFileSync('assets/app.js'))
    .update(fs.readFileSync('assets/appreciation.js'))
    .update(fs.readFileSync('assets/recitation.js'))
    .update(fs.readFileSync('content/poems.json'))
    .update(fs.readFileSync('content/poems-all.json'));
  if (fs.existsSync('content/appreciations.json')) h.update(fs.readFileSync('content/appreciations.json'));
  return h.digest('hex').slice(0, 10);
})();

const NUM = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
const ESC = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 内嵌 <script> 里的 JSON：把 < > 和行分隔符转成 unicode 转义，避免正文里的 </script> 截断页面
const JSON_SAFE = (obj) => JSON.stringify(obj)
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
  .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// 无题按时间编号：无题之一、无题之二……（不写"(无题)"，直接"无题之X"）
const CN_NUM = (n) => {
  const d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n <= 10) return n === 10 ? '十' : d[n];
  if (n < 20) return '十' + (d[n % 10] === '零' ? '' : d[n % 10]);
  const t = Math.floor(n / 10), o = n % 10;
  return d[t] + '十' + (o === 0 ? '' : d[o]);
};
let noTitleN = 0;
for (const p of poemsAll) {
  const t = (p.title || '').trim();
  if (t && t !== '(无题)' && t !== '无题') continue;
  noTitleN++;
  p.title = `无题之${CN_NUM(noTitleN)}`;
  p._noTitle = true;
}

/* ---------- 按图明暗决定版式 ----------
 * 配图九宫亮度分析结果 → 每首诗的布局
 * v: right=字在右(压亮区) / left=字在左上 / mid=字中上
 * rules=乌丝栏(列间竖线) / air=加宽行距 / tag=起首干支签 / sink=落款下沉
 * narrow=收窄诗块宽度，让整段诗都落在空白区内，不越界压到图片主体/深色复杂纹理上
 *
 * 【新诗加布局时的原则】先看配图的留白到底在哪一块（上/左/右/中），
 * 再选对应的 v 值，让文字整体落在那块空白里；如果空白区偏窄而诗句列数多，
 * 不要硬排满（会越界压到主体），改用 narrow:1 收窄宽度，宁可换行也别出界。
 */
const LAYOUT = {
  'lijiang-changwan':       { v: 'right', rules: 1 },                    // 右亮左下重
  'yuhou-lantian':          { v: 'mid',   rules: 1 },                    // 上方亮下重
  'mumianhua':              { v: 'left',  rules: 1 },            // 右下亮中下重
  'xiwang-jinqiu':          { v: 'mid',   rules: 1, sky: 1 },            // 空白只在最上方天空，字块收紧贴顶
  'ren-zai-taxiang':        { v: 'right', rules: 1, air: 1 },            // 全图淡
  'chongyang-siqin':        { v: 'left',  rules: 1 },            // 左上亮左下重
  'hanlu':                  { v: 'right', rules: 1 },                    // 右侧亮左下重
  'dongzhi-23':             { v: 'top',   rules: 1, blank: 'left' },                    // 上方亮下方平
  'xianshi-aishushi':       { v: 'left',  rules: 1, sink: 1 },// 五言短句，标准竖排，与其他诗一致
  'chongyang-xiangqiuguang':{ v: 'right', rules: 1 },                    // 右亮左下重

  // —— 2026 年 19 首新配图：grid 分析出每张图的留白重心，blank 决定诗块水平位置 ——
  'p-e2ce1622d97d5669cb3c0a00': { v: 'top', rules: 1, blank: 'left' },   // 庆祝元旦：整片顶部留白，主体梅花右下
  'p-e2ce16227bc15c698af80000': { v: 'top', rules: 1, blank: 'right' },  // 小寒天：右侧亮（右上223），左下深
  'p-e2ce16222f176e69e04f0a00': { v: 'top', rules: 1, blank: 'right' },  // 大寒：中上/右上亮，中下暗
  'p-e2ce1622fff5916984a90100': { v: 'top', rules: 1, blank: 'left' },   // 岁末随想：上中/左上亮，右下深
  'p-e2ce1622dcb49569ace70000': { v: 'top', rules: 1, blank: 'right' },  // 丙午新岁寄语：上排全亮，左下深
  'p-e2ce162229b59569430f0800': { v: 'top', rules: 1, blank: 'left' },   // 雨水：左上最亮232
  'p-e2ce1622b6a29d69a1e30100': { v: 'top', rules: 1, blank: 'left' },   // 初八喜雨：左上/中上亮，下排深
  'p-e2ce16226253a66974790d00': { v: 'top', rules: 1, blank: 'right', drop: 'mid' }, // 明月：右上暗(168)右中最亮，主体灯笼左下
  'p-e2ce1622219ca969ff780500': { v: 'top', rules: 1, blank: 'left' },   // 惊蛰：左上232全亮
  'p-e2ce1622edb7bb694e3d0800': { v: 'top', rules: 1, blank: 'left' },   // 春分：上排全亮，右下深
  'p-e2ce16227b27e669ef330b00': { v: 'top', rules: 1, blank: 'right', drop: 'mid' }, // 谷雨：左上暗(144)右上亮227，主体左下
  'p-e2ce1622baabec69f4860000': { v: 'top', rules: 1, blank: 'mid' },    // 乡间春深：上排均匀226
  'p-e2ce1622e55af969eb040c00': { v: 'top', rules: 1, blank: 'left' },   // 立夏：上排全亮，右下深
  'p-e2ce1622bc0e1b6a3f040e00': { v: 'top', rules: 1, blank: 'left' },   // 六一：上排最亮233
  'p-e2ce16229ce8336a57450500': { v: 'top', rules: 1, blank: 'right' },  // 端午：右上229，左中深(158)
  'p-e2ce1622dd39376a0afd0500': { v: 'top', rules: 1, blank: 'mid' },    // 夏至：上排均匀227
  'p-e2ce162273dd8e6a6d130d00': { v: 'top', rules: 1, blank: 'left' },   // 秋日安康：上排亮，右下深
  'p-e2ce162205eebd6a33840300': { v: 'top', rules: 1, blank: 'left' },   // 国庆：上排亮，下方深
  'p-e2ce162225c8d16af9490100': { v: 'top', rules: 1, blank: 'right' },  // 重阳享秋光（备用）

  // —— 2026 年 8 首新配图（2026-12-08 入站）：全部按「上方三分之一留白」出图，统一 v-top ——
  // 实测留白区左/中/右亮度差仅 1–4 阶，基本均匀，一律 blank-mid
  'p-sns_20261207212500': { v: 'top', rules: 1, blank: 'mid' },  // 大雪安康：主体 61.9% 起
  'p-sns_20261207065200': { v: 'top', rules: 1, blank: 'mid' },  // 南北大雪：主体 59.8% 起
  'p-sns_20261205223000': { v: 'top', rules: 1, blank: 'mid' },  // 大雪（12.5）：主体 38.7% 起
  'p-sns_20261129104000': { v: 'top', rules: 1, blank: 'mid' },  // 人生有个好心态：主体 60.9% 起
  'p-sns_20261121230400': { v: 'top', rules: 1, blank: 'mid' },  // 小雪：主体 61.0% 起
  'p-sns_20261119224500': { v: 'top', rules: 1, blank: 'mid' },  // 贺26年APEC峰会：主体 60.8% 起
  'p-sns_20261002132500': { v: 'top', rules: 1, blank: 'mid' },  // 国庆节怀英烈：主体 48.7% 起
  'p-sns_20260901170800': { v: 'top', rules: 1, blank: 'mid' },  // 小宝贝上小学啦：主体 39.4% 起

  // —— 2024 年 58 首配图（2026-12-10 入站，按《待配图诗清单.md》2024 段对图）——
  // 这批图实测：1152×2048、纸底偏差 ≤14、平均饱和 ≤0.16、上方 1/3 亮度 237–250 方差 ≤7，
  // 留白均匀 → 统一 v-top + blank-mid（不动 rules，四句以上不加窄版）
  'p-e2ce1622ee1b926578060c00': { v: 'top', rules: 1, blank: 'mid' },  // 1. 喜步新程
  'p-e2ce1622be939165db0c0500': { v: 'top', rules: 1, blank: 'mid' },  // 2. 庆贺元旦
  'p-e2ce1622c378a36591830d00': { v: 'top', rules: 1, blank: 'mid' },  // 3. 二〇二四藏头诗一首
  'p-e2ce1622e41da9650dfd0000': { v: 'top', rules: 1, blank: 'mid' },  // 4. 二〇二四腊八节
  'p-e2ce1622196cb665bcde0400': { v: 'top', rules: 1, blank: 'mid' },  // 5. 闲时作诗
  'p-e2ce1622fa739965ee040200': { v: 'top', rules: 1, blank: 'mid' },  // 6. 岭南小寒
  'p-e2ce162245c308671c630e00': { v: 'top', rules: 1, blank: 'mid' },  // 7. 老人节感怀
  'p-e2ce1622bb800e6721bc0600': { v: 'top', rules: 1, blank: 'mid' },  // 8. 走过母校
  'p-e2ce162283de1867e28e0400': { v: 'top', rules: 1, blank: 'mid' },  // 9. 二〇二四今日霜降
  'p-e2ce1622224d0167f46b0c00': { v: 'top', rules: 1, blank: 'mid' },  // 10. 十月闻稻香
  'p-e2ce1622344205678c080200': { v: 'top', rules: 1, blank: 'mid' },  // 11. 二〇二四寒露
  'p-e2ce16228f8d3167d68d0300': { v: 'top', rules: 1, blank: 'mid' },  // 12. 不断改变
  'p-e2ce1622d0e6496766180f00': { v: 'top', rules: 1, blank: 'mid' },  // 13. 沉默是金
  'p-e2ce16227dc92c674fcc0e00': { v: 'top', rules: 1, blank: 'mid' },  // 14. 立冬之二
  'p-e2ce1622f9392e676f670d00': { v: 'top', rules: 1, blank: 'mid' },  // 15. 福随善良
  'p-e2ce1622d0e952674ec60500': { v: 'top', rules: 1, blank: 'mid' },  // 16. 二〇二四大雪
  'p-e2ce16221eb0c965f7d50800': { v: 'top', rules: 1, blank: 'mid' },  // 17. 喜迎新年
  'p-e2ce1622cb7ad365978c0c00': { v: 'top', rules: 1, blank: 'mid' },  // 18. 今日雨水
  'p-e2ce1622ac65d36591180300': { v: 'top', rules: 1, blank: 'mid' },  // 19. 生活如常
  'p-e2ce1622ffddd96521b10100': { v: 'top', rules: 1, blank: 'mid' },  // 20. 龙年庆元宵
  'p-e2ce16229ac1d8658da50700': { v: 'top', rules: 1, blank: 'mid' },  // 21. 元宵节愿望
  'p-e2ce1622605cdb65f2de0100': { v: 'top', rules: 1, blank: 'mid' },  // 22. 寒风二月天
  'p-e2ce16228996e06550680d00': { v: 'top', rules: 1, blank: 'mid' },  // 23. 寒潮持续
  'p-e2ce1622d087bf6568bd0c00': { v: 'top', rules: 1, blank: 'mid' },  // 24. 二〇二四立春
  'p-e2ce1622d96ec3654c230400': { v: 'top', rules: 1, blank: 'mid' },  // 25. 二〇二四随想之一
  'p-e2ce16222298c465a62a0700': { v: 'top', rules: 1, blank: 'mid' },  // 26. 二〇二四随想之二
  'p-e2ce16227d29ef65a11e0500': { v: 'top', rules: 1, blank: 'mid' },  // 27. 龙抬头好运收
  'p-e2ce16229edff2658ef10500': { v: 'top', rules: 1, blank: 'mid' },  // 28. 英雄花
  'p-e2ce162250d8f9657c950500': { v: 'top', rules: 1, blank: 'mid' },  // 29. 春分
  'p-e2ce1622b97501663ca30500': { v: 'top', rules: 1, blank: 'mid' },  // 30. 春分随想
  'p-e2ce1622983ae765bf750a00': { v: 'top', rules: 1, blank: 'mid' },  // 31. 今日惊蛰
  'p-e2ce16229105e6651f3f0f00': { v: 'top', rules: 1, blank: 'mid' },  // 32. 倒春寒
  'p-e2ce162281b1e9658e9d0300': { v: 'top', rules: 1, blank: 'mid' },  // 33. 三八节思亲
  'p-e2ce1622bb56ea65b1c10900': { v: 'top', rules: 1, blank: 'mid' },  // 34. 三八节愿望
  'p-e2ce1622eae61b66db600300': { v: 'top', rules: 1, blank: 'mid' },  // 35. 春色正浓
  'p-e2ce1622d51222663c8f0800': { v: 'top', rules: 1, blank: 'mid' },  // 36. 乡间谷雨
  'p-e2ce1622baeb2766f6550e00': { v: 'top', rules: 1, blank: 'mid' },  // 37. 到处水灾随想
  'p-e2ce162262fa2c66b2500e00': { v: 'top', rules: 1, blank: 'mid' },  // 38. 狂风暴雨随想
  'p-e2ce1622ad5e0e6662870b00': { v: 'top', rules: 1, blank: 'mid' },  // 39. 清明节
  'p-e2ce162241f41066a6690d00': { v: 'top', rules: 1, blank: 'mid' },  // 40. 春雨连连
  'p-e2ce1622fed73166d8260e00': { v: 'top', rules: 1, blank: 'mid' },  // 41. 五一快乐
  'p-e2ce16225cfd4a6623ce0c00': { v: 'top', rules: 1, blank: 'mid' },  // 42. 今日小满
  'p-e2ce162213a2506664110600': { v: 'top', rules: 1, blank: 'mid' },  // 43. 人心向善福绵身
  'p-e2ce16223a1d37660fb10e00': { v: 'top', rules: 1, blank: 'mid' },  // 44. 立夏了
  'p-e2ce162223423a6609bf0400': { v: 'top', rules: 1, blank: 'mid' },  // 45. 赞梅龙高速塌方下跪拦车英雄
  'p-e2ce16224ae165663f530400': { v: 'top', rules: 1, blank: 'mid' },  // 46. 高考接端午
  'p-e2ce1622f5596d6681f30600': { v: 'top', rules: 1, blank: 'mid' },  // 47. 无题之一
  'p-e2ce1622e49a75668b9a0a00': { v: 'top', rules: 1, blank: 'mid' },  // 48. 二〇二四今日夏至
  'p-e2ce16222f077d662afb0800': { v: 'top', rules: 1, blank: 'mid' },  // 49. 致考生
  'p-e2ce162235129d6610660300': { v: 'top', rules: 1, blank: 'mid' },  // 50. 大暑天
  'p-e2ce1622e949aa6679940b00': { v: 'top', rules: 1, blank: 'mid' },  // 51. 台风灾后
  'p-e2ce16227f6eb766685d0c00': { v: 'top', rules: 1, blank: 'mid' },  // 52. 七夕愿望
  'p-e2ce16227b1fcf66a6110f00': { v: 'top', rules: 1, blank: 'mid' },  // 53. 出伏渐渐天凉
  'p-e2ce1622bd7baf66d0920200': { v: 'top', rules: 1, blank: 'mid' },  // 54. 漫步河堤
  'p-e2ce16221e09e0666a100c00': { v: 'top', rules: 1, blank: 'mid' },  // 55. 二〇二四教师赞
  'p-e2ce16224129e46603260500': { v: 'top', rules: 1, blank: 'mid' },  // 56. 秋思
  'p-e2ce1622fe17f06658e70400': { v: 'top', rules: 1, blank: 'mid' },  // 57. 今日秋分
  'p-e2ce1622e3c1f86650490500': { v: 'top', rules: 1, blank: 'mid' },  // 58. 喜庆祖国七五生辰

  // —— 2023 年 33 首配图（2026-12-11 入站，按《2023年33首配图清单.md》）——
  // 这批实测：全 1152×2048、纸底偏差 ≤8、饱和 0.037–0.117、上方 1/3 亮度 240–245 方差 ≤15，
  // 上部三列亮度差 ≤7（基本均匀）→ 统一 v-top + blank-mid；9/13/23 上部有淡景，但均值 240+ 仍可压诗
  'p-e2ce1622ce0fcc638a400200': { v: 'top', rules: 1, blank: 'mid' },  // 1. 拥抱新程
  'p-e2ce162204d7055d8f1d0900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16220531c35c714f0d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162205ae935c083a0000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162206b2a45c67900d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162206cdc95cc1380400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162208cc875cc00a0600': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16220c65315dc4210500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16220cf0f35cc5fb0000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622105a725de7cc0e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16221510bb5decaa0e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16221a9f135d2de00300': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16221b396c5cd8040400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16221e53bd5c54390400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162220c6305c3a4d0700': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162220e8845d8f760d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622266d495c33160a00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16222859bd5c10980c00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16222912d95c2cc40900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16222fcf6b5d73830100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162235b5bd5d215c0200': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162236d3345cb0250b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622382bd05d4d5c0900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16223990175d822b0500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16223b73505c76720a00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16223cd3da5c62ec0100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16223e00455da10c0900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622427b6a5d99880000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16224419165deeec0500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16224536585c85d70d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162245962e5d9c590300': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162247fa425d86280900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16224816705cc4590c00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16225389f25c69690200': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162259ef9a5cbfbd0900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16225d04ec5c32f60200': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16225ee3215df9450e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622605a4e5d4ddd0d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16226332815c18c60900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622678add5c9fd10b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16226827565d128c0600': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16226afa145d4b250f00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16226da4d95c191e0800': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16226ecac25d5c500700': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622716acd5da5110100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622731e855c40380300': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162279e3a55dc4e80700': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16227b47a85cc7190200': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16227c2e7e5d4ced0500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162282b7f45c2d070f00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce162288fd945c82790600': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16228939bf5cc74a0100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16228c12305d15f90900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622943f4c5da8920600': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16229480be5caa440000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622988d7b5cb9040000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16229ab6b05cf1610900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16229f7d425d0af20b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16229fc5395d8f790e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622a414075d809f0b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ac622b5ded440500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b249275d210e0000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b37ed25c1bee0c00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b46f445d082b0800': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b4dc315d98510b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b8402a5cbf820900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622b999285d1df50d00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622bce24e5db2aa0500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622c1415a5dc4e50400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622c1dd5f5df6d10b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622c8c8525d1a150000': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622cad0cf5c86e10400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622cc85335cbea40100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622d049d15c8c000600': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622d903cb5c22560400': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622d93ff15c36f60900': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622da99a55cfb9d0200': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622e5df565c276f0c00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622e5e05c5d14890100': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622e652b35c23d60e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ee24f15c0c5b0500': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ee5b975d99230b00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ef2ec45d3b3e0800': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ef5ac45c06220c00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622f2e8685cc5310e00': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce1622ffed575cb0a90700': { v: 'top', rules: 1, blank: 'mid' },  // 2019
  'p-e2ce16220a292d64f9270500': { v: 'top', rules: 1, blank: 'mid' },  // 2. 清明节思亲
  'p-e2ce16223ced6064d33f0200': { v: 'top', rules: 1, blank: 'mid' },  // 3. 母亲节想念父母亲
  'p-e2ce16220d126a648c1e0800': { v: 'top', rules: 1, blank: 'mid' },  // 4. 癸卯年小满
  'p-e2ce16226692786444870700': { v: 'top', rules: 1, blank: 'mid' },  // 5. 六一随感
  'p-e2ce16220cb480643e0a0000': { v: 'top', rules: 1, blank: 'mid' },  // 6. 赠高考学子二〇二三年
  'p-e2ce1622434587641ab20600': { v: 'top', rules: 1, blank: 'mid' },  // 7. 二〇二三咏荷
  'p-e2ce1622fce99164d3170300': { v: 'top', rules: 1, blank: 'mid' },  // 8. 癸卯夏至
  'p-e2ce1622043a9364a93e0400': { v: 'top', rules: 1, blank: 'mid' },  // 9. 端午节祈愿
  'p-e2ce162252929564e5210000': { v: 'top', rules: 1, blank: 'mid' },  // 10. 雨后江景
  'p-e2ce16229e4ead6493ec0500': { v: 'top', rules: 1, blank: 'mid' },  // 11. 今天入伏
  'p-e2ce1622ba8cb164f7f10400': { v: 'top', rules: 1, blank: 'mid' },  // 12. 炎天随想
  'p-e2ce1622af3bd264ee000300': { v: 'top', rules: 1, blank: 'mid' },  // 13. 癸卯年立秋
  'p-e2ce16222a8dd864b7bc0700': { v: 'top', rules: 1, blank: 'mid' },  // 14. 石头
  'p-e2ce1622f9d2e46405910700': { v: 'top', rules: 1, blank: 'mid' },  // 15. 癸卯七夕节
  'p-e2ce16221857ef6426da0c00': { v: 'top', rules: 1, blank: 'mid' },  // 16. 中元节思念
  'p-e2ce1622d0c5f5645fda0500': { v: 'top', rules: 1, blank: 'mid' },  // 17. 人生有梦
  'p-e2ce1622691cfc641e8e0c00': { v: 'top', rules: 1, blank: 'mid' },  // 18. 多地水灾祈愿
  'p-e2ce16224cb60965b8510500': { v: 'top', rules: 1, blank: 'mid' },  // 19. 近中秋随想
  'p-e2ce1622ac3f146561410d00': { v: 'top', rules: 1, blank: 'mid' },  // 20. 异乡人
  'p-e2ce162275e5166570ac0d00': { v: 'top', rules: 1, blank: 'mid' },  // 21. 他乡中秋节
  'p-e2ce16228120196595aa0900': { v: 'top', rules: 1, blank: 'mid' },  // 22. 二〇二三庆祝国庆
  'p-e2ce16228fc922652b9d0700': { v: 'top', rules: 1, blank: 'mid' },  // 23. 癸卯寒露
  'p-e2ce162293df346500f20500': { v: 'top', rules: 1, blank: 'mid' },  // 24. 又是重阳节
  'p-e2ce1622f90b3665293d0c00': { v: 'top', rules: 1, blank: 'mid' },  // 25. 九九老人节
  'p-e2ce162259de376558330700': { v: 'top', rules: 1, blank: 'mid' },  // 26. 二〇二三今日霜降
  'p-e2ce1622c3823c65a4d30b00': { v: 'top', rules: 1, blank: 'mid' },  // 27. 沉痛悼念李克强总理
  'p-e2ce16224bef4465ea790d00': { v: 'top', rules: 1, blank: 'mid' },  // 28. 夜色来得早
  'p-e2ce1622c77a4a65f3030e00': { v: 'top', rules: 1, blank: 'mid' },  // 29. 立冬之一
  'p-e2ce1622382a746503380c00': { v: 'top', rules: 1, blank: 'mid' },  // 30. 享受清茗
  'p-e2ce1622cfcd7d65d8f50a00': { v: 'top', rules: 1, blank: 'mid' },  // 31. 二〇二三藏头诗一首
  // 32. 二〇二三冬至 → 精选页 dongzhi-23，已有专属旧图，本批不覆盖（文件名对不上，见群说明）
  'p-e2ce162282cd8a65ba0e0700': { v: 'top', rules: 1, blank: 'mid' },  // 33. 锻炼坚持不放松

  // —— 2022 年 6 首 + 2020 年 5 首配图（2026-12-11 入站，按《待配图诗清单.md》）——
  // 统一 v-top；上部三列亮度差小（≤7）用 blank-mid，某侧明显更亮再改 left/right
  'p-e2ce162242c7376374bb0800': { v: 'top', rules: 1, blank: 'mid' },  // 2022-1. 二〇二二庆祝国庆
  'p-e2ce1622d2963a63590d0000': { v: 'top', rules: 1, blank: 'mid' },  // 2022-2. 九九敬老节
  'p-e2ce16228d905e635c3b0000': { v: 'top', rules: 1, blank: 'mid' },  // 2022-3. 暖冬美景
  'p-e2ce16229bbd3e633e7b0800': { v: 'top', rules: 1, blank: 'mid' },  // 2022-4. 似夏重阳节
  'p-e2ce162266e8106235050900': { v: 'top', rules: 1, blank: 'right' }, // 2022-5. 今日（右上一片亮，诗压右侧）
  'p-e2ce162237b0186384ec0000': { v: 'top', rules: 1, blank: 'mid' },  // 2022-6. 二〇二二今日白露
  'p-e2ce162213a88d5f9af10c00': { v: 'top', rules: 1, blank: 'left' }, // 2020-1. 二〇二〇无题之二（中上偏暗，诗压左）
  'p-e2ce162236f1925f7c240a00': { v: 'top', rules: 1, blank: 'mid' },  // 2020-2. 二〇二〇霜降
  'p-e2ce162263a91e5fece20a00': { v: 'top', rules: 1, blank: 'mid' },  // 2020-3. 二〇二〇无题之一
  'p-e2ce16228a78255f3f620b00': { v: 'top', rules: 1, blank: 'mid' },  // 2020-4. 二〇二〇八一颂
  'p-e2ce16224da62f5f49400900': { v: 'top', rules: 1, blank: 'mid' },  // 2020-5. 庚子立秋随想
  // —— 2013–2018 年 205 首配图（2026-12-18 入站，风格一三混搭，上部淡景过渡）——
  'p-e2ce1622006f9e5978c20c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162200953b550eaa0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622033d575aa0f90100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220346b85818c70600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220423565776ac0b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162204a5f05610d60d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162205164053f7700000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622053d775afe950a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162205b82a54463c0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220711315b94b50000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162207ffc45ab61e0400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220abe025624b30c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220b242b55db280800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220db4cc5437e50600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16220e18f35aac2f0200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162212d1b75294ce0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162212faf75bc2550700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622136cf65481690b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622143c575a36230700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162214aec55b34680600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162215493c587e8a0600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162217c68354cdfa0200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162219380a5b16140f00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221a89815541b60000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221b1b995b9a340000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221b7279564e5b0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221ba6cc5b68cd0400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221d338655b9ed0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221da4645592740d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221e123b529b7c0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16221fcd2b5be7930d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162223b69a5a76100700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622269d075bada60e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162227ca8c55cd240000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622291ec354b3e30b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222930ea5500500b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222999225b51150600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222acc3952e3d70900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222f8fbc54e0000200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222fb33b5b503c0100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16222fe1005559790d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622307e7e57a5820200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162231682b571e290500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162232112a5b55ef0200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622352eb05bc2960500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162235381c587a360200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223726b35499100900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162237330e5886a30200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162238b7d45af4fe0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223902a75bbb400900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223c84e35b08bc0300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223e0dfa5605f90800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223e681953f6410700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223e73a25bb6700500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223f5de35432f50900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223fb50e5ba09a0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16223ff3ef5a5a860000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162241a9d95a46f50400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162241ee1955c8b90000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162242f9fe5a6d4e0a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16224404395b11e50800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16224431cf5b9c6f0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622465d285c6b7f0600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16224888ed5a55c50600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162248b04555a81b0b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162249ba3f5a99a00500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16224cb7f354baf50100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16224deee45b8c6e0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162250a729530d030300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162251904755b7230900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622574d045b2c7e0d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162257b30e5b87df0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162257ee5d55d32d0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162258eea05b2a260100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622596e8f55ead50100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16225c8a0f58e8770d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16225dc98759dce80500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16225defed57f31f0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16225f14fb541bdd0400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226032a95a27ee0c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226096485b56a10300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226109d654b5640700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226246b652a6e00200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622628bc75477f80900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622642c2d5b09220d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162264eb085b13e70400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622662de5542e6d0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162267753c55b3b10900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162268d0e8571ba00700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162268d1075b1a1b0f00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226a403355b7300c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226b8a24583f2a0a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226d0c685ab34e0300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16226f540655b0370e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227048725bfc830300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162270dd1953dd7d0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227164a35b5b070c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622735ffe544f820900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227445405563860100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622751e225ba2060a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227681e05a20560c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162278c1425542810300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227940a95701960300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227b6b9e5b2f3b0d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227caf065c6dc50600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227d196d5b5da50600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227d557157fbce0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16227d79605bce050a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162280acde5419aa0300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162282e1e15ab9eb0500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162282f08c57771a0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228311665767c10900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162287800e5ca7760600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228a983f5b89d60d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228aa6695b79280200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228cf63c5b03810b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228dee935ba1ef0e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228e3f195ba5cb0a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228ed6e25baadb0200': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228f20eb54fd860400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16228fb4fa5bfcc60100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162291ab875bac060e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229341ee5a0f900600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622938c76545f370e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162296291b5331300600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162296677455da110600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622990c9657552f0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622997c3055c9fb0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce162299bcb0595b260e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229a411e5c18300b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229d0dc354939f0400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229dc9245b96d80c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229e3c005bf90d0100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229ec77b567bf00b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce16229eec7e5be3490d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622a0495f559e100d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622a5fff356cfb50100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622a655855692570c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ab811a55732a0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622af69265b13590d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b0e39854677b0900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b12fe55461a30700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b2226d5561670d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b22e1a5b32310e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b2b25c5ad3400400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b6fa8f5b81030400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b93f9057b9560000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622b97ffa5450c20d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622bb33955b9fb30b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622bdd6225cd6970400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622bf292257cdec0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622bf8f275caf070900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c1b6f35428f00400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c2ef9454677a0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c6a43a53a2e40c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c7262f5b31710600': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c7287c5b37910a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c7544d57c8200300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622c985995aa45c0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ca6fcb545a430700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622cb929d56ba450b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622cbeb485a43e10000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622cc0e445b8de30300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622cc71d154ffda0400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ce58705b2dbb0d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ce728155a8300a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622cf5a035324cc0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d0b8425b6e780900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d1108c5b7d600a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d136eb5488cc0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d329b7541aa60a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d34ae15b90350400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d3573a55d0680b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d573db5aae370100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622d8f2175bf4370700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622db0b355b9b900d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622db0cc458c8f40700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ded4e75aa8550c00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622df5c16573ffd0700': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622dfdbd05afd400100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e036c75b0bed0d00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e03c3f5788680300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e0fea35454c00a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e1322d559ef30b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e42de95419e10400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e627105beae80100': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e6b77c5951ea0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622e7030855c1e40900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622eade6f57537e0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622eae1ab5431ed0800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622eb31905a78950300': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ebd6c5566fde0e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ebf4a259b1330800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622ee12ac59ec840400': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622efc94a55cd860800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622f258c8540c840b00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622f3ab39552cf70800': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622f738295ba61a0a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622f768f5565dde0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622f773775b6d8a0e00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622fa4c2e5beb050900': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622faadba59b23e0a00': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622fb1d2c5914c20500': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622fcecab54374b0000': { v: 'top', rules: 1, blank: 'mid' },
  'p-e2ce1622fe83e052eeba0d00': { v: 'top', rules: 1, blank: 'mid' },

  // —— 2026-12-13~2027-01-01 朋友圈新诗 7 首配图（2027-01-01 入站，上方留白压诗）——
  'p-sns_20261213121400': { v: 'top', rules: 1, blank: 'mid' },  // 山村晨运
  'p-sns_20261219151400': { v: 'top', rules: 1, blank: 'mid' },  // 冬雨绵绵
  'p-sns_20261222061600': { v: 'top', rules: 1, blank: 'mid' },  // 今日冬至
  'p-sns_20261231191400': { v: 'top', rules: 1, blank: 'mid' },  // 又是辞旧迎新时
  'p-sns_20270101130700': { v: 'top', rules: 1, blank: 'mid' },  // 元旦艳阳天
  'p-sns_20270101130900': { v: 'top', rules: 1, blank: 'mid' },  // 新年感怀
  'p-sns_20270101130901': { v: 'top', rules: 1, blank: 'mid' },  // 羊年大吉

};

/* 干支 */
function ganZhi(year) {
  const g = '甲乙丙丁戊己庚辛壬癸', z = '子丑寅卯辰巳午未申酉戌亥';
  const n = year - 4;
  return g[((n % 10) + 10) % 10] + z[((n % 12) + 12) % 12];
}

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
  // 精确到日：2026年01月01日 → 2026.01.01；缺日则只到月
  const m = /^(\d{4})年(\d{2})月(\d{2})日/.exec(p.date || '');
  if (m) return `${m[1]}.${m[2]}.${m[3]}`;
  const m2 = /^(\d{4})年(\d{2})月/.exec(p.date || '');
  return m2 ? `${m2[1]}.${m2[2]}` : (p.date || '');
}
// 精确到日的短日期（目录用）：年月日 → 月.日
function dayDate(p) {
  const m = /^(\d{4})年(\d{2})月(\d{2})日/.exec(p.date || '');
  if (m) return `${+m[2]}.${+m[3]}`;
  const m2 = /^(\d{4})年(\d{2})月/.exec(p.date || '');
  return m2 ? `${+m2[2]}.?` : (p.date || '');
}
function isoDate(p) {
  // 优先用作者填写的本地日期（与页面展示、目录一致），避免 UTC 转换导致差一天
  const m = /^(\d{4})年(\d{2})月(\d{2})日/.exec(p.date || '');
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const d = new Date(p.ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* ---------- 图片 ---------- */
fs.mkdirSync('assets/img', { recursive: true });
const imgMeta = {};

async function processImages() {
  // 精选 10 首：png 源
  for (const p of poems) {
    const src = path.join(ROOT, 'img', p.slug + '.png');
    if (!fs.existsSync(src) || fs.statSync(src).size < 20000) { imgMeta[p.slug] = { missing: true }; console.log('  ! 缺图', p.slug); continue; }
    if (!sharp) { imgMeta[p.slug] = { raw: `img/${p.slug}.png` }; continue; }
    try {
      const base = sharp(src).rotate();
      const meta = await base.metadata();
      await sharp(src).resize({ width: 1200, withoutEnlargement: false }).webp({ quality: 76 }).toFile(`assets/img/${p.slug}-1200.webp`);
      await sharp(src).resize({ width: 800 }).webp({ quality: 66 }).toFile(`assets/img/${p.slug}-800.webp`);
      await sharp(src).resize(1200, 630, { fit: 'cover', position: 'right' }).jpeg({ quality: 80 }).toFile(`assets/img/${p.slug}-og.jpg`);
      const outW = 1200;
      const outH = Math.round(meta.height * (outW / meta.width));
      imgMeta[p.slug] = { w: meta.width, h: meta.height, outW, outH };
      console.log(`  ✓ ${p.slug} ${meta.width}x${meta.height}`);
    } catch (e) {
      imgMeta[p.slug] = { missing: true };
      console.log('  ! 图片处理失败', p.slug, e.message);
    }
  }
  // 全量诗里的带图诗（2026 新配图，webp 源）：生成 1200/800 尺寸 + intrinsic
  const webpSlugs = fs.existsSync('img')
    ? fs.readdirSync('img').filter(f => f.endsWith('.webp')).map(f => f.replace(/\.webp$/, ''))
    : [];
  for (const slug of webpSlugs) {
    if (imgMeta[slug]) continue;
    const src = path.join(ROOT, 'img', slug + '.webp');
    if (!sharp) { imgMeta[slug] = { raw: `img/${slug}.webp` }; continue; }
    try {
      const meta = await sharp(src).metadata();
      await sharp(src).resize({ width: 1200, withoutEnlargement: false }).webp({ quality: 76 }).toFile(`assets/img/${slug}-1200.webp`);
      await sharp(src).resize({ width: 800 }).webp({ quality: 66 }).toFile(`assets/img/${slug}-800.webp`);
      await sharp(src).resize(1200, 630, { fit: 'cover', position: 'center' }).jpeg({ quality: 80 }).toFile(`assets/img/${slug}-og.jpg`);
      const outW = 1200;
      const outH = Math.round(meta.height * (outW / meta.width));
      imgMeta[slug] = { w: meta.width, h: meta.height, outW, outH, webp: true };
      console.log(`  ✓ ${slug} (webp配图) ${meta.width}x${meta.height}`);
    } catch (e) {
      imgMeta[slug] = { missing: true };
      console.log('  ! webp 图处理失败', slug, e.message);
    }
  }
}

/* ---------- 页面片段 ---------- */
/* AI 赏析面板：入口是底栏按钮组里的「赏析」按钮（见 bottomBar），面板默认隐藏、点开才看 */
function appreciationPanelHtml(text) {
  if (!text) return '';
  return `
  <div class="appreciation-panel" id="appreciation-panel" data-appreciation-panel hidden>
    <button class="appreciation-close" data-appreciation-close aria-label="关闭赏析">×</button>
    <p class="appreciation-label"><b>AI</b> 赏析</p>
    <p class="appreciation-text">${ESC(text)}</p>
  </div>`;
}

function poemSection(p, i, total, { eager = false, headingLevel = 2, root = '', noImg = false, titleLink = null, scrollHint = false, bgSlug = null, pageHref = null, layoutOverride = null } = {}) {
  // 过滤：body 首行若与标题相同（重复标题行），不当作诗句列
  const rawCols = toColumns(p.body);
  const titleNorm = (p.title || '').replace(/[，。；！？、\s]/g, '');
  const cols = rawCols.filter(c => c.replace(/[，。；！？、\s]/g, '') !== titleNorm);
  // data-lines 放在 HTML 双引号属性里：必须把 " < > & 转成实体，浏览器读 dataset 时会自动还原
  // 不能用 JSON_SAFE（它只转义 < >，不转义 "），否则属性值会在内部引号处被截断，JSON.parse 报 "Unexpected end of JSON input"
  const linesJson = ESC(JSON.stringify(cols));
  const imgSlug = bgSlug || p.slug;
  const srcset = fs.existsSync(`assets/img/${imgSlug}-800.webp`)
    ? `${root}assets/img/${imgSlug}-800.webp 800w, ${root}assets/img/${imgSlug}-1200.webp 1200w`
    : '';
  // img src 用现成的 -og.jpg：浏览器实际走 picture/source 与 srcset 的 WebP（画面不变），
  // 但微信默认抓取常看正文第一张 img 的 src，WebP 它不识别会只剩裸链接，JPG 才抓得到卡片图
  const src = fs.existsSync(`assets/img/${imgSlug}-og.jpg`)
    ? `${root}assets/img/${imgSlug}-og.jpg`
    : (fs.existsSync(`assets/img/${imgSlug}-1200.webp`)
      ? `${root}assets/img/${imgSlug}-1200.webp`
      : `${root}img/${imgSlug}.png`);
  const dim = imgMeta[imgSlug] || {};
  const dimAttr = dim.outW ? ` width="${dim.outW}" height="${dim.outH}"` : '';
  // 手机(≤1024px)固定拿 -800 小图(40-140KB)，桌面(≥1025px)才按 srcset 挑 1200 大图
  const imgAttrs = `${dimAttr}
        alt="${ESC(p.title)} — 据诗意生成的 AI 水墨插画"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"`;
  const bgImgTag = fs.existsSync(`assets/img/${imgSlug}-800.webp`)
    ? `<picture><source media="(max-width: 1024px)" srcset="${root}assets/img/${imgSlug}-800.webp" sizes="100vw" type="image/webp"><img src="${src}"${srcset ? ` srcset="${srcset}" sizes="(min-width: 1025px) 100vw"` : ''}${imgAttrs}></picture>`
    : `<img src="${src}"${srcset ? ` srcset="${srcset}" sizes="100vw"` : ''}${imgAttrs}>`;

  const T = headingLevel;
  let delay = 1;
  // *字* 标记 → <b>粗体</b>（数据层用星号标记，HTML 层转粗体；海报/搜索各自处理）
  const rich = (t) => ESC(t).replace(/\*([^*]+)\*/g, '<b>$1</b>');
  const colHtml = cols.map(c => `<p class="col" style="--i:${delay++}">${rich(c)}</p>`).join('\n        ');

  // 布局
  const L = layoutOverride || LAYOUT[p.slug] || { v: 'right' };
  const classes = ['poem', 'v-' + L.v];
  if (L.rules) classes.push('rules');
  if (L.air) classes.push('air');
  if (L.tag) classes.push('tagged');
  if (L.sink) classes.push('sink');
  if (L.sky) classes.push('sky');
  if (L.defaultbg) classes.push('defaultbg');
  // 留白重心（按图分析结论）：left/mid/right 决定诗块水平位置
  if (L.blank) classes.push('blank-' + L.blank);

  // 起首干支签（tagged 才加）
  const tagHtml = L.tag ? `<div class="tag" style="--i:${delay}">${ganZhi(new Date(p.ts * 1000).getFullYear())}</div>` : '';

  const titleHtml = titleLink
    ? `<h${T} class="title" style="--i:0"><a href="${titleLink}">${ESC(p.title)}</a></h${T}>`
    : `<h${T} class="title" style="--i:0">${ESC(p.title)}</h${T}>`;
  const verseInner = `${titleHtml}\n        ${colHtml}`;

  return `
    <section class="${classes.join(' ')}" id="${p.slug}" data-index="${i}" data-total="${total}"
      data-slug="${p.slug}"${pageHref ? ` data-page="${ESC(pageHref)}"` : ''} data-title="${ESC(p.title)}" data-date="${ESC(p.date)}"
      data-lines="${linesJson}">
      ${noImg ? '<div class="bg plain-bg"></div>' : `<div class="bg">${bgImgTag}</div>`}
      <div class="veil"></div>
      <div class="verse">
        ${verseInner}
        ${tagHtml}
        <div class="siggroup" style="--i:${delay}">
          <span class="sig">${ESC(cfg.author)}</span>
          <span class="seal"><img src="${root}assets/img/seal.png" alt="严美珠印" width="256" height="256"></span>
        </div>
      </div>
      <div class="footnote">${ESC(niceDate(p))}</div>
      ${scrollHint ? '<button class="scroll-hint" aria-label="向下滑动" tabindex="-1"><span></span><span></span><span></span></button>' : ''}
    </section>`;
}

const topbar = (root = '', { withSearch = false } = {}) => `
  <div class="topbar">
    <a class="brand" href="${root}index.html">${ESC(cfg.title)}</a>
    ${withSearch ? `<span class="top-right"><button class="search-btn-inbar" data-search aria-label="搜索诗"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><line x1="16" y1="16" x2="21" y2="21"/></svg></button></span>` : ''}
  </div>`;

/* 首页专属栏：右上角悬浮（音乐/分享，分享卡只留返回） + 左下角目录 + 右下角简介 */
function homeBar(todayHref = '') {
  return `
  <div class="home-actions">
    <button class="btn music-btn" data-action="music" aria-label="播放或暂停背景音乐"><i class="music-ico">♪</i></button>
    <button class="btn primary" data-action="share">分享</button>
  </div>
  <a class="home-mulu" href="mulu.html">目录</a>
  <button class="home-intro" data-action="intro">简介</button>`;
}

/* 简介弹窗（首页）：函数形式，避免与 introHeading/introText 的定义顺序冲突 */
const introDialog = () => `
  <div class="intro-modal" data-intro-modal role="dialog" aria-label="本站简介">
    <div class="intro-card">
      <h2 class="intro-head">${ESC(introHeading)}</h2>
      <p class="intro-body">${ESC(introText)}</p>
      <button class="btn intro-close" data-action="intro-close">知道了</button>
    </div>
  </div>`;

function bottomBar({ withNav = false, prevHref = null, nextHref = null, prev = null, next = null, noShare = false, root = '', showIntro = false, showRandom = false, showFind = false, showMulu = true, appreciation = '', recitationTid = '' } = {}) {
  const pHref = prevHref !== null ? prevHref : (prev ? prev.slug + '.html' : null);
  const nHref = nextHref !== null ? nextHref : (next ? next.slug + '.html' : null);
  // 顺序：简介(左) → 随机赏诗 → 查找 → 上一首 → 下一首 → 赏析 → 朗诵 → 目录(右)
  const items = [];
  if (showIntro) items.push('<button class="bbtn" data-action="intro">简介</button>');
  if (showRandom) items.push('<button class="bbtn" data-action="random">随机赏诗</button>');
  if (showFind) items.push('<button class="bbtn" data-action="find">查找</button>');
  if (withNav) {
    items.push(`<a class="bbtn" href="${pHref || 'javascript:void 0'}" ${pHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>上一首</a>`);
    items.push(`<a class="bbtn" href="${nHref || 'javascript:void 0'}" ${nHref ? '' : 'aria-disabled="true" style="pointer-events:none;opacity:.35"'}>下一首</a>`);
  }
  if (appreciation) items.push('<button class="bbtn" data-action="appreciation" aria-expanded="false" aria-controls="appreciation-panel">赏析</button>');
  if (recitationTid && fs.existsSync(`assets/audio/${recitationTid}.mp3`)) items.push(`<button class="bbtn" data-action="recitation" data-audio="${root}assets/audio/${ESC(recitationTid)}.mp3" aria-pressed="false" aria-label="播放朗诵">朗诵</button>`);
  if (showMulu) items.push(`<a class="bbtn" href="${root}mulu.html">目录</a>`);
  const shareBtns = noShare ? '' : `
      <button class="btn primary" data-action="share">分享</button>`;
  return `
  <div class="home-actions">
    <button class="btn music-btn" data-action="music" aria-label="播放或暂停背景音乐"><i class="music-ico">♪</i></button>
    ${shareBtns}
  </div>
  <nav class="bottombar-nav${appreciation ? ' has-appreciation' : ''}${recitationTid ? ' has-recitation' : ''}">${items.join('')}</nav>${appreciationPanelHtml(appreciation)}`;
}

function html({ title, desc, canonical, ogImage, ogImageAlt = '', robots = 'index,follow,max-image-preview:large', bodyClass = '', inner, bottom, head = '', root = '', preloadSlug = '', ogType = 'article' }) {
  // 响应式预载：手机(≤1024px)预载 -800 小图、桌面预载 -1200，与 <picture> 口径完全一致，否则会预载错图
  let preloadTag = '';
  if (preloadSlug && fs.existsSync(`assets/img/${preloadSlug}-1200.webp`)) {
    const has800 = fs.existsSync(`assets/img/${preloadSlug}-800.webp`);
    preloadTag = has800
      ? `<link rel="preload" as="image" media="(max-width: 1024px)" href="${root}assets/img/${preloadSlug}-800.webp" fetchpriority="high">` +
        `<link rel="preload" as="image" media="(min-width: 1025px)" href="${root}assets/img/${preloadSlug}-1200.webp" fetchpriority="high">`
      : `<link rel="preload" as="image" href="${root}assets/img/${preloadSlug}-1200.webp" fetchpriority="high">`;
  }
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${ESC(title)}</title>
<meta name="description" content="${ESC(desc)}">
<meta name="author" content="${ESC(cfg.author)}">
<meta name="robots" content="${ESC(robots)}">
<link rel="canonical" href="${ESC(canonical)}">
<meta name="theme-color" content="#f7f3e9">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="${ESC(ogType)}">
<meta property="og:site_name" content="${ESC(cfg.title)}">
<meta property="og:title" content="${ESC(title)}">
<meta property="og:description" content="${ESC(desc)}">
<meta property="og:url" content="${ESC(canonical)}">
<meta property="og:image" content="${ESC(ogImage)}">
<meta property="og:image:secure_url" content="${ESC(ogImage)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:alt" content="${ESC(ogImageAlt || title)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${ESC(title)}">
<meta name="twitter:description" content="${ESC(desc)}">
<meta name="twitter:image" content="${ESC(ogImage)}">
<meta name="description" content="${ESC(desc)}">
<meta itemprop="name" content="${ESC(title)}">
<meta itemprop="description" content="${ESC(desc)}">
<meta itemprop="image" content="${ESC(ogImage)}">
<link rel="icon" href="${root}assets/img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="${root}assets/img/favicon-48.png" type="image/png" sizes="48x48">
<link rel="icon" href="${root}assets/img/favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" sizes="180x180" href="${root}assets/img/apple-touch-icon.png">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="preload" as="font" type="font/woff2" href="${root}assets/KaiShu.woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/style.css?v=${ASSET_VER}">
${preloadTag}
${head}
</head>
<body class="${bodyClass}" data-site="${ESC(cfg.siteUrl)}" data-seal="${ESC(cfg.sealText)}"${root ? ` data-root="${root}"` : ''}>
${inner}
${bottom}
<script src="${root}assets/appreciation.js?v=${ASSET_VER}" defer></script>
<script src="${root}assets/recitation.js?v=${ASSET_VER}" defer></script>
<script src="${root}assets/app.js?v=${ASSET_VER}" defer></script>
<script>
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('${root}sw.js').catch(() => {});
  }
</script>
</body>
</html>`;
}

/* ---------- 生成 ---------- */
await processImages();

const total = poems.length;
const firstPoem = poems[0];
// 精选 10 首的 slug 集合（多处要用，提前定义）
const featuredSlugs = new Set(poems.map(p => p.slug));
// 精选页在 poemsAll 里的时间序索引（用于上下首）
const allIndexFeatured = new Map(poemsAll.map((x, i) => [x.slug, i]));

// index.html —— 今日推荐（前端按天轮换，不再写死）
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

const todayPoolJson = JSON_SAFE(todayPoolData);

const todaySection = poemSection(
  { ...todayPoem, body: todayPoem.body },
  0, 1,
  {
    eager: true, headingLevel: 1, root: '',
    noImg: !todayHasImg,
    titleLink: null,
    pageHref: todayHref,
    layoutOverride: { v: 'top', rules: true, blank: 'left' },
  }
)
  // 统一版式：与诗页一致（v-top + rules 竖线），有配图时不加 plain
  .replace(/class="poem /, `class="poem ${todayHasImg ? '' : 'plain '}`);

const indexInner = `${topbar('', { hideMulu: true })}
<main class="stage">
  <div class="today-badge">今日推荐</div>
  <div class="today-mount">${todaySection}</div>
<script>window.__TODAY_POOL__ = ${todayPoolJson};</script>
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
  ogType: 'website',
  inner: indexInner,
  bottom: bottomBar({ showIntro: true, showRandom: true }),
  head: `<script src="assets/today.js?v=${ASSET_VER}" defer></script>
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
console.log(`✓ index.html（今日推荐前端轮换，候选池 ${todayPool.length} 首；构建期示例：${todayPoem.title}）`);

// 每首一页
poems.forEach((p, i) => {
  const prev = poems[i - 1] || null;
  const next = poems[i + 1] || null;
  const cols = toColumns(p.body);
  const desc = `${cols.slice(0, 2).join('')} —— 严美珠《${p.title}》，${p.date}。`;
  const inner = `${topbar()}
<main class="stage">
${poemSection(p, i, total, { eager: true, headingLevel: 1, pageHref: `${p.slug}.html` })}
</main>`;
  // 按 poemsAll 时间序找邻居
  const fIdx = allIndexFeatured.get(p.slug);
  const featuredPrev = (fIdx != null && fIdx > 0) ? poemsAll[fIdx - 1] : null;
  const featuredNext = (fIdx != null && fIdx < poemsAll.length - 1) ? poemsAll[fIdx + 1] : null;

  const pageBottom = bottomBar({
    withNav: true,
    prevHref: featuredPrev ? (featuredSlugs.has(featuredPrev.slug) ? `${featuredPrev.slug}.html` : `p/${featuredPrev.slug}.html`) : null,
    nextHref: featuredNext ? (featuredSlugs.has(featuredNext.slug) ? `${featuredNext.slug}.html` : `p/${featuredNext.slug}.html`) : null,
    showIntro: false,
    appreciation: appreciationByTid.get(p.tid) || '',
    recitationTid: p.tid || '',
  });
  fs.writeFileSync(`${p.slug}.html`, html({
    title: `${p.title}｜${cfg.title}`,
    desc,
    canonical: `${cfg.siteUrl}/${p.slug}.html`,
    ogImage: `${cfg.siteUrl}/assets/img/${p.slug}-og.jpg`,
    ogImageAlt: `${p.title} — 诗意水墨插画`,
    preloadSlug: p.slug,
    inner,
    bottom: pageBottom,
    head: `<script type="application/ld+json">${JSON_SAFE({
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

// mulu.html — 全诗目录页（竖排手卷风格）
// mulu.html — 全诗目录页（按年份一排横向滚动，每排最左动态箭头）

// 按年份分组
const byYear = new Map();
for (const p of poemsAll) {
  const y = String(new Date(p.ts * 1000).getFullYear());
  if (!byYear.has(y)) byYear.set(y, []);
  byYear.get(y).push(p);
}
const years = [...byYear.keys()].sort((a, b) => b - a);

// 每一项：竖排条目
function muluItem(p) {
  const isFeatured = featuredSlugs.has(p.slug);
  const link = isFeatured ? `${p.slug}.html` : `p/${p.slug}.html`;
  return `
      <a class="mulu-item" href="${link}">
        <span class="mulu-title">${ESC(p.title)}</span>
        <span class="mulu-date">${ESC(dayDate(p))}</span>
      </a>`;
}

// 年份轮盘：每年一屏，纵向滑动切换（第一屏 2026，往下滑到 2025…）
// 每屏两个年份：上半新、下半旧（2026+2025 一格，2024+2023 一格……）
const yearGroups = [];
for (let i = 0; i < years.length; i += 2) {
  yearGroups.push(years.slice(i, i + 2));
}

const yearPanelOf = (y) => {
  const items = byYear.get(y).map(muluItem).join('');
  const span = `${byYear.get(y).length} 首`;
  return `
      <div class="mulu-half" id="yr-${y}" data-year="${y}">
        <div class="mulu-panel-head">
          <span class="mulu-year"><b>${y}</b><i>年</i></span>
          <span class="mulu-span">${span}</span>
        </div>
        <div class="mulu-track">${items}</div>
      </div>`;
};

const yearPanels = yearGroups.map((g, gi) => `
    <section class="mulu-panel" id="grp-${g[0]}">
      ${g.map(yearPanelOf).join('')}
      <span class="mulu-arrow" aria-hidden="true"></span>
    </section>`).join('');

const muluInner = `${topbar('', { hideMulu: true })}
<main class="stage mulu-stage">
    <div class="verse mulu-verse">
      <div class="mulu-heading">
        <div class="mulu-title-row">
          <span class="mulu-orn"></span>
          <h1 class="mulu-title-main">${ESC(cfg.title)}</h1>
          <span class="mulu-orn mulu-orn-r"></span>
        </div>
        <span class="mulu-count">全 ${NUM[poemsAll.length] || poemsAll.length} 首</span>
      </div>
      <div class="mulu-wheel" data-mulu-wheel>${yearPanels}</div>
    </div>
</main>
${introDialog()}`;

const firstAll = poemsAll[0] || firstPoem;
const lastAll = poemsAll[poemsAll.length - 1] || firstPoem;
const muluBottom = bottomBar({ noShare: true, showIntro: true, showFind: true, showMulu: false });
fs.writeFileSync('mulu.html', html({
  title: `全诗目录 · ${cfg.title}`,
  desc: `${cfg.title}，${cfg.author}原创诗文全 ${poemsAll.length} 首，从 ${firstAll.date || ''} 到 ${lastAll.date || ''}，按时间排列。`,
  canonical: `${cfg.siteUrl}/mulu.html`,
  ogImage: `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`,
  inner: muluInner,
  bottom: muluBottom,
  bodyClass: 'is-mulu',
  ogType: 'website',
}), 'utf8');
console.log(`✓ mulu.html（${poemsAll.length} 首，${years.length} 个年份行）`);

// 全量诗单页：有配图的诗生成带图精排页，无配图生成纯纸色竖排轻量页（p/<slug>.html）
fs.mkdirSync('p', { recursive: true });
let plainCount = 0, imgCount = 0;
// 上一首/下一首：按 poemsAll 时间序邻居
// 注意：本页在 p/ 子目录下，所以同目录内用 <slug>.html，跳到精选页要用 ../<slug>.html
const DEFAULT_BG = '_generic';   // 无配图诗的通用背景（青野 #363 给的水乡图，2026-12-10 换上）
const allIndex = new Map(poemsAll.map((x, i) => [x.slug, i]));
const neighborHref = (x) => (featuredSlugs.has(x.slug) ? `../${x.slug}.html` : `${x.slug}.html`);
for (const p of poemsAll) {
  if (featuredSlugs.has(p.slug)) continue;
  const cols = toColumns(p.body);
  const hasImg = fs.existsSync(`img/${p.slug}.webp`) || fs.existsSync(`img/${p.slug}.png`);
  // 有配图：用 v-top 版式（上方留白压诗）+ rules 竖线，与 2026 年一致
  // 单页也要走 LAYOUT 表：blank（留白重心）决定诗块水平位置，缺了就居中，容易压到主体
  const pageLayout = LAYOUT[p.slug] || { v: 'top', rules: 1 };
  const sectionHtml = hasImg
    ? poemSection(p, 0, 1, { eager: true, headingLevel: 1, root: '../', pageHref: `p/${p.slug}.html`, layoutOverride: pageLayout })
    : poemSection(p, 0, 1, { eager: true, headingLevel: 1, root: '../', bgSlug: DEFAULT_BG, pageHref: `p/${p.slug}.html`, layoutOverride: { v: 'top', rules: 1, defaultbg: true } });
  const inner = `${topbar('../')}
<main class="stage">
${sectionHtml}
</main>`;
  const idx = allIndex.get(p.slug);
  const prev = idx > 0 ? poemsAll[idx - 1] : null;
  const next = idx < poemsAll.length - 1 ? poemsAll[idx + 1] : null;
  const navBottom = bottomBar({
    withNav: true,
    prevHref: prev ? neighborHref(prev) : null,
    nextHref: next ? neighborHref(next) : null,
    root: '../',
    showIntro: false,
    appreciation: appreciationByTid.get(p.tid) || '',
    recitationTid: p.tid || '',
  });
  const pageDesc = `${cols.slice(0, 2).join('')} —— 严美珠《${p.title}》，${p.date}。`;
  fs.writeFileSync(`p/${p.slug}.html`, html({
    title: `${p.title}｜${cfg.title}`,
    desc: pageDesc,
    canonical: `${cfg.siteUrl}/p/${p.slug}.html`,
    ogImage: fs.existsSync(`assets/og/${p.slug}.jpg`)
      ? `${cfg.siteUrl}/assets/og/${p.slug}.jpg`
      : (fs.existsSync(`assets/img/${p.slug}-og.jpg`)
          ? `${cfg.siteUrl}/assets/img/${p.slug}-og.jpg`
          : `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`),
    preloadSlug: p.slug,
    inner,
    bottom: navBottom,
    root: '../',
    head: `<script type="application/ld+json">${JSON_SAFE({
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
  hasImg ? imgCount++ : plainCount++;
}
console.log(`✓ 全量单页：带图 ${imgCount} 首 + 纯纸 ${plainCount} 首（p/ 目录）`);

// sitemap（全量收录：首页 + mulu + 精选10首 + 全量425首单页）
const urls = [
  `<url><loc>${cfg.siteUrl}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
  `<url><loc>${cfg.siteUrl}/mulu.html</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
  ...poems.map(p => `<url><loc>${cfg.siteUrl}/${p.slug}.html</loc><lastmod>${isoDate(p)}</lastmod><changefreq>yearly</changefreq><priority>0.8</priority></url>`),
  ...poemsAll.filter(p => !featuredSlugs.has(p.slug))
    .map(p => `<url><loc>${cfg.siteUrl}/p/${p.slug}.html</loc><lastmod>${isoDate(p)}</lastmod><changefreq>yearly</changefreq><priority>0.5</priority></url>`),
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

// 搜索索引：标题/正文关键词 → 页面（供目录页搜索框用）
const stripStar = (t) => (t || '').replace(/\*/g, '');
const searchIndex = poemsAll.map(p => ({
  slug: p.slug,
  title: p.title,
  firstLine: stripStar((p.body || '').split('\n')[0] || ''),
  body: stripStar((p.body || '')).replace(/\n/g, '').slice(0, 60),
  date: dayDate(p),
  year: new Date(p.ts * 1000).getFullYear(),
  featured: featuredSlugs.has(p.slug),
}));
fs.writeFileSync('assets/search-index.json', JSON.stringify(searchIndex), 'utf8');
console.log(`✓ search-index.json（${searchIndex.length} 首）`);

// 图标：用朱红「严美珠印」实物图（qx/make_icons.mjs 生成 icon-192/512、apple-touch-icon、favicon-32）
if (!fs.existsSync('assets/img/icon-192.png')) {
  console.log('  ! 图标缺失，先跑 node qx/make_icons.mjs');
} else {
  console.log('✓ icons (严美珠印)');
}

// 404
fs.writeFileSync('404.html', html({
  title: `没有这一页 · ${cfg.title}`,
  desc: cfg.description,
  canonical: `${cfg.siteUrl}/404.html`,
  robots: 'noindex,follow',
  ogImage: `${cfg.siteUrl}/assets/img/${firstPoem.slug}-og.jpg`,
  inner: `${topbar()}<main class="stage"><section class="poem in" style="justify-content:center">
    <div class="veil" style="background:#f7f3e9"></div>
    <div class="verse" style="writing-mode:horizontal-tb;padding:0 24px;text-align:center;max-width:480px;flex-direction:column;align-items:center;gap:14px">
      <h1 class="title" style="writing-mode:horizontal-tb">没有这一页</h1>
      <p style="font-size:14px;line-height:1.8;color:var(--dim);letter-spacing:.04em;margin:0">这条链接可能已经失效。点底部「目录」看全部诗，或回首页重新翻阅。</p>
      <a class="btn primary" href="index.html" style="margin-top:6px">回首页</a>
    </div>
  </section></main>`,
  bottom: bottomBar({ noShare: true }),
}), 'utf8');

fs.writeFileSync('.nojekyll', '', 'utf8');

// SW 缓存版本：按核心源文件 + 数据的内容哈希自动生成，避免手工 bump 漏改导致老用户拿旧缓存
try {
  const hash = crypto.createHash('md5')
    .update(fs.readFileSync('assets/style.css'))
    .update(fs.readFileSync('assets/app.js'))
    .update(fs.readFileSync('assets/appreciation.js'))
    .update(fs.readFileSync('assets/recitation.js'))
    .update(fs.readFileSync('content/poems.json'))
    .update(fs.readFileSync('content/poems-all.json'));
  if (fs.existsSync('content/appreciations.json')) hash.update(fs.readFileSync('content/appreciations.json'));
  const ver = hash.digest('hex').slice(0, 10);
  const swSrc = fs.readFileSync('sw.js', 'utf8');
  fs.writeFileSync('sw.js', swSrc.replace(/meizhu-poems-[A-Za-z0-9_]+/, `meizhu-poems-${ver}`).replace(/\?v=[A-Za-z0-9]+/g, `?v=${ver}`), 'utf8');
  console.log(`✓ SW cache version → ${ver}`);
} catch (e) {
  console.log('  ! SW 版本号注入失败：', e.message);
}

console.log('\n完成：');
console.log('  index.html + ' + total + ' 首 + sitemap/robots/manifest');
console.log('  siteUrl = ' + cfg.siteUrl);
if (/YOUR-USER/.test(cfg.siteUrl)) console.log('  ⚠ 记得改 site.config.json 里的 siteUrl（OG 卡片、sitemap 用得到）');
