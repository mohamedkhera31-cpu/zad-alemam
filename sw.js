/* Service Worker — زاد الإمام
   غيّر رقم VERSION عند نشر تحديث كبير ليُمسح الكاش القديم. */
const VERSION = 'zad-v2';
const CORE = [
  './', './index.html', './style.css', './app.js', './cloud.js', './tailwind.css', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './imam-ethics-30nights.json', './pre-ramadan-50days.json',
  './nights-1-5-updated.json', './nights-6-10-updated.json', './nights-11-15-updated.json',
  './nights-16-20-updated.json', './nights-21-25-updated.json', './nights-26-30-updated.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) =>
      // لا نفشل التثبيت كله إن تعذّر ملف واحد
      Promise.all(CORE.map((u) => c.add(u).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // الصفحة نفسها: الشبكة أولاً (لتصل التحديثات) ثم الكاش عند انقطاع الإنترنت
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // ملفات الموقع نفسه: من الكاش فوراً مع تحديثها في الخلفية
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // خطوط Google ومكتبات Firebase (ثابتة بالإصدار): الكاش أولاً
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === 'www.gstatic.com') {
    e.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }))
    );
  }
  // أي طلبات أخرى (Firebase Database، يوتيوب...) تمر مباشرة للشبكة
});
