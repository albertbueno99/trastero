/* Avisos de Kofutopia. El aviso llega vacío: al recibirlo se pregunta al servidor en qué partida te toca. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => e.waitUntil((async () => {
  let body = 'Hay novedades en tus partidas.', url = '/kofutopia';
  try {
    const { partidas } = await (await fetch('/api/kofutopia/partidas', { credentials: 'same-origin' })).json();
    const t = partidas.filter(p => p.toca);
    if (t.length === 1) { body = `Te toca en «${t[0].nombre}».`; url = '/kofutopia/partida/' + t[0].id; }
    else if (t.length > 1) body = `Te toca en ${t.length} partidas.`;
  } catch { /* sin red o sin sesión: aviso genérico */ }
  await self.registration.showNotification('Kofutopia', { body, tag: 'kofutopia', renotify: true, icon: '/iconos/192.png', badge: '/iconos/192.png', data: { url } });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || '/kofutopia';
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = abiertas.find(v => new URL(v.url).pathname.startsWith('/kofutopia'));
    if (c) { c.postMessage({ ir: url }); return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
