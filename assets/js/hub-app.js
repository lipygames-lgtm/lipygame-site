/* ==========================================================================
   LIPY HUB — APP INSTALÁVEL + SEM INTERNET + ORGANIZADOR DE PEDIDOS (Etapa 1 de retenção, 16/12/2026)
   Carregado pelo hub.js DEPOIS do load, no tempo livre do navegador (nunca atrasa a 1ª visita). Faz:
   - registra o service worker ÚNICO (/sw-avisos.js, o mesmo dos avisos) e pede o básico do modo sem internet;
   - guarda o jogo LEVE para jogar sem internet DEPOIS da partida (lipy:jogou), nunca na 1ª visita;
   - fila de eventos sem internet (IndexedDB lipy-app → fila): sessões de jogo e eventos do app saem quando a
     internet volta (Background Sync; sem ele, ao reabrir ou no evento "online");
   - bolinha no ícone (Badging API): páginas de avisos não vistas (o service worker soma a cada aviso); abrir a
     página tira ela da conta;
   - LipyPedidos: UM organizador para os pedidos (avisos e instalar). No máximo 1 pedido por visita; instalar só
     depois da 2ª partida ou de uma conquista e nunca na visita em que ligou os avisos; "agora não" = 7 dias de
     espera, no máximo 2 vezes; iPhone: um pedido único (instalar = avisos + sem internet); já instalado: nada;
     no 1º acesso pelo app, o pedido de avisos é um botão (a janela do navegador só abre no toque);
   - métricas: Umami (app_*) + contadores do painel (public.app_evento, servidor/app.sql).
   ========================================================================== */
(function () {
  'use strict';
  var d = document, W = window, nav = navigator, html = d.documentElement;
  var T = W.HUB_TEXTOS || {};
  var t = function (k, v) { var s = T[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; }); return s; };
  var API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave'), LANG = html.getAttribute('data-lang') || 'en';
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  var json = function (k, padrao) { try { return JSON.parse(ls.get(k) || 'null') || padrao; } catch (e) { return padrao; } };
  var ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  var android = /Android/i.test(nav.userAgent);
  var PLAT = ios ? 'iphone' : android ? 'android' : 'computador';
  var noApp = function () { try { return W.matchMedia('(display-mode: standalone)').matches || W.matchMedia('(display-mode: fullscreen)').matches || nav.standalone === true; } catch (e) { return false; } };
  var SW = 'serviceWorker' in nav && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1');

  /* ---------------- IndexedDB (o mesmo banco do service worker) ---------------- */
  function banco() {
    return new Promise(function (ok, falha) {
      if (!W.indexedDB) return falha('sem idb');
      var r = indexedDB.open('lipy-app', 1);
      r.onupgradeneeded = function () { var b = r.result; if (!b.objectStoreNames.contains('fila')) b.createObjectStore('fila', { keyPath: 'k' }); if (!b.objectStoreNames.contains('kv')) b.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { falha(r.error); };
    });
  }
  function tx(loja, modo, fn) {
    return banco().then(function (b) {
      return new Promise(function (ok, falha) {
        var x = b.transaction(loja, modo), res, q = fn(x.objectStore(loja));
        if (q) q.onsuccess = function () { res = q.result; };
        x.oncomplete = function () { b.close(); ok(res); }; x.onerror = x.onabort = function () { b.close(); falha(x.error); };
      });
    });
  }

  /* ---------------- fila de eventos sem internet ---------------- */
  var esvaziando = null;
  function esvazia() {
    if (esvaziando || !nav.onLine) return esvaziando || Promise.resolve();
    esvaziando = tx('fila', 'readonly', function (s) { return s.getAll(); }).then(function (itens) {
      return (itens || []).reduce(function (p, it) {
        return p.then(function () {
          if (Date.now() - (it.t || 0) > 7 * 864e5) return tx('fila', 'readwrite', function (s) { return s.delete(it.k); });
          // prazo de 8 s: logo que a rede volta, um pedido pode ficar pendurado e travar a fila
          var ac = W.AbortController ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 8000) : 0;
          return fetch(it.url, { method: 'POST', headers: it.h || {}, body: it.b, signal: ac ? ac.signal : undefined }).then(function (r) {
            clearTimeout(tm);
            if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) return tx('fila', 'readwrite', function (s) { return s.delete(it.k); });
          });
        });
      }, Promise.resolve());
    }).catch(function () {}).then(function () { esvaziando = null; });
    return esvaziando;
  }
  // item: { k: chave (a mesma chave substitui: a sessão manda só o último estado), url, h: cabeçalhos, b: corpo }
  function poe(item) {
    item.t = item.t || Date.now();
    return tx('fila', 'readwrite', function (s) { return s.put(item); }).then(function () {
      // falhou o envio (sem rede, ou "conectado" sem internet): a vigia tenta de novo até a fila esvaziar
      vigia();
      if (nav.onLine) return esvazia();
      if (SW) return nav.serviceWorker.ready.then(function (r) { if (r.sync) return r.sync.register('lipy-fila'); }).catch(function () {});
    }).catch(function () {});
  }
  // reserva do evento "online" (nem todo navegador o dispara; e há rede que diz "conectado" sem internet): enquanto
  // houver algo na fila, tenta a cada 5 s; para sozinha quando a fila esvazia
  var vigiaT = 0;
  function vigia() {
    if (vigiaT) return;
    vigiaT = setInterval(function () {
      if (!nav.onLine) return;
      esvazia().then(function () { return tx('fila', 'readonly', function (q) { return q.count(); }); }).then(function (n) { if (!n) { clearInterval(vigiaT); vigiaT = 0; } }).catch(function () {});
    }, 5000);
  }
  W.LipyFila = { poe: poe, esvazia: esvazia };
  (W.__lipyFila || []).splice(0).forEach(poe);       // o que o hub-jogar.js guardou antes deste arquivo chegar
  // a rede às vezes volta 'aos poucos': tenta na hora e de novo em 3 s e 15 s; e ao voltar para a aba
  W.addEventListener('online', function () { esvazia(); setTimeout(esvazia, 3000); setTimeout(esvazia, 15000); });
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') esvazia(); });

  /* ---------------- métricas ---------------- */
  var unico = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  function conta(tipo, extra) {
    extra = extra || {};
    try { if (W.umami && nav.onLine) W.umami.track('app_' + tipo, Object.assign({ plataforma: PLAT }, extra)); } catch (e) {}
    if (!API || !CHAVE || nav.webdriver && !W.__lipyTesteApp) return;
    if (ls.get('lipy-interno') === '1') return;
    poe({ k: 'e:' + unico(), url: API + '/rest/v1/rpc/app_evento', h: { apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, 'Content-Type': 'application/json' },
      b: JSON.stringify({ p_tipo: tipo, p_pedido: extra.pedido || null, p_plataforma: PLAT, p_idioma: LANG, p_jogo: extra.jogo || null }) });
  }

  /* ---------------- instalado? ---------------- */
  if (noApp()) {
    ls.set('lipy-app-instalado', '1');
    if (!ss.get('lipy-app-abriu')) { ss.set('lipy-app-abriu', '1'); conta('abriu_app'); }
  }
  var instalado = function () { return noApp() || ls.get('lipy-app-instalado') === '1'; };
  if (ls.get('lipy-app-instalou-pend') === '1') { ls.set('lipy-app-instalou-pend', ''); conta('instalou'); }
  W.addEventListener('appinstalled', function () { if (ls.get('lipy-app-instalado') !== '1') { ls.set('lipy-app-instalado', '1'); conta('instalou'); } });
  if (!nav.onLine) conta('offline');

  /* ---------------- ORGANIZADOR DE PEDIDOS ---------------- */
  var K = 'lipy-pedidos', ESPERA = 7 * 864e5;
  var estado = function () { return json(K, {}); };
  var grava = function (e) { ls.set(K, JSON.stringify(e)); };
  var daVisita = function () { return ss.get('lipy-pedido-visita'); };
  var marcaVisita = function (tipo) { ss.set('lipy-pedido-visita', tipo); };
  var partidas = function () { return +(ls.get('lipy-app-partidas') || 0); };
  var liberado = function (tipo) { var e = estado()[tipo] || {}; return (e.recusas || 0) < 2 && Date.now() >= (e.ate || 0); };
  function recusou(tipo) { var e = estado(), x = e[tipo] || {}; x.recusas = (x.recusas || 0) + 1; x.ate = Date.now() + ESPERA; e[tipo] = x; grava(e); conta('pedido_recusado', { pedido: tipo }); }
  var podeOutro = function () { return !daVisita() && ss.get('lipy-avisos-ligou') !== '1'; };
  var temBip = function () { return !!W.__lipyBip; };
  // convite de instalar: 2ª partida ou conquista; nunca instalado, nunca na visita dos avisos, 7 dias/2 vezes
  // (a partida que acabou de acontecer conta já, mesmo se o hub.js perguntar antes deste arquivo somá-la)
  var querInstalar = function () { var n = partidas() + (W.lipyJogou && tela && !jogou.feito ? 1 : 0); return !instalado() && podeOutro() && (n >= 2 || ls.get('lipy-app-conquista') === '1'); };

  var css = function () {
    if (d.getElementById('lipy-pedido-css')) return;
    var st = d.createElement('style'); st.id = 'lipy-pedido-css';
    st.textContent = '.lipy-pedido{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:90;max-width:440px;margin:0 auto;padding:16px 16px 14px;border-radius:18px;' +
      'background:rgba(12,16,32,.97);color:#fff;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(0,0,0,.45);font-size:.95rem;line-height:1.4}' +
      '.lipy-pedido__t{display:flex;gap:12px;align-items:center;margin:0 0 6px;font-weight:700;font-size:1.02rem}.lipy-pedido__t img{width:40px;height:40px;border-radius:10px;flex:none}' +
      '.lipy-pedido p{margin:0 0 12px;opacity:.9}.lipy-pedido__acoes{display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}' +
      '.lipy-pedido__acoes button{min-height:44px;padding:0 18px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,.2);background:transparent;color:inherit}' +
      '.lipy-pedido__acoes .lipy-pedido__sim{background:linear-gradient(135deg,#2ad8ff,#2170ff);border-color:transparent;color:#04101f}';
    d.head.appendChild(st);
  };
  // cartão no rodapé da tela (fixo: não empurra nada, CLS 0). sim: função do botão principal (null = só "Entendi")
  function cartao(tipo, titulo, texto, rotuloSim, sim) {
    css();
    var c = d.createElement('div');
    c.className = 'lipy-pedido'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-live', 'polite'); c.setAttribute('aria-label', titulo); c.setAttribute('data-pedido', tipo);
    c.innerHTML = '<p class="lipy-pedido__t"><img src="/icon-192.png" alt=""><span></span></p><p class="lipy-pedido__x"></p><div class="lipy-pedido__acoes">' +
      '<button type="button" class="lipy-pedido__nao"></button>' + (sim ? '<button type="button" class="lipy-pedido__sim"></button>' : '') + '</div>';
    c.querySelector('.lipy-pedido__t span').textContent = titulo;
    c.querySelector('.lipy-pedido__x').textContent = texto;
    var nao = c.querySelector('.lipy-pedido__nao'); nao.textContent = sim ? t('Agora não') : t('Entendi');
    var fecha = function () { c.remove(); };
    nao.addEventListener('click', function () { fecha(); recusou(tipo); });
    if (sim) { var b = c.querySelector('.lipy-pedido__sim'); b.textContent = rotuloSim; b.addEventListener('click', function () { fecha(); sim(); }); }
    d.body.appendChild(c);
    marcaVisita(tipo); conta('pedido_mostrado', { pedido: tipo });
    return c;
  }

  function pedidoInstalar() {
    if (!liberado('instalar') || !temBip()) return false;
    cartao('instalar', t('Instale o Lipy Games'), t('Jogue sem internet e abra direto da tela inicial, sem ocupar quase nada.'), t('Instalar'), function () {
      var e = W.__lipyBip; W.__lipyBip = null;
      if (!e) return;
      try {
        e.prompt();
        e.userChoice.then(function (r) {
          if (r && r.outcome === 'accepted') { conta('pedido_aceito', { pedido: 'instalar' }); ls.set('lipy-app-instalado', '1'); }
          else recusou('instalar');
        });
      } catch (x) {}
    });
    return true;
  }
  function pedidoIos() {
    if (instalado() || !liberado('ios')) return false;
    cartao('ios', t('Instale o Lipy para receber avisos e jogar sem internet'), t('No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".'), null, null);
    return true;
  }
  // 1º acesso pelo app: avisos pelo BOTÃO (a janela do navegador só abre no toque)
  function pedidoAvisosApp() {
    var alvo = json('lipy-alvo-aviso', null);
    if (!alvo || !alvo.jogo || !liberado('avisos_app') || estado().avisosAppFeito) return false;
    if (!('PushManager' in W) || !('Notification' in W) || Notification.permission !== 'default') return false;
    var e = estado(); e.avisosAppFeito = 1; grava(e);
    cartao('avisos_app', t('Quer receber avisos?'), t('Códigos novos e novidades de {jogo} e de jogos parecidos, sem precisar abrir o site.', { jogo: alvo.nome || alvo.jogo }), t('Ligar avisos'), function () {
      carregaAvisos(function () { if (W.LipyAvisos) W.LipyAvisos.ligaAlvo(alvo, 'avisos_app'); });
    });
    return true;
  }
  function carregaAvisos(cb) {
    if (W.LipyAvisos) return cb();
    var s = d.createElement('script'); s.src = '/assets/js/hub-avisos.js?v=' + (html.getAttribute('data-avisos-v') || html.getAttribute('data-app-v') || '1'); s.async = true; s.onload = cb; d.head.appendChild(s);
  }

  W.LipyPedidos = {
    // o hub.js pergunta antes de mostrar o botão de avisos (tipo 'avisos') ou a dica do iPhone ('ios')
    pede: function (tipo) {
      if (tipo === 'ios') { if (ios && !noApp() && podeOutro()) return pedidoIos(); return false; }
      if (tipo === 'avisos') {
        var v = daVisita();
        if (v && v !== 'avisos') return false;
        if (!v && querInstalar() && liberado('instalar') && temBip() && pedidoInstalar()) return false;   // instalar tem a vez
        if (!v) { marcaVisita('avisos'); conta('pedido_mostrado', { pedido: 'avisos' }); }
        return true;
      }
      return false;
    },
    resultado: function (tipo, r) {
      if (r === 'aceito') { ss.set('lipy-avisos-ligou', '1'); conta('pedido_aceito', { pedido: tipo }); }
      else if (r === 'recusado') { if (tipo === 'avisos_app') recusou(tipo); else conta('pedido_recusado', { pedido: tipo }); }
    },
    conta: conta
  };

  /* ---------------- jogou: conta a partida, guarda o jogo leve e talvez convide a instalar ---------------- */
  var tela = d.querySelector('.jg__tela[data-slug]');
  var slugJogo = tela && tela.getAttribute('data-slug');
  function jogou() {
    if (!slugJogo || jogou.feito) return; jogou.feito = 1;
    ls.set('lipy-app-partidas', String(partidas() + 1));
    if (!nav.onLine) conta('jogo_offline', { jogo: slugJogo });
    else if (SW && !tela.hasAttribute('data-jogo-novo') && !(nav.connection && nav.connection.saveData)) {
      // guarda DEPOIS da partida, sem pressa (o jogo já baixou quase tudo: vem do cache do navegador)
      setTimeout(function () {
        mandaSw({ lipyApp: 'guardaJogo', slug: slugJogo, nome: tela.getAttribute('data-nome') || slugJogo, pagina: location.pathname });
      }, 4000);
    }
    setTimeout(function () {
      if (daVisita() || !podeOutro()) return;
      if (ios) { if (partidas() >= 2) pedidoIos(); return; }
      if (querInstalar()) pedidoInstalar();
    }, 2500);
  }
  if (W.lipyJogou) jogou(); else d.addEventListener('lipy:jogou', jogou);
  d.addEventListener('lipy:conquista', function () {
    ls.set('lipy-app-conquista', '1');
    setTimeout(function () { if (!daVisita() && querInstalar()) { if (ios) pedidoIos(); else pedidoInstalar(); } }, 3000);
  });

  /* ---------------- service worker ---------------- */
  function mandaSw(msg) {
    if (!SW) return Promise.resolve({ ok: false });
    return nav.serviceWorker.ready.then(function (r) {
      return new Promise(function (ok) {
        var c = new MessageChannel(), alvo = nav.serviceWorker.controller || r.active;
        c.port1.onmessage = function (e) { ok(e.data || {}); };
        if (!alvo) return ok({ ok: false });
        alvo.postMessage(msg, [c.port2]);
        setTimeout(function () { ok({ ok: false, motivo: 'tempo' }); }, 120000);
      });
    });
  }
  W.LipyApp = { mandaSw: mandaSw, conta: conta };
  if (SW) {
    nav.serviceWorker.register('/sw-avisos.js', { scope: '/' }).then(function () {
      if (ss.get('lipy-app-prep') === LANG) return;
      ss.set('lipy-app-prep', LANG);
      // o básico do modo sem internet: a página "sem internet" do idioma + CSS/JS/fontes que esta página já baixou
      var urls = [];
      try {
        (performance.getEntriesByType('resource') || []).forEach(function (r) {
          var u = new URL(r.name); if (u.origin === location.origin && /^\/assets\/.+\.(css|js|woff2)$/.test(u.pathname)) urls.push(u.pathname + u.search);
        });
      } catch (e) {}
      var raiz = html.getAttribute('data-hub') || '/hub/';
      return mandaSw({ lipyApp: 'prepara', offline: raiz + 'offline/', urls: urls });
    }).catch(function () {});
  }

  /* ---------------- bolinha no ícone ---------------- */
  function bolinha() {
    if (!W.indexedDB) return;
    tx('kv', 'readonly', function (s) { return s.get('naoVistos'); }).then(function (l) {
      l = (l || []).filter(function (x) { return x && Date.now() - x.t < 14 * 864e5 && x.u !== location.pathname; });
      return tx('kv', 'readwrite', function (s) { return s.put(l, 'naoVistos'); }).then(function () {
        try { if (nav.setAppBadge) (l.length ? nav.setAppBadge(l.length) : nav.clearAppBadge()).catch(function () {}); } catch (e) {}
      });
    }).catch(function () {});
  }
  bolinha();

  /* ---------------- página "sem internet": lista dos jogos guardados neste aparelho ---------------- */
  var lista = d.querySelector('[data-offline-lista]');
  if (lista) {
    var bt = d.querySelector('[data-offline-tenta]');
    if (bt) bt.addEventListener('click', function () { location.reload(); });
    conta('offline');
    tx('kv', 'readonly', function (s) { return s.get('jogos'); }).then(function (j) {
      var ks = Object.keys(j || {}).filter(function (k) { return j[k] && j[k].p; }).sort(function (a, b) { return (j[b].usado || 0) - (j[a].usado || 0); });
      ks.forEach(function (k) {
        var li = d.createElement('li'), a = d.createElement('a');
        a.href = j[k].p; a.className = 'bt bt--vidro'; a.style.cssText = 'width:100%;justify-content:flex-start';
        a.textContent = '▶ ' + (j[k].n || k);
        li.appendChild(a); lista.appendChild(li);
      });
      var vz = d.querySelector('[data-offline-vazio]'); if (vz) vz.hidden = ks.length > 0;
    }).catch(function () { var vz = d.querySelector('[data-offline-vazio]'); if (vz) vz.hidden = false; });
  }

  /* ---------------- 1º acesso pelo app: avisos pelo botão ---------------- */
  if (noApp() && !daVisita()) setTimeout(function () { if (!daVisita()) pedidoAvisosApp(); }, 3000);

  esvazia();
  try { d.dispatchEvent(new Event('lipy:app')); } catch (e) {}
})();
