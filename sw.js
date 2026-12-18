/* 美珠诗钞 — 轻量 PWA 离线缓存
 * 页面 network-first（保证更新），静态资源 stale-while-revalidate（秒开 + 后台自动更新）
 * 缓存版本号 CACHE_VERSION 由 build.mjs 按内容哈希注入；手工改动会被下次构建覆盖。
 */
const CACHE = 'meizhu-poems-d2c84969fd';
const SCOPE = self.registration.scope;
const PAGE_CACHE_LIMIT = 60;   // 导航页最多缓存 60 个，避免 440 首全量堆满 Cache Storage
const ASSET_CACHE_LIMIT = 120; // 静态资源上限

const CORE = [
  './',
  './index.html',
  './mulu.html',
  './assets/style.css?v=d2c84969fd',
  './assets/appreciation.js?v=d2c84969fd',
  './assets/recitation.js?v=d2c84969fd',
  './assets/app.js?v=d2c84969fd',
  './assets/today.js?v=d2c84969fd',
  './manifest.webmanifest',
  './favicon.svg',
];

// 裁剪缓存条目数量（FIFO：删最早插入的）
async function trimCache(name, limit) {
  const c = await caches.open(name);
  const keys = await c.keys();
  if (keys.length <= limit) return;
  for (const key of keys.slice(0, keys.length - limit)) await c.delete(key);
}

// 是否是可缓存的站点静态资源（相对 scope 判断，兼容 github.io 子路径部署）
function isCacheableAsset(url) {
  if (url.origin !== location.origin) return false;
  const rel = url.href.slice(SCOPE.length).replace(/^\//, '');
  if (/^assets\//.test(rel) || /\.html$/.test(rel)) {
    // 音频体积大且非必要，全部排除（.mp3 / .ogg）
    return !/\.(mp3|ogg|wav|m4a)$/i.test(rel);
  }
  return false;
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('meizhu-poems-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // 页面导航：网络优先，失败回退缓存（最后兜底首页）；只缓存成功响应
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy).then(() => trimCache(CACHE, PAGE_CACHE_LIMIT)));
          }
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((m) => m || caches.match('./index.html'))
        )
    );
    return;
  }

  // 静态资源：stale-while-revalidate
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res.ok && isCacheableAsset(url)) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy).then(() => trimCache(CACHE, ASSET_CACHE_LIMIT)));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
