# 上线到 GitHub Pages

站是纯静态的，没有构建步骤要跑（`build.mjs` 只是本机生成器，页面已经出好了）。
所以只要把仓库推上去，打开 Pages 就完事。

## 一、第一步：改成你自己的地址

`site.config.json` 里的 `siteUrl` 现在是占位的 `https://YOUR-USER.github.io/poem-site`。
它会被写进 OG 卡片（微信转发时的标题图）、`sitemap.xml`、`robots.txt`、结构化数据。

先想好最终地址，然后：

```bash
node build.mjs --site=https://你的地址
```

- 用 GitHub 默认域名：`https://<你的用户名>.github.io/<仓库名>`
- 用自己买的域名：`https://诗.你的域名.com`（别带结尾的 `/`）

改完再推。

## 二、建仓库 + 推上去

这个目录**已经 `git init` 过、文件也都 `git add` 好了**，只差一次提交和推。

```bash
cd D:\UserFiles\deepseek-harness\default-workspace\poem-site

git commit -m "美珠诗钞：严美珠诗选十首，竖排静态站"

# 先在 GitHub 网页上建一个空仓库（不要勾 README / .gitignore），假设叫 poem-site
git branch -M main
git remote add origin https://github.com/<你的用户名>/poem-site.git
git push -u origin main
```

> 仓库名如果改，地址里的仓库名也要改：`--site=https://<用户名>.github.io/<新仓库名>`

## 三、开 Pages

仓库 → **Settings → Pages** → Build and deployment：

- **Source**：`Deploy from a branch`
- **Branch**：`main` / **文件夹**：`/ (root)`
- 保存，等 1 分钟左右

访问 `https://<你的用户名>.github.io/<仓库名>/` 就能看到。
`.nojekyll` 已经放好了，不会被 Jekyll 拦。

## 四、绑自己的域名（可选）

1. 仓库 → Settings → Pages → **Custom domain** 填 `诗.你的域名.com`，保存。
   GitHub 会自动在仓库里建一个 `CNAME` 文件（记得 `git pull` 拉回来，别再覆盖掉）。
2. 到你买域名的地方加解析：

| 类型 | 主机记录 | 记录值 |
|---|---|---|
| CNAME | `诗`（子域名前缀） | `<你的用户名>.github.io` |

3. 等 DNS 生效（几分钟到几小时），回 Pages 页面把 **Enforce HTTPS** 勾上。

想用根域名（`你的域名.com` 而不是子域名）的话，DNS 那边要配 4 条 A 记录指向 GitHub 的 IP：
`185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`，再加一条 `www` 的 CNAME。

## 五、让搜索引擎抓到（"全网可查"）

站本身已经给了 `robots.txt`（全站允许）和 `sitemap.xml`，剩下是去提交：

- 百度搜索资源平台 → 添加站点 → 验证 → 提交 sitemap：`https://你的地址/sitemap.xml`
- Google Search Console → 同样提交一次
- 顺手在微信里把首页发给"文件传输助手"，让微信先抓一遍 OG 卡片

刚上线的站，索引通常要几天到两周。想快一点，就多发几个外链（朋友圈、公众号、知乎都算）。

## 六、以后改内容

```bash
# 1. 改 content/poems.json 或 assets/style.css
# 2. 重新生成页面
node build.mjs
# 3. 本地看一眼
node serve.mjs            # http://127.0.0.1:4319
# 4. 推
git add -A && git commit -m "改了什么" && git push
```

Pages 会在 1 分钟内自动重新发布，URL 不变。

## 七、注意

- **必须用 http 预览**，不要双击 `index.html` 用 `file://` 打开：那样浏览器禁止 canvas 读像素，
  「存图发群」会失败。
- `img/` 里的配图原图没进仓库（`.gitignore` 挡了），仓库里只有压好的 webp。
  换图就重新跑一次 `node build.mjs`。
- 微信里转发靠的是 OG 标签 + 右上角菜单，没有接公众号 JS-SDK，所以卡片样式是微信自己渲染的，
  标题和图是对的，摘要偶尔会被微信截断，属于正常现象。