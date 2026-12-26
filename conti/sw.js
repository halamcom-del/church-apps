/* 찬양 콘티 2.4 — service worker (오프라인 우선)
   버전을 올리면 새 캐시를 받고, 앱이 "새 버전" 알림을 띄웁니다. */
var VERSION = 'conti-2.5.3';
var SHELL = [
  './', 'index.html', 'present.html', 'manifest.webmanifest',
  'css/tokens.css', 'css/app.css', 'css/face.css',
  'js/liturgy.js', 'js/family.js', 'js/music.js', 'js/core.js', 'js/icons.js', 'js/reports.js', 'js/share.js', 'js/audio.js', 'js/store.js', 'js/sample.js', 'js/views.js', 'js/player.js', 'js/app.js', 'js/present.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); /* HTTP 캐시를 건너뛰고 새 파일을 받음 */ }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('conti-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    var page = /present\.html$/.test(new URL(req.url).pathname) ? 'present.html' : 'index.html';
    e.respondWith(caches.match(page).then(function (hit) {
      return hit || fetch(req);
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
