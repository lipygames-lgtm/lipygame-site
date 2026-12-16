/* Lipy — o ÚNICO service worker do site (escopo /). O nome ficou "sw-avisos.js" de propósito: todo aparelho que
   ligou os avisos já tem ESTE endereço registrado, e a inscrição de push mora no registro. Mudar o conteúdo (mesmo
   endereço) só atualiza o registro: as inscrições continuam valendo. NUNCA renomear este arquivo.
   1) AVISOS (Web Push, 16/12/2026) — mensagem (tools/avisos-push.cjs): { t: título, b: texto, u: página, e: id do
      envio, a: url da API, k: chave pública }. O clique abre a página do aviso e marca "clicado" (public.push_clicou).
      Cada aviso guarda a página dele em "não vistos" (IndexedDB lipy-app → kv naoVistos) = bolinha no ícone do app.
   2) APP SEM INTERNET (Etapa 1 de retenção, 16/12/2026):
      - páginas (navegação): rede primeiro; sem rede (ou mais de 6 s sem resposta, havendo cópia), a cópia guardada;
        sem cópia, a página "sem internet" do idioma (/hub/offline/, guardada quando o hub-app.js pede "prepara");
      - /assets/ com ?v= (versionado): cache primeiro; /assets/ sem versão e ícones: rede primeiro, cópia sem rede;
      - jogos (/games/<slug>/): SÓ os que o hub-app.js mandou guardar DEPOIS da 1ª partida, e só os leves da lista
        do build (site/app-jogos.json, ≤ 8 MB). Total de jogos ≤ 60 MB: sai o menos usado. Rede primeiro, cópia sem rede;
      - NUNCA passa por aqui: outro endereço (Supabase, Umami, Google…), POST, pedido com Range (vídeo/áudio em
        pedaços), vídeo, /painel/ e o próprio service worker;
      - fila de eventos (IndexedDB lipy-app → fila): sessões de jogo e eventos do app feitos sem internet saem quando
        ela volta (Background Sync "lipy-fila"; sem ele, o hub-app.js esvazia ao reabrir). */
var C_BASE = 'lipy-base-1', C_PAG = 'lipy-paginas-1', C_ASSETS = 'lipy-assets-1', C_JOGO = 'lipy-jogo-';
var MANTER = [C_BASE, C_PAG, C_ASSETS];
var LIM_PAG = 80, LIM_ASSETS = 400, PRAZO_PAG = 6000;
var IDIOMAS = /^\/(pt|es|ar|hi|id|ja|zh)\//;

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    // versão antiga de cache do app (lipy-*-N com outro N) sai; os jogos guardados (lipy-jogo-*) ficam
    return Promise.all(ks.filter(function (k) { return /^lipy-/.test(k) && k.indexOf(C_JOGO) !== 0 && MANTER.indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* ---------------- IndexedDB (mesmo banco do hub-app.js: lipy-app v1, stores "fila" e "kv") ---------------- */
function banco() {
  return new Promise(function (ok, falha) {
    var r = indexedDB.open('lipy-app', 1);
    r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('fila')) d.createObjectStore('fila', { keyPath: 'k' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { falha(r.error); };
  });
}
function tx(loja, modo, fn) {
  return banco().then(function (d) {
    return new Promise(function (ok, falha) {
      var t = d.transaction(loja, modo), res, q = fn(t.objectStore(loja));
      if (q) q.onsuccess = function () { res = q.result; };
      t.oncomplete = function () { d.close(); ok(res); }; t.onerror = t.onabort = function () { d.close(); falha(t.error); };
    });
  });
}
var kvLe = function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); };
var kvGrava = function (k, v) { return tx('kv', 'readwrite', function (s) { return s.put(v, k); }); };

/* ---------------- 1) AVISOS ---------------- */
function badge(n) {
  try { if (self.navigator.setAppBadge) return (n ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge()).catch(function () {}); } catch (e) {}
  return Promise.resolve();
}
self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { t: e.data ? e.data.text() : 'Lipy Hub' }; }
  // avisa as abas abertas do site (o teste ponta a ponta confere a chegada por aqui)
  var abas = self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ lipyAviso: { t: m.t, b: m.b, u: m.u } }); }); });
  // bolinha no ícone: +1 página não vista (a mesma página conta 1 vez); some quando a página é aberta (hub-app.js)
  var naoVisto = kvLe('naoVistos').then(function (l) {
    l = (l || []).filter(function (x) { return x && Date.now() - x.t < 14 * 864e5; });
    var p = ''; try { p = new URL(m.u || '/', self.location.origin).pathname; } catch (err) {}
    if (p && !l.some(function (x) { return x.u === p; })) l.push({ u: p, t: Date.now() });
    return kvGrava('naoVistos', l).then(function () { return badge(l.length); });
  }).catch(function () {});
  e.waitUntil(Promise.all([abas, naoVisto, self.registration.showNotification(m.t || 'Lipy Hub', {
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

/* ---------------- 2) APP SEM INTERNET ---------------- */
var JOGOS = null;   // { slug: { v, bytes, usado, n: nome, p: página } } — espelho em memória do kv "jogos"
var jogosProntos = kvLe('jogos').then(function (j) { JOGOS = j || {}; }).catch(function () { JOGOS = {}; });
var gravaJogos = function () { return kvGrava('jogos', JOGOS).catch(function () {}); };

// chave de página: sem ?busca e sem #; "/pt/index.html" = "/pt/"
function chavePag(u) { var x = new URL(u); return x.origin + x.pathname.replace(/\/index\.html$/, '/'); }
function offlineDe(path) { var m = path.match(IDIOMAS); return self.location.origin + (m ? '/' + m[1] : '') + '/hub/offline/'; }
var podas = {};
function apara(nome, lim) {
  if ((podas[nome] = (podas[nome] || 0) + 1) % 15) return Promise.resolve();   // confere de vez em quando, não a cada cópia
  return caches.open(nome).then(function (c) { return c.keys().then(function (ks) { return Promise.all(ks.slice(0, Math.max(0, ks.length - lim)).map(function (k) { return c.delete(k); })); }); });
}
function guarda(nome, chave, r, lim, e) {
  if (!r || r.status !== 200 || r.type !== 'basic') return;
  var copia = r.clone();
  var p = caches.open(nome).then(function (c) { return c.put(chave, copia); }).then(function () { return lim ? apara(nome, lim) : null; }).catch(function () {});
  if (e) e.waitUntil(p);
}

function pagina(e) {
  var q = e.request, chave = chavePag(q.url), path = new URL(q.url).pathname;
  var rede = fetch(q).then(function (r) {
    if (!/^\/painel\//.test(path) && !/\/hub\/offline\/$/.test(path)) guarda(C_PAG, chave, r, LIM_PAG, e);
    return r;
  });
  var copia = function () { return caches.match(chave, { ignoreSearch: true }); };
  var semRede = function () {
    return copia().then(function (r) { return r || caches.match(offlineDe(path)); }).then(function (r) { return r || caches.match(self.location.origin + '/hub/offline/'); })
      .then(function (r) { return r || Response.error(); });
  };
  // rede lenta demais (ex.: "conectado" sem internet): passados 6 s, se há cópia, mostra a cópia
  var prazo = new Promise(function (ok) { setTimeout(function () { copia().then(function (r) { if (r) ok(r); }); }, PRAZO_PAG); });
  return Promise.race([rede.catch(semRede), prazo]);
}

function asset(e, versionado) {
  var q = e.request, chave = q.url;
  if (versionado) {
    return caches.match(chave).then(function (r) {
      return r || fetch(q).then(function (r2) { guarda(C_ASSETS, chave, r2, LIM_ASSETS, e); return r2; });
    });
  }
  return fetch(q).then(function (r) { if (/^\/assets\/fonts\/|^\/assets\/media\/hub\/|\.(png|ico)$/.test(new URL(chave).pathname)) guarda(C_ASSETS, chave, r, LIM_ASSETS, e); return r; })
    .catch(function () { return caches.match(chave, { ignoreSearch: true }).then(function (r) { return r || Response.error(); }); });
}

function jogo(e, slug) {
  var q = e.request;
  return fetch(q).catch(function () {
    // sem rede: a cópia do jogo (o index vem com ?lang=…, a cópia está sem busca)
    return caches.open(C_JOGO + slug).then(function (c) { return c.match(q, { ignoreSearch: true }); }).then(function (r) {
      if (r && JOGOS[slug]) { JOGOS[slug].usado = Date.now(); }
      return r || Response.error();
    });
  });
}

self.addEventListener('fetch', function (e) {
  var q = e.request;
  if (q.method !== 'GET' || q.headers.has('range')) return;
  var u = new URL(q.url);
  if (u.origin !== self.location.origin) return;              // Supabase, Umami, Google…: nunca
  var p = u.pathname;
  if (/^\/painel\/|^\/sw-avisos\.js$|^\/app-jogos\.json$/.test(p)) return;
  var g = p.match(/^\/games\/([\w-]+)\//);
  if (g) {
    if (JOGOS === null) { e.respondWith(jogosProntos.then(function () { return JOGOS[g[1]] ? jogo(e, g[1]) : fetch(q); })); return; }
    if (JOGOS[g[1]]) e.respondWith(jogo(e, g[1]));
    return;
  }
  if (q.mode === 'navigate') { e.respondWith(pagina(e)); return; }
  if (/\.(mp4|webm|mov|mp3|ogg|m4a|wav)$/i.test(p)) return;    // vídeo e som do site: direto da rede
  if (/^\/assets\//.test(p)) { e.respondWith(asset(e, /(^|&)v=/.test(u.search.slice(1)))); return; }
  if (/^\/(favicon-32|apple-touch-icon|icon-192|icon-512|icon-maskable-512)\.png$/.test(p)) e.respondWith(asset(e, false));
});

/* guarda um jogo LEVE depois da 1ª partida (pedido do hub-app.js) */
var guardando = {};
function guardaJogo(d) {
  var slug = String(d.slug || ''), LIM = 60 * 1024 * 1024;
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return Promise.resolve({ ok: false, motivo: 'slug' });
  if (guardando[slug]) return guardando[slug];
  var base = '/games/' + slug + '/';
  guardando[slug] = jogosProntos.then(function () { return fetch('/app-jogos.json', { cache: 'no-cache' }); }).then(function (r) { return r.json(); }).then(function (L) {
    var j = L.jogos && L.jogos[slug];
    LIM = L.limite || LIM;
    if (!j) return { ok: false, motivo: 'pesado' };
    var pag = d.pagina && /^\/[\w\/.-]*$/.test(d.pagina) ? d.pagina : null;
    if (JOGOS[slug] && JOGOS[slug].v === j.v) {
      JOGOS[slug].usado = Date.now(); if (pag) JOGOS[slug].p = pag; if (d.nome) JOGOS[slug].n = String(d.nome).slice(0, 60);
      return gravaJogos().then(function () { return pag ? caches.open(C_JOGO + slug).then(function (c) { return c.add(pag); }).catch(function () {}) : null; }).then(function () { return { ok: true, ja: true }; });
    }
    // espaço: tira os menos usados até caber em 60 MB
    var total = 0, ordem = Object.keys(JOGOS).filter(function (x) { return x !== slug; });
    ordem.forEach(function (x) { total += JOGOS[x].bytes || 0; });
    ordem.sort(function (a, b) { return (JOGOS[a].usado || 0) - (JOGOS[b].usado || 0); });
    var sai = [];
    while (total + j.bytes > LIM && ordem.length) { var x = ordem.shift(); total -= JOGOS[x].bytes || 0; sai.push(x); }
    if (total + j.bytes > LIM) return { ok: false, motivo: 'espaco' };
    return Promise.all(sai.map(function (x) { delete JOGOS[x]; return caches.delete(C_JOGO + x); })).then(function () {
      delete JOGOS[slug];
      return caches.delete(C_JOGO + slug);
    }).then(function () { return caches.open(C_JOGO + slug); }).then(function (c) {
      var urls = [base].concat(j.arquivos.map(function (a) { return base + a; })), i = 0;
      // de 6 em 6; o que o jogo já baixou vem do cache do navegador (sem gastar dados de novo)
      var lote = function () {
        var l = urls.slice(i, i + 6); i += 6;
        if (!l.length) return Promise.resolve();
        return Promise.all(l.map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return c.put(u, r); }); })).then(lote);
      };
      return lote().then(function () { return pag ? c.add(pag).catch(function () {}) : null; });
    }).then(function () {
      JOGOS[slug] = { v: j.v, bytes: j.bytes, usado: Date.now(), n: String(d.nome || slug).slice(0, 60), p: pag };
      return gravaJogos().then(function () { return { ok: true }; });
    }, function () {
      return caches.delete(C_JOGO + slug).then(function () { delete JOGOS[slug]; return gravaJogos(); }).then(function () { return { ok: false, motivo: 'falha' }; });
    });
  }).catch(function () { return { ok: false, motivo: 'rede' }; }).then(function (r) { delete guardando[slug]; return r; });
  return guardando[slug];
}

/* prepara o básico para o modo sem internet: a página "sem internet" do idioma + os arquivos (CSS/JS/fontes) que ela
   e a página atual usam. Pedido pelo hub-app.js uma vez por visita, depois do load (nunca atrasa a 1ª pintura). */
function prepara(d) {
  var urls = (d.urls || []).filter(function (u) { try { return new URL(u, self.location.origin).origin === self.location.origin; } catch (e) { return false; } }).slice(0, 40);
  var off = d.offline && /^\/([a-z]{2}\/)?hub\/offline\/$/.test(d.offline) ? d.offline : null;
  return caches.open(C_BASE).then(function (c) {
    var feitos = [];
    if (off) feitos.push(fetch(off).then(function (r) {
      if (!r.ok) return;
      return r.clone().text().then(function (h) {
        // os arquivos versionados que a página "sem internet" usa
        var m, re = /(?:href|src)="(\/assets\/[^"]+\?v=[0-9a-f]+)"/g, extra = [];
        while ((m = re.exec(h))) extra.push(m[1]);
        return c.put(self.location.origin + off, r).then(function () { return Promise.all(extra.map(function (u) { return caches.match(self.location.origin + u).then(function (x) { return x || fetch(u).then(function (r2) { if (r2.ok) return caches.open(C_ASSETS).then(function (ca) { return ca.put(self.location.origin + u, r2); }); }); }).catch(function () {}); })); });
      });
    }).catch(function () {}));
    urls.forEach(function (u) {
      var abs = new URL(u, self.location.origin).href;
      feitos.push(caches.match(abs).then(function (x) { return x || fetch(abs).then(function (r) { if (r.ok && r.type === 'basic') return caches.open(C_ASSETS).then(function (ca) { return ca.put(abs, r); }); }); }).catch(function () {}));
    });
    return Promise.all(feitos);
  }).then(function () { return { ok: true }; });
}

/* fila de eventos feitos sem internet (mesmo formato do hub-app.js: { k, url, h, b, t }) */
function esvazia() {
  return tx('fila', 'readonly', function (s) { return s.getAll(); }).then(function (itens) {
    return (itens || []).reduce(function (p, it) {
      return p.then(function () {
        if (Date.now() - (it.t || 0) > 7 * 864e5) return tx('fila', 'readwrite', function (s) { return s.delete(it.k); });
        return fetch(it.url, { method: 'POST', headers: it.h || {}, body: it.b }).then(function (r) {
          if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) return tx('fila', 'readwrite', function (s) { return s.delete(it.k); });
        });
      });
    }, Promise.resolve());
  });
}
self.addEventListener('sync', function (e) { if (e.tag === 'lipy-fila') e.waitUntil(esvazia()); });

self.addEventListener('message', function (e) {
  var d = e.data || {}, porta = e.ports && e.ports[0];
  var responde = function (r) { if (porta) porta.postMessage(r); };
  var p = d.lipyApp === 'guardaJogo' ? guardaJogo(d) : d.lipyApp === 'prepara' ? prepara(d) : d.lipyApp === 'esvazia' ? esvazia().then(function () { return { ok: true }; })
    : d.lipyApp === 'badge' ? badge(d.n || 0).then(function () { return { ok: true }; }) : null;
  if (p) e.waitUntil(p.then(responde, function () { responde({ ok: false }); }));
});
