import fs from 'node:fs';

// 1. 年份写法检查
const m = fs.readFileSync('mulu.html', 'utf8');
const years = [...m.matchAll(/mulu-year">(\d+|<span)[^<]*/g)].map(x => x[0]);
console.log('年份写法:', years.slice(0, 6).join(' | '));

// 2. 首页 vs 全量：用户进首页看到什么
const idx = fs.readFileSync('index.html', 'utf8');
console.log('\n首页 sections:', (idx.match(/<section class="poem/g) || []).length, '首');
console.log('首页有目录链接:', idx.includes('mulu.html'));

// 3. p/ 单页底栏（有没有分享/存图能力）
const p1 = fs.readFileSync('p/p-e2ce16221e123b529b7c0000.html', 'utf8');
console.log('\np/ 单页底栏按钮:', (p1.match(/data-action="[^"]+"/g) || []).join(','));
console.log('p/ 单页有海报生成:', p1.includes('data-action="poster"'));

// 4. manifest 有 SW 注册吗
const manifest = fs.readFileSync('manifest.webmanifest', 'utf8');
console.log('\nmanifest 字段:', Object.keys(JSON.parse(manifest)).join(', '));

// 5. app.js 是否注册 sw
const app = fs.readFileSync('assets/app.js', 'utf8');
console.log('注册 serviceWorker:', app.includes('serviceWorker'));

// 6. 分享链接（p/ 页转发出去是什么地址）
console.log('\np/ 单页 canonical:', (p1.match(/canonical" href="([^"]+)/) || [])[1]);

// 7. 全量诗配图情况
console.log('\n根目录 img/ 配图数:', fs.existsSync('img') ? fs.readdirSync('img').filter(f => f.endsWith('.png')).length : '无');
console.log('精选10首全部有配图:', ['lijiang-changwan','yuhou-lantian','mumianhua','xiwang-jinqiu','ren-zai-taxiang','chongyang-siqin','hanlu','dongzhi-23','xianshi-aishushi','chongyang-xiangqiuguang'].every(s => fs.existsSync(`assets/img/${s}-1200.webp`)));