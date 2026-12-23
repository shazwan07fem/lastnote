// Nama cache - tukar nombor versi (cth: v2) apabila mengemas kini kod aplikasi
const CACHE_NAME = 'notapro-pwa-v1';

// Senarai fail teras yang akan disimpan dalam cache semasa pemasangan
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
  'https://unpkg.com/lucide@latest'
];

// 1. Acara Install: Menyimpan fail statik ke dalam cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Menyimpan aset ke dalam cache...');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  // Aktifkan Service Worker baharu dengan serta-merta
  self.skipWaiting();
});

// 2. Acara Activate: Membersihkan cache versi lama
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[Service Worker] Memadam cache lama:', name);
            return caches.delete(name);
          })
      );
    })
  );
  // Ambil alih kawalan halaman dengan segera
  self.clients.claim();
});

// 3. Acara Fetch: Strategi Cache-First dengan kemas kini rangkaian
self.addEventListener('fetch', (event) => {
  // Hanya kendalikan permintaan GET
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // Jika fail ada dalam cache, pulangkan terus (laju & berfungsi offline)
      if (cachedResponse) {
        return cachedResponse;
      }

      // Jika tiada dalam cache, muat turun dari rangkaian dan simpan salinan
      return fetch(event.request)
        .then((networkResponse) => {
          // Pastikan respons sah sebelum disimpan
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return networkResponse;
        })
        .catch(() => {
          // Fallback jika pengguna luar talian dan meminta halaman navigasi
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});