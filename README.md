# 美珠诗钞

严美珠（我妈）的十首原创诗词，做成竖排、一屏一首、手机上看的静态站。

- 竖排（`writing-mode: vertical-rl`）：标题在最右，诗句向左依次排列，落款「严美珠」加一枚朱印在最左。
- 一屏一首，上下滑切换，带进场动效。
- 一键分享：微信里点「分享到微信」会教用户点右上角「···」转发到群；手机其它浏览器调用系统分享；
  电脑上则复制标题+诗句+链接到剪贴板。
- 「存为图片」：当场用 canvas 画一张竖版诗卡（1080×1620），长按保存后可以直接发亲戚群。
- 全网可查：每首诗独立 URL、`sitemap.xml`、`robots.txt`、OG 卡片、JSON-LD 结构化数据。
- 纯静态，零框架、零构建依赖（生成器只用 Node + sharp）。

## 目录

```
content/poems.json       精选十首（当前站点展示用）
content/poems-all.json   全量诗库：424 首（2013–2026，含早期"珠雪儿"网名署名），按时间升序
site.config.json         站名 / 作者 / 域名 / 印章字
build.mjs                生成器：写 index.html、10 个诗页、sitemap、robots、manifest、图标
assets/style.css         样式（三色：纸 #f7f3e9 / 墨 #1b1a17 / 朱 #a63a2f）
assets/app.js            进场动效、分享、生成分享卡、轻音乐
assets/LXGWWenKaiTitle.woff2  标题书法字体（霞鹜文楷，子集化 14.6KB）
assets/poem-music.mp3    中国风轻音乐（120 秒循环，五声音阶古琴+风铃）
assets/img/              生成好的 webp（1200 / 800）与 OG 图
index.html              首页（十首连排）
<slug>.html             单首页
img/<slug>.png          配图原图（本地，不入库）
legacy/v2-demo.html     上一版演示页，留个念
```

## 全量诗库

`content/poems-all.json` 是妈妈 2013–2026 全部网上诗作的数据库（424 首），
字段：`tid`（QQ说说ID）/ `title` / `body`（纯文本，保留换行）/ `date` / `ts` / `comments` / `verses` / `source`。

- 数据来源：QQ空间说说（571920098「雪儿的家」），2026-12-07 抓取
- 早期（2013–2015）署名「珠雪儿」是她网名，2015 年后用真名「严美珠」，已全部收录
- 用 `node build.mjs` 只展示精选十首；把 `content/poems-all.json` 里更多条目加入
  `content/poems.json` 即可扩容站点

## 重新生成

```bash
# 只改文字/样式后，重新出页面
node build.mjs

# 换了域名或仓库路径，带上正式地址重出（OG 卡片和 sitemap 需要绝对地址）
node build.mjs --site=https://poem.example.com
```

`build.mjs` 会读 `site.config.json` 的 `siteUrl`；命令行 `--site=` 优先级更高。

## 加一首新诗

1. 往 `content/poems.json` 里加一条（字段照抄现有的：`slug` / `title` / `body` / `date` / `ts` 等）。
2. 把配图存成 `img/<slug>.png`。
3. `node build.mjs`，新页面和 sitemap 会一起生成。

`body` 里用 `\n` 分行，标点（，。）会自动断成一列一列，所以不用手动拆句。

## 本地预览

```bash
node serve.mjs      # http://127.0.0.1:4319
```

必须走 http 打开：`file://` 下浏览器会禁止 canvas 读像素，生成分享卡的按钮会失效。

## 配图

十张都按诗意用 Agnes（`agnes-image-2.5-flash`）出的：2K、9:16、淡彩水墨、宣纸底、右侧留白。
提示词写在 `qx/gen_final.mjs`（脚本在内网用了 QQ 空间的抓取工具，未入库）。

风格锚点（换图时保持一致）：

> 水墨画：<具体景物>，宣纸底色，淡墨为主，大面积留白，无文字无印章，竖幅

注意：提示词写太长（几十字的意境＋一长串负面词）时，Agnes 会退化成通用水墨山水，跟诗对不上。
把主体景物缩到 20 字上下、风格词放最后，出来的才对版。

## 已知取舍

- 字体用系统宋体栈（iOS「Songti SC」、安卓「Noto Serif CJK」），没打包思源宋体子集：
  国内拉 Google Fonts 不稳，打包整字体又太重。安卓部分机型会掉到默认衬线，观感略平。
  以后要做，用 fonttools 按本页用到的字做子集，一个 woff2 大概一百多 KB。
- 微信内的转发走「右上角菜单」，没有接微信 JS-SDK 自定义分享卡片（那需要公众号 + 签名服务）。
  现在靠 OG 标签，微信抓到的卡片标题和图是对的。
- 站上标注：每页右下角有小字「AI 配图」（悬停可看完整说明），配图是据诗意生成的水墨插画，不是原作手稿。