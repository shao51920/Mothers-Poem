# 上线到 GitHub Pages

站是纯静态的，页面已经出好并随仓库发布；`build.mjs` 只是本机生成器，改了诗文/样式/地址后才需要跑。
**当前站点已经上线**：https://shi.qingye520.xyz/

## 当前状态（已完成）

| 项 | 值 |
|---|---|
| 仓库 | `shao51920/Mothers-Poem`（GitHub，主页分支 main） |
| 线上地址 | https://shi.qingye520.xyz/ |
| Pages | Settings → Pages：Deploy from a branch，`main` / `/ (root)` |
| 站点地址配置 | `site.config.json` → `siteUrl: https://shi.qingye520.xyz` |

站点地址被写进 `sitemap.xml`、`robots.txt`、OG 标签（微信分享卡片）、JSON-LD 结构化数据。
换域名时改 `site.config.json` 里的 `siteUrl`，重跑 `npm run build` 再推。

## 一、重新构建（改了诗文 / 样式 / 地址之后）

先装一次依赖（只需一次）：

```bash
npm install
npm run build        # 用 site.config.json 里的 siteUrl
```

如果要临时指定别的地址（不写进配置文件）：

```bash
node build.mjs --site=https://shi.qingye520.xyz
```

`sharp` 在本机若装在非默认位置，可用环境变量 `SHARP_PATH` 指向它；生成的 SW 缓存版本号按内容自动计算，不用手工改。

## 二、提交 + 推送

```bash
git add -A
git commit -m "改了什么"
git push origin main
```

Pages 会在 1 分钟内自动重新发布，URL 不变。

## 三、绑自己的域名（可选）

1. 仓库 → Settings → Pages → **Custom domain** 填 `shi.qingye520.xyz`，保存。
   GitHub 会自动在仓库里建一个 `CNAME` 文件（记得 `git pull` 拉回来，别再覆盖掉）。
2. 到你买域名的地方加解析：

| 类型 | 主机记录 | 记录值 |
|---|---|---|
| CNAME | `shi`（子域名前缀） | `shao51920.github.io` |

3. 等 DNS 生效（几分钟到几小时），回 Pages 页面把 **Enforce HTTPS** 勾上。

想用根域名（`你的域名.com`）的话，DNS 要配 4 条 A 记录指向 GitHub 的 IP：
`185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`，再加一条 `www` 的 CNAME。

## 四、让搜索引擎抓到（"全网可查"）

站本身已经给了 `robots.txt`（全站允许）和 `sitemap.xml`，剩下是去提交：

- 百度搜索资源平台 → 添加站点 → 验证 → 提交 sitemap：`https://shi.qingye520.xyz/sitemap.xml`
- Google Search Console → 同样提交一次
- 顺手在微信里把首页发给"文件传输助手"，让微信先抓一遍 OG 卡片

刚上线的站，索引通常要几天到两周。想快一点，就多发几个外链（朋友圈、公众号、知乎都算）。

## 五、本地预览

```bash
npm run serve       # http://127.0.0.1:4319
```

必须走 http 打开：`file://` 下浏览器会禁止 canvas 读像素，生成分享卡（存为图片）的按钮会失效。

## 六、注意

- `img/` 里的配图原图体积大（几十 MB），已按 `.gitignore` 排除、不再随仓库发布；
  仓库里发布的是压好的 webp。换图就重新跑一次 `npm run build`。
- 微信里转发靠的是 OG 标签 + 右上角菜单，没有接公众号 JS-SDK，所以卡片样式是微信自己渲染的，
  标题和图是对的，摘要偶尔会被微信截断，属于正常现象。
