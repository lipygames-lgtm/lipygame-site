/* LIPY SCORE v1 — FASE 1 (05/12/2026): vitrine dos jogos grátis com ordem DINÂMICA e medição.
   Carregado só nas páginas com cartões de jogo (tools/hub.mjs, interruptor hub/dados/lipy-score.json).
   1. ORDEM SEM REPUBLICAR: pede a classificação ao banco (public.vitrine_ordem, recalculada de hora em hora com a mesma
      fórmula do "Em alta"; espera no máximo 1,5 s; guarda 30 min na aba) e reordena o carrossel "Destaques" e as grades
      marcadas com data-ordenar. NUNCA mexe no que está ou já esteve na tela (o banner do topo nunca muda): só os cartões
      depois do último visível, que ninguém viu ainda — sem pulo de layout. Falhou, demorou ou está desligado no banco:
      fica a ordem do HTML. O HTML continua com todos os links (o Google lê tudo).
   2. VAGAS DE DESCOBERTA: no carrossel, as posições 3 e 6; na grade, 1 a cada 6 cartões (6, 12, 18…) recebem, por
      sorteio a cada visita, um jogo lançado há menos de 14 dias ou com poucas impressões (lista "poucas" do banco).
   3. MEDIÇÃO (sem dado pessoal): impressão = cartão ≥ 50% visível por ≥ 1 s, 1 vez por jogo+lugar por página; clique =
      toque no cartão. Cada cartão leva data-lugar (seção) e data-pos (posição FINAL exibida) e data-descoberta se for
      vaga de descoberta. O clique fica guardado na aba ('lipy-vitrine-clique'): o hub-jogar.js usa na sessão do jogo
      (entrada 'vitrine:<lugar>:<pos>[:d]'). Um lote só ao sair/esconder a página (sendBeacon, texto puro, como o
      jogo_sessao_saida) para public.vitrine_eventos_saida. Navegador automatizado e aparelho do dono não mandam nada.
   Servidor: servidor/lipy-score.sql. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, eu = d.currentScript;
  var API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var at = function (k) { return (eu && eu.getAttribute(k)) || ''; };
  // ordem do arcade.json (desempate, igual à geração; "~" = jogo sem versão de navegador), destaques e lançamentos recentes
  var BASE = at('data-base').split(',').filter(Boolean), DEST = at('data-dest').split(',').filter(Boolean), DESC = at('data-desc') === '1';
  var IDX = {}, WEB = {}, NOVOS = {};
  BASE.forEach(function (b, i) { var s = b.replace(/^~/, ''); IDX[s] = i; WEB[s] = b.charAt(0) !== '~'; });
  at('data-novos').split(',').forEach(function (x) { var p = x.split(':'); if (p[1]) NOVOS[p[0]] = Date.parse(p[1] + 'T12:00:00Z'); });
  var CARTAO = '.lj-cap, .lj-mt, .lj-slide, .lj-mini, .lj-linha, .lj-heroi';   // .lj-mt = cartão do MOSAICO (catálogo, 19/12/2026)
  var celular = matchMedia('(pointer: coarse)').matches || innerWidth < 760;   // mesma regra do hub-jogar.js
  var aba = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  function uuid() { try { return crypto.randomUUID(); } catch (e) { var h = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20, 32); } }
  var PAGINA = uuid();

  /* ---------- cada cartão: jogo, lugar (seção) e posição ---------- */
  function slugDe(c) {
    if (!c || !c.getAttribute) return '';
    var s = c.getAttribute('data-slug');
    if (!s) {
      var a = c.matches('a[href]') ? c : c.querySelector('a.lj-bt-jogar[href], a[href]');
      var m = a && /\/([a-z0-9-]+)\/?(?:#[\w-]*)?$/.exec(a.getAttribute('href') || '');
      s = m ? m[1] : '';
    }
    return BASE.length && !(s in IDX) ? '' : s;
  }
  function lugarDe(c) {
    if (c.closest('[data-continue-lista]')) return 'continue';            // cópias do "Continue jogando" (hub-jogar.js)
    var x = c.parentElement && c.parentElement.closest('[data-lugar]');    // posto pelo gerador no contêiner
    if (x) return x.getAttribute('data-lugar');
    if (c.closest('.lj-trilho--caps, .lj-minis')) return 'parecidos';     // página do jogo: "Jogue também" e "Mais jogos como"
    var ls = c.closest('.lj-lista');
    if (ls && /^lj-lista-[a-z]+$/.test(ls.id)) return 'aba-' + ls.id.slice(9);
    return c.classList.contains('lj-heroi') ? 'banner' : '';
  }
  function cartoesDe(cont) { return Array.prototype.filter.call(cont.children, function (x) { return x.matches(CARTAO); }); }
  function marca() {
    var vistos = [];
    d.querySelectorAll(CARTAO).forEach(function (c) {
      var l = lugarDe(c);
      if (!l || !slugDe(c)) return;
      var pai = c.parentElement, irmaos = pai && vistos.indexOf(pai) < 0 ? cartoesDe(pai) : null;
      if (irmaos) { vistos.push(pai); irmaos.forEach(function (x, i) { x.__pos = i + 1; }); }
      c.setAttribute('data-lugar', l);
      c.setAttribute('data-pos', c.__pos || 1);
      if (io && !c.__obs) { c.__obs = 1; io.observe(c); }
    });
  }

  /* ---------- MEDIÇÃO: impressões (≥ 50% por ≥ 1 s, 1 vez por jogo+lugar) e cliques ---------- */
  var feito = { i: {}, c: {} }, fila = { i: [], c: [] }, total = { i: 0, c: 0 }, MAX = { i: 60, c: 10 }, naTela = [];
  function registra(tipo, c) {
    var s = slugDe(c), l = c.getAttribute('data-lugar'), p = +c.getAttribute('data-pos') || 0, k = s + '|' + l;
    if (!s || !l || !p) return false;
    if (feito[tipo][k]) return true;
    if (total[tipo] >= MAX[tipo]) return false;
    feito[tipo][k] = 1; total[tipo]++;
    fila[tipo].push([s, l, Math.min(p, 99), c.hasAttribute('data-descoberta') ? 1 : 0]);
    return true;
  }
  function arma(c) {
    if (naTela.indexOf(c) < 0) naTela.push(c);
    if (c.__t || d.visibilityState !== 'visible') return;
    c.__t = setTimeout(function () { c.__t = 0; if (d.visibilityState === 'visible' && naTela.indexOf(c) >= 0) registra('i', c); }, 1000);
  }
  function desarma(c) { var i = naTela.indexOf(c); if (i >= 0) naTela.splice(i, 1); clearTimeout(c.__t); c.__t = 0; }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) e.target.__visto = 1;   // já apareceu na tela: a ordem dele não muda mais
      if (e.isIntersecting && e.intersectionRatio >= 0.49) arma(e.target); else desarma(e.target);
    });
  }, { threshold: [0, 0.5] }) : null;
  d.addEventListener('visibilitychange', function () {
    if (d.visibilityState === 'visible') naTela.slice().forEach(arma);
    else naTela.forEach(function (c) { clearTimeout(c.__t); c.__t = 0; });   // aba escondida não conta tempo
  });
  function naTelaAgora(c) { var r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }
  function clique(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target.closest && e.target.closest('a[href]'), c = a && a.closest(CARTAO);
    if (!c || !c.getAttribute('data-lugar')) return;
    var s = slugDe(c);
    if (!s || (a.getAttribute('href') || '').indexOf('/' + s + '/') < 0) return;   // botão da Google Play etc.: não é ir ao jogo
    // tocou antes de 1 s: o próprio toque prova que o cartão estava à vista
    if (!feito.i[s + '|' + c.getAttribute('data-lugar')] && naTelaAgora(c)) registra('i', c);
    if (feito.i[s + '|' + c.getAttribute('data-lugar')]) registra('c', c);
    aba('lipy-vitrine-clique', JSON.stringify({ jogo: s, lugar: c.getAttribute('data-lugar'), pos: +c.getAttribute('data-pos') || 0, desc: c.hasAttribute('data-descoberta') ? 1 : 0, t: Date.now() }));
  }
  d.addEventListener('click', clique, true);
  d.addEventListener('auxclick', clique, true);

  function jogador() {
    var j = null;
    try { j = localStorage.getItem('lipy-jogador'); } catch (e) {}
    if (!/^[0-9a-f]{16}$/.test(j || '')) {
      j = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem('lipy-jogador', j); } catch (e) {}
    }
    return j;
  }
  function interno() { try { return localStorage.getItem('lipy-interno') === '1'; } catch (e) { return false; } }
  var lotes = 0;
  // ao sair (pagehide: sendBeacon) ou esconder a aba (fetch keepalive): pedido "simples", sem pré-checagem CORS
  function envia(como) {
    if (!fila.i.length && !fila.c.length) return;
    var lote = { id: uuid(), pg: PAGINA, ap: celular ? 'celular' : 'computador', i: fila.i, c: fila.c };
    fila = { i: [], c: [] };
    if (!API || !CHAVE || navigator.webdriver || interno() || ++lotes > 20) return;
    var corpo = JSON.stringify({ lote: lote, jogador: jogador() });
    var url = API + '/rest/v1/rpc/vitrine_eventos_saida?apikey=' + encodeURIComponent(CHAVE);
    try { if (como === 'pagehide' && navigator.sendBeacon && navigator.sendBeacon(url, corpo)) return; } catch (e) {}
    try { fetch(url, { method: 'POST', keepalive: true, body: corpo }).catch(function () {}); } catch (e) {}
  }
  addEventListener('pagehide', function () { envia('pagehide'); });
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') envia('escondeu'); });

  /* ---------- ORDEM DINÂMICA + VAGAS DE DESCOBERTA ---------- */
  function pedeOrdem(cb) {
    var c = null;
    try { c = JSON.parse(aba('lipy-vitrine') || 'null'); } catch (e) {}
    if (c && Date.now() - c.t < (c.d ? 30 : 5) * 60e3) return cb(c.d);   // resposta boa: 30 min; falha: tenta de novo em 5 min
    if (!API || !CHAVE || !window.fetch) return cb(null);
    var pronto = false, ctl = window.AbortController ? new AbortController() : null;
    var fim = function (D) {
      if (pronto) return; pronto = true; clearTimeout(t);
      aba('lipy-vitrine', JSON.stringify({ t: Date.now(), d: D }));
      cb(D);
    };
    var t = setTimeout(function () { if (ctl) ctl.abort(); fim(null); }, 1500);
    // GET simples (chave na URL, sem cabeçalhos): sem pré-checagem CORS, uma ida e volta só
    fetch(API + '/rest/v1/rpc/vitrine_ordem?apikey=' + encodeURIComponent(CHAVE), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { fim(j && typeof j === 'object' && Array.isArray(j.jogos) ? j : null); }, function () { fim(null); });
  }
  // sorteio da visita (o mesmo em todas as páginas desta aba: voltar à vitrine não embaralha de novo)
  function semente() {
    var s = +aba('lipy-vitrine-sorteio');
    if (!s) { s = (crypto.getRandomValues(new Uint32Array(1))[0] || 7); aba('lipy-vitrine-sorteio', String(s)); }
    return s;
  }
  function embaralha(lista, sem) {   // mulberry32 + Fisher–Yates
    var a = sem >>> 0, r = function () { a = (a + 0x6D2B79F5) >>> 0; var x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    lista = lista.slice();
    for (var i = lista.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = lista[i]; lista[i] = lista[j]; lista[j] = x; }
    return lista;
  }
  // quantos cartões do começo NÃO podem mudar: até o último que está (ou já esteve) na tela; contêiner já passado = todos
  function congelados(cont, filhos) {
    var cx = cont.getBoundingClientRect(), f = 0;
    if (cx.bottom <= 0) return filhos.length;
    var dentro = function (r) { return r.width > 0 && r.bottom > Math.max(0, cx.top) && r.top < Math.min(innerHeight, cx.bottom) && r.right > Math.max(0, cx.left) && r.left < Math.min(innerWidth, cx.right); };
    filhos.forEach(function (c, i) { if (c.__visto || dentro(c.getBoundingClientRect())) f = i + 1; });
    return f;
  }
  function ordena(cont, chave, vaga, cand, sal) {
    var filhos = cartoesDe(cont);
    if (!filhos.length) return;
    var tpl = cont.nextElementSibling && cont.nextElementSibling.matches('template[data-reserva]') ? cont.nextElementSibling : null;
    var pool = {}, todos = [];
    var poe = function (c) { var s = slugDe(c); if (s && !pool[s]) { pool[s] = c; todos.push(s); } };
    filhos.forEach(poe);
    if (tpl) Array.prototype.forEach.call(tpl.content.children, poe);
    var N = filhos.length, F = congelados(cont, filhos);
    if (F >= N) return;
    var final = filhos.slice(0, F).map(slugDe), usado = {}, desc = {};
    final.forEach(function (s) { usado[s] = 1; });
    var resto = todos.slice().sort(chave), cs = embaralha(cand.filter(function (s) { return pool[s] && !usado[s]; }), semente() + sal);
    for (var p = F; p < N; p++) {
      var s = null;
      if (vaga(p)) { while (cs.length && usado[cs[0]]) cs.shift(); if (cs.length) { s = cs.shift(); desc[s] = 1; } }
      if (!s) { while (resto.length && usado[resto[0]]) resto.shift(); s = resto.shift(); }
      if (!s) break;
      usado[s] = 1; final.push(s);
    }
    var igual = final.length === N && filhos.every(function (c, i) { return slugDe(c) === final[i] && c.hasAttribute('data-descoberta') === !!desc[final[i]]; });
    if (igual) return;
    // carrossel com scroll-snap: o Chrome "re-encaixa" no slide que estava encaixado, onde quer que ele vá parar
    // (abria no 7º slide). Guarda a rolagem de lado e devolve depois (agora e no próximo quadro).
    var sl = cont.scrollLeft, volta = function () {
      if (cont.scrollLeft === sl) return;
      var sb = cont.style.scrollBehavior; cont.style.scrollBehavior = 'auto'; cont.scrollLeft = sl; cont.style.scrollBehavior = sb;
    };
    // só a parte de baixo (posições ≥ F) muda: quem sai vai para a reserva (inerte); quem entra vem dela
    filhos.slice(F).forEach(function (c) { if (final.indexOf(slugDe(c)) < 0) { if (tpl) tpl.content.appendChild(c); else c.remove(); } });
    final.slice(F).forEach(function (s) {
      var el = pool[s];
      if (el.parentNode !== cont) { if (tpl && el.parentNode === tpl.content) el.remove(); el = d.importNode(el, true); pool[s] = el; }
      if (desc[s]) el.setAttribute('data-descoberta', ''); else el.removeAttribute('data-descoberta');
      cont.appendChild(el);
    });
    volta();
    if (window.requestAnimationFrame) requestAnimationFrame(volta);
    return final;
  }
  function aplica(D) {
    if (!D || D.ligado !== true || !Array.isArray(D.jogos)) { html.setAttribute('data-vitrine', 'html'); return; }
    var nota = {};
    D.jogos.forEach(function (j) { if (j && typeof j.jogo === 'string') nota[j.jogo] = +j.nota || 0; });
    var n = function (s) { return nota[s] || 0; }, ix = function (s) { return s in IDX ? IDX[s] : 1e4; };
    var cand = [];
    if (DESC && D.descoberta_ligada === true) {
      var agora = Date.now(), poucas = Array.isArray(D.poucas) ? D.poucas : [];
      Object.keys(IDX).forEach(function (s) { if (WEB[s] && ((NOVOS[s] && agora - NOVOS[s] < 14 * 864e5) || poucas.indexOf(s) >= 0)) cand.push(s); });
    }
    // carrossel: destaques primeiro, depois a classificação (a mesma regra do destaquesDaVitrine no gerador)
    d.querySelectorAll('.lj-trilho[data-lugar="destaque"]').forEach(function (tr) {
      // SITE VIVO (16/12/2026): o LÍDER DE HORAS JOGADAS abre o carrossel (data-lider vem do build; o plano do aparelho,
      // window.__lipyVivo.lid, traz o do segmento idioma + aparelho). Como sempre, só muda o que ainda não foi visto.
      var lid = (window.__lipyVivo && window.__lipyVivo.lid) || tr.getAttribute('data-lider') || '';
      if (!ordena(tr, function (a, b) { return (b === lid) - (a === lid) || (DEST.indexOf(b) >= 0) - (DEST.indexOf(a) >= 0) || n(b) - n(a) || ix(a) - ix(b); },
        function (p) { return p === 2 || p === 5; }, cand, 1)) return;
      // os pontinhos levam o nome do jogo de cada posição
      var pts = tr.parentElement.querySelectorAll('[data-pontos] button');
      cartoesDe(tr).forEach(function (s, i) { if (pts[i]) pts[i].setAttribute('aria-label', s.getAttribute('aria-label') || ''); });
    });
    // grades: jogáveis primeiro, depois a classificação (ordemJogos no gerador); descoberta em 6, 12, 18…
    d.querySelectorAll('[data-ordenar]').forEach(function (g) {
      var antes = g.querySelector('[data-alta]'), final = ordena(g, function (a, b) { return (WEB[b] ? 1 : 0) - (WEB[a] ? 1 : 0) || n(b) - n(a) || ix(a) - ix(b); },
        function (p) { return (p + 1) % 6 === 0; }, cand, 2);
      // selo "🔥 Em alta" (catálogo): vai para o novo 1º com nota, se a grade inteira ainda não foi vista
      var topo = final && final.filter(function (s) { return n(s) > 0; })[0], novo = topo && g.querySelector('[data-slug="' + topo + '"]');
      if (antes && novo && novo !== antes && !antes.__visto && !novo.__visto && cartoesDe(g).indexOf(antes) >= 0) {
        var selo = antes.querySelector('.lj-cap__etq, .lj-mt__etq'), arte = novo.querySelector('.lj-cap__arte, .lj-mt__info');
        if (selo && arte) { arte.insertBefore(selo, arte.firstChild); antes.removeAttribute('data-alta'); novo.setAttribute('data-alta', ''); }
      }
    });
    marca();
    html.setAttribute('data-vitrine', 'dinamica');
  }

  marca();
  pedeOrdem(aplica);
  // o "Continue jogando" nasce no hub-jogar.js (que roda depois deste): marca de novo quando tudo carregou
  d.addEventListener('DOMContentLoaded', marca);
})();
