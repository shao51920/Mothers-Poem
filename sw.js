/* 美珠诗钞 — 轻量 PWA 离线缓存
 * 页面 network-first（保证更新），静态资源 cache-first（秒开）
 */
const CACHE = 'meizhu-poems-v1';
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

  // 静态资源：缓存优先，未命中则抓取并按需缓存（只缓存 assets/）
  e.respondWith(
    caches.match(e.request).then((m) => {
      if (m) return m;
      return fetch(e.request).then((res) => {
        if (res.ok && url.pathname.startsWith('/assets/') && !url.pathname.includes('.mp3')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      });
    })
  );
});