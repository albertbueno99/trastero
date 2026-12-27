// Solo hace falta para poder instalarla. No guarda nada en caché: siempre se ve la última versión.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
