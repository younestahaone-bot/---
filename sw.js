const CACHE_NAME = 'baraem-al-iman-shell-v17';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/data.js',
  './js/parent-library.js',
  './js/games.js',
  './js/offline-sync.js',
  './js/app.js',
  './js/quran-teacher.js',
  './images/deen-events.jpg',
  './images/deen-iman.jpg',
  './images/deen-islam.jpg',
  './images/deen-manners.jpg',
  './images/deen-prayer.jpg',
  './images/deen-wudu.jpg',
  './images/guide-prayer.jpg',
  './images/guide-wudu.jpg',
  './images/learn-animals.jpg',
  './images/learn-ar-letters.jpg',
  './images/learn-ar-numbers.jpg',
  './images/learn-colors.jpg',
  './images/learn-en-letters.jpg',
  './images/learn-en-numbers.jpg',
  './images/learn-fruits.jpg',
  './images/learn-shapes.jpg',
  './images/quran-mushaf.jpg',
  './images/quran-tajweed.jpg',
  './images/quran-tasmee.jpg',
  './images/quran-words.jpg',
  './images/sec-deen.jpg',
  './images/sec-dhikr.jpg',
  './images/sec-games.jpg',
  './images/sec-knowledge.jpg',
  './images/sec-learn.jpg',
  './images/sec-nasheed.jpg',
  './images/sec-quiz.jpg',
  './images/sec-quran.jpg',
  './images/sec-stories.jpg',
  './images/sec-tasks.jpg',
  './images/stories-animals.jpg',
  './images/stories-prophets.jpg',
  './images/stories-women.jpg',
  './images/stories-wonders.jpg',
  './images/welcome.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.hostname === 'everyayah.com' || url.hostname === 'api.alquran.cloud') {
    const cacheName = url.hostname === 'everyayah.com' ? 'baraem-husary-audio-v1' : 'baraem-tajweed-pages-v1';
    event.respondWith(
      caches.open(cacheName).then(cache =>
        cache.match(event.request).then(hit => hit || fetch(event.request).then(res => {
          if (res.ok) cache.put(event.request, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(res => {
      const clone = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(event.request, clone));
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
