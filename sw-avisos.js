/* Lipy Hub — service worker SÓ dos avisos (Web Push), 16/12/2026. Não guarda cache nem intercepta páginas.
   Mensagem (tools/avisos-push.cjs): { t: título, b: texto, u: página, e: id do envio, a: url da API, k: chave pública }
   O clique abre a página do aviso (no idioma da inscrição) e marca "clicado" (public.push_clicou). */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { t: e.data ? e.data.text() : 'Lipy Hub' }; }
  // avisa as abas abertas do site (o teste ponta a ponta confere a chegada por aqui)
  var abas = self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ lipyAviso: { t: m.t, b: m.b, u: m.u } }); }); });
  e.waitUntil(Promise.all([abas, self.registration.showNotification(m.t || 'Lipy Hub', {
    body: m.b || '', icon: '/apple-touch-icon.png', badge: '/favicon-32.png',
    tag: m.e || undefined, lang: m.l || undefined, data: { u: m.u || '/', e: m.e, a: m.a, k: m.k },
  })]));
});

self.addEventListener('notificationclick', function (e) {
  var n = e.notification, dd = n.data || {};
  n.close();
  var url = new URL(dd.u || '/', self.location.origin);
  if (url.origin !== self.location.origin) url = new URL('/', self.location.origin);
  url.searchParams.set('utm_source', 'aviso');
  var marca = dd.e && dd.a && dd.k ? fetch(dd.a + '/rest/v1/rpc/push_clicou', {
    method: 'POST', headers: { apikey: dd.k, Authorization: 'Bearer ' + dd.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_envio: dd.e }),
  }).catch(function () {}) : Promise.resolve();
  e.waitUntil(Promise.all([marca, self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.split('?')[0] === url.href.split('?')[0] && 'focus' in cs[i]) return cs[i].focus();
    return self.clients.openWindow(url.href);
  })]));
});
