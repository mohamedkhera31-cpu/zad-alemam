/* Service Worker — زاد الإمام
   غيّر رقم VERSION عند نشر تحديث كبير ليُمسح الكاش القديم. */
importScripts('./version.js');
const VERSION = (self.ZAD_VERSION && self.ZAD_VERSION.cache) || 'zad-v0';
// ملفات لا يعمل التطبيق بدونها: إن تعذّر تخزين أحدها يفشل التثبيت فيبقى الإصدار السابق شغّالاً
const CRITICAL = ['./', './index.html', './style.css', './landing.css', './assets/landing/hero.svg', './assets/landing/tour-today.webp', './assets/landing/tour-plan.webp', './assets/landing/tour-review.webp', './assets/landing/tour-ramadan.webp', './js/landing.js', './version.js', './calendar.js', './js/data.js', './js/quran-meta.js', './js/state.js', './js/ui-core.js', './js/pages-today-plan-academy.js', './js/pages-review.js', './js/pages-ramadan-awrad.js', './js/ramadan-data.js', './js/pages-plan-academy.js', './js/admin.js', './js/settings-admin.js', './js/nights-data.js', './js/nights-embedded.js', './js/boot.js', './js/night-tools.js', './js/search.js', './js/audio/audio-data.js', './js/audio/audio-player.js', './js/audio/audio-ui.js', './css/audio-player.css', './data/audio/juz-boundaries.json', './data/audio/reciters.json', './cloud.js', './tailwind.css', './manifest.json'];
const CORE = [
  './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './imam-ethics-30nights.json', './pre-ramadan-50days.json',
  './nights-1-5-updated.json', './nights-6-10-updated.json', './nights-11-15-updated.json',
  './nights-16-20-updated.json', './nights-21-25-updated.json', './nights-26-30-updated.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) =>
      c.addAll(CRITICAL).then(() =>
        // الملفات الاختيارية (محتوى الليالي والأيقونات): فشل أحدها لا يفشل التثبيت
        Promise.all(CORE.map((u) => c.add(u).catch(() => {})))
      )
    )
    // لا skipWaiting تلقائي: يظهر للمستخدم «تحديث الآن» فلا يتغير التطبيق فجأة أثناء استخدامه
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('zad-') === 0 && k !== VERSION).map((k) => caches.delete(k))))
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
