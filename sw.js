// هەر کاتێک ئەم فایلە دەگۆڕیت، ژمارەی وەشان زیاد بکە
const VERSION = 'v3';
const APP = `froshga-app-${VERSION}`;
const LIB = `froshga-lib-${VERSION}`;
const APP_FILES = ['./', './index.html', './manifest.json', './icon.png', './icon2.png'];
const LIB_FILES = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'
];
// تەنها فایلی کتێبخانە و مۆدێل هەڵدەگیرێن، هەرگیز داتای Firebase نا
const LIB_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net', 'unpkg.com', 'www.gstatic.com', 'tfhub.dev', 'www.kaggle.com', 'storage.googleapis.com'];

const save = async (cacheName, req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    try { await (await caches.open(cacheName)).put(req, res.clone()); } catch (e) {}
  }
  return res;
};

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.allSettled([
    ...APP_FILES.map(u => fetch(u, { cache: 'reload' }).then(r => save(APP, u, r))),
    ...LIB_FILES.map(u => fetch(u, { mode: 'no-cors' }).then(r => save(LIB, u, r)))
  ]));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('froshga-') && k !== APP && k !== LIB).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // بەرنامەکە: یەکەم ئینتەرنێت (بۆ نوێکردنەوە)، ئەگەر نەبوو لە بیرگە
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(r => save(APP, req, r)).catch(async () =>
        (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
    );
    return;
  }

  // کتێبخانەکان: خێرا لە بیرگە، و لە پشتەوە نوێ دەکرێنەوە
  if (LIB_HOSTS.includes(url.hostname)) {
    const cached = caches.match(req);
    const fresh = fetch(req).then(r => save(LIB, req, r));
    e.respondWith(cached.then(c => c || fresh));
    e.waitUntil(fresh.catch(() => {}));
  }
});
