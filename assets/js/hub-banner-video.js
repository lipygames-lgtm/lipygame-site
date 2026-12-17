/* ==========================================================================
   LIPY HUB — BANNER COM VÍDEO (17/12/2026). Carregado pelo hub.js DEPOIS do load, no tempo livre.
   O banner de destaque (home, /hub/ e catálogo) sai do gerador com a capa (<img>, a imagem de LCP) e um <video> vazio.
   Aqui, só depois da página pronta, o gameplay do jogo do banner entra por cima da capa, mudo e em laço.
   - Qual vídeo: o mapa do build (<script data-bv-mapa>: jogo → pasta, tamanho, se tem o deitado) e o jogo que ESTÁ no
     banner agora (data-slug; o SITE VIVO pode ter trocado antes da 1ª pintura). Jogo sem vídeo = fica a capa.
   - Formato: deitado inteiro (encostado à direita no quadro largo, no alto no celular); só em pé = moldura de celular
     à direita (quadro largo) ou preenchendo o banner (celular). A capa fica desfocada e escurecida atrás.
   - NÃO toca (fica a capa): "reduzir movimento", "economia de dados", rede 2G, sem internet, aparelho fraco, ou
     desligado no banco (linha 'banner_video' em lipy_site.vivo_desligadas, lida do estado do SITE VIVO, cache 30 min).
   - Pausa fora da tela e com a aba escondida; botão pausar/continuar (a escolha fica no aparelho: 'lipy-bv-pausa').
   - Medição: Umami "banner_video" (tocou 1 vez por visita e jogo; pausou/continuou pelo botão). Sem dado pessoal.
   Teste: node tools/teste-banner-video.cjs
   ========================================================================== */
(function () {
  'use strict';
  var d = document, W = window, nav = navigator, html = d.documentElement;
  var H = d.querySelector('.lj-heroi'), v = H && H.querySelector('.lj-heroi__video'), bt = H && H.querySelector('[data-bv-pausa]'), mp = H && H.querySelector('[data-bv-mapa]');
  if (!H || !v || !mp || v.__bv) return;
  v.__bv = 1;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, x) { try { localStorage.setItem(k, x); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var mede = function (acao, extra) { try { if (W.umami && typeof W.umami.track === 'function') W.umami.track('banner_video', Object.assign({ acao: acao, jogo: slug, formato: modo }, extra || {})); } catch (e) {} };
  var slug = H.getAttribute('data-slug') || '', modo = '', M = null;
  try { M = JSON.parse(mp.textContent || '{}')[slug] || null; } catch (e) {}
  if (!M || !/^[a-z0-9-]{1,24}$/.test(M.k || '')) return;   // jogo sem vídeo: fica a capa

  var con = nav.connection || {};
  if (W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (con.saveData || /(^|-)2g$/.test(con.effectiveType || '') || nav.onLine === false) return;
  if ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)) return;   // aparelho fraco
  if (!('IntersectionObserver' in W) || !v.play) return;

  var estreito = !!(W.matchMedia && matchMedia('(max-width: 640px)').matches);
  var base = '/assets/media/' + M.k + '/', deitado = M.pc ? base + 'gameplay-pc.mp4' : (M.w > M.h ? base + 'gameplay.mp4' : ''), src;
  if (deitado) { modo = 'deitado'; src = deitado; if (!M.pc) v.style.setProperty('--bv-ar', M.w + ' / ' + M.h); }
  else { modo = estreito ? 'empe' : 'moldura'; src = base + 'gameplay.mp4'; v.style.setProperty('--bv-ar', M.w + ' / ' + M.h); }

  var pausaUser = ls.get('lipy-bv-pausa') === '1', visivel = false, pedido = false, entrou = false, morto = false;
  var rotulo = function () {
    if (!bt) return;
    bt.setAttribute('aria-label', bt.getAttribute(pausaUser ? 'data-continuar' : 'data-pausar') || '');
    bt.classList.toggle('is-pausado', pausaUser);
  };
  var desiste = function () {
    morto = true; try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
    H.classList.remove('bv', 'bv--' + modo, 'bv-on'); if (bt) bt.hidden = true;
  };
  var toca = function () {
    if (morto || pausaUser || !visivel || d.hidden) return;
    if (!pedido) { pedido = true; v.muted = true; v.preload = 'auto'; v.src = src; }
    var p = v.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') desiste(); });
  };
  var para = function () { try { if (!v.paused) v.pause(); } catch (e) {} };
  v.addEventListener('playing', function () {
    if (entrou) return; entrou = true;
    H.classList.add('bv-on');
    var k = 'lipy-bv-t', ja = ''; try { ja = sessionStorage.getItem(k) || ''; } catch (e) {}
    if ((',' + ja + ',').indexOf(',' + slug + ',') < 0) { try { sessionStorage.setItem(k, ja ? ja + ',' + slug : slug); } catch (e) {} mede('tocou', { aparelho: estreito ? 'celular' : 'computador' }); }
  });
  v.addEventListener('error', desiste);

  function comeca() {
    H.classList.add('bv', 'bv--' + modo);
    if (bt) {
      bt.hidden = false; rotulo();
      bt.addEventListener('click', function () {
        pausaUser = !pausaUser;
        if (pausaUser) { ls.set('lipy-bv-pausa', '1'); para(); mede('pausou'); } else { ls.del('lipy-bv-pausa'); toca(); mede('continuou'); }
        rotulo();
      });
    }
    new IntersectionObserver(function (es) {
      visivel = es[es.length - 1].isIntersecting;
      if (visivel) toca(); else para();
    }, { threshold: 0.25 }).observe(H);
    d.addEventListener('visibilitychange', function () { if (d.hidden) para(); else toca(); });
  }

  /* desligado no banco, sem republicar: o estado público do SITE VIVO traz as variações desligadas (o mesmo cache de
     30 min do hub-vivo.js; os dois scripts dividem o pedido). Sem resposta em 1,5 s: vale a última boa; sem nenhuma, toca. */
  var LANG = html.getAttribute('data-lang') || 'en', API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var decide = function (E) {
    var off = false;
    try { off = !!(E && E.desligadas && E.desligadas.some(function (x) { return x && x[0] === 'banner_video'; })); } catch (e) {}
    if (!off) comeca();
  };
  var c = null; try { c = JSON.parse(ls.get('lipy-vivo-estado') || 'null'); } catch (e) {}
  var serve = c && c.l === LANG && c.d ? c : null, agora = Date.now();
  if ((serve && agora - serve.t < 30 * 60e3) || !API || !CHAVE || !W.fetch) return decide(serve && agora - serve.t < 864e5 ? serve.d : null);
  var feito = false, fim = function (E) { if (feito) return; feito = true; clearTimeout(tm); decide(E || (serve && agora - serve.t < 864e5 ? serve.d : null)); };
  var tm = setTimeout(function () { fim(null); }, 1500);
  var pr = W.__lipyEstadoP || (W.__lipyEstadoP = fetch(API + '/rest/v1/rpc/vivo_estado?p_idioma=' + encodeURIComponent(LANG) + '&apikey=' + encodeURIComponent(CHAVE))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || typeof j !== 'object' || typeof j.ligado !== 'boolean') return null;
      ls.set('lipy-vivo-estado', JSON.stringify({ t: Date.now(), l: LANG, d: j })); return j;
    }, function () { return null; }));
  pr.then(fim);
})();
