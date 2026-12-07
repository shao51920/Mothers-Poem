/* 美珠诗钞 — 轻量 PWA 离线缓存
 * 页面 network-first（保证更新），静态资源 stale-while-revalidate（秒开 + 后台自动更新）
 */
const CACHE = 'meizhu-poems-v2';
const CORE = [
  './',
  './index.html',
  './mulu.html',
  './assets/style.css',
  './assets/app.js',
  './assets/LXGWWenKaiTitle.woff2',
  './manifest.webmanifest',
  './favicon.svg',
];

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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // 页面导航：网络优先，失败回退缓存（最后兜底首页）
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((m) => m || caches.match('./index.html'))
        )
    );
    return;
  }

  // 静态资源：stale-while-revalidate
  //   1. 有缓存 → 立即返回（秒开）
  //   2. 同时后台去网络拉最新版，成功则更新缓存（下次就是新版）
  //   3. 无缓存 → 直接网络拉取并缓存
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res.ok && (url.pathname.startsWith('/assets/') || url.pathname.endsWith('.html')) && !url.pathname.includes('.mp3')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});