/* ============================================
   sw.js - Service Worker للعمل بدون إنترنت
   استراتيجية: cache-first للأصول الثابتة
   البيانات في LocalStorage (لا تمر عبر الشبكة)
   ============================================ */

const CACHE_NAME = 'paper-factory-erp-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './css/responsive.css',
  './js/utils.js',
  './js/storage.js',
  './js/audit.js',
  './js/notifications.js',
  './js/db.js',
  './js/auth.js',
  './js/print.js',
  './js/materials.js',
  './js/preparation.js',
  './js/production.js',
  './js/quality.js',
  './js/cutting.js',
  './js/inventory.js',
  './js/inventory-summary.js',
  './js/customers.js',
  './js/companies.js',
  './js/sales.js',
  './js/loading.js',
  './js/finance.js',
  './js/trace.js',
  './js/reports.js',
  './js/users.js',
  './js/dashboard.js',
  './js/app.js',
  './lib/xlsx.full.min.js',
  './assets/logo.png',
  './assets/logo32.png'
];

/* التثبيت: تخزين كل الأصول */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

/* التنشيط: تنظيف الكاش القديم */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* الجلب: cache-first ثم الشبكة ثم تخزين أي أصل جديد */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  /* خطوط Google: تعمل عبر الشبكة مع احتياط الكاش */
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      caches.match(event.request).then(cached => cached ||
        fetch(event.request).then(resp => {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
          return resp;
        }).catch(() => cached)
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(resp => {
        if (resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
        }
        return resp;
      }).catch(() => {
        /* احتياط: الصفحة الرئيسية عند عدم توفر الشبكة */
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return Response.error();
      });
    })
  );
});
