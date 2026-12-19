/* MOSAICO "TODOS OS JOGOS" (19/12/2026) — prévia em vídeo nos cartões do catálogo (…/jogos-gratis/, /hub/free-games/…).
   - Computador (mouse): parou ~150 ms em cima de um cartão = cria o <video> mudo, em laço, com o gameplay do jogo
     (data-mv); ele aparece (fade) só quando já está tocando. Saiu = pausa, solta o arquivo (para o download se ainda
     estava baixando) e volta a imagem. Um vídeo por vez.
   - Teclado: o foco no cartão faz o mesmo que o mouse; Enter abre o jogo (é um link normal).
   - Celular (toque): o toque abre o jogo direto (nada de "1º toque mostra, 2º abre"). Só nos cartões 2x2: o que PARA
     no meio da tela por 0,7 s toca o vídeo, e só em rede 4G (a mesma regra da prévia do hub-jogar.js).
   - Nunca toca: "reduzir movimento", "economia de dados", rede 2G, sem internet (o service worker não guarda vídeo),
     aparelho fraco (a mesma regra do banner com vídeo) e jogo sem vídeo (fica a imagem).
   Nada de vídeo é baixado antes do mouse/foco. Mede no Umami: game_preview (lugar "mosaico"), 1 vez por jogo. */
(function () {
  'use strict';
  var d = document, W = window, nav = navigator, mos = d.querySelector('.mos[data-mosaico]');
  if (!mos) return;
  var con = nav.connection || {};
  var mq = function (q) { try { return !!(W.matchMedia && matchMedia(q).matches); } catch (e) { return false; } };
  var mouse = mq('(hover: hover) and (pointer: fine)');
  function pode() {
    if (mq('(prefers-reduced-motion: reduce)')) return false;
    if (con.saveData || /(^|-)2g$/.test(con.effectiveType || '') || nav.onLine === false) return false;
    if ((nav.deviceMemory && nav.deviceMemory <= 2) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2)) return false;   // aparelho fraco
    return true;
  }
  var ativo = null, timer = 0, medidos = {};
  function mede(el) {
    var j = el.getAttribute('data-slug') || '';
    if (medidos[j]) return; medidos[j] = 1;
    try { if (W.umami) W.umami.track('game_preview', { jogo: j, tipo: 'video', aparelho: mouse ? 'mouse' : 'toque', lugar: 'mosaico' }); } catch (e) {}
  }
  function para() {
    clearTimeout(timer); timer = 0;
    if (!ativo) return;
    var a = ativo; ativo = null;
    a.el.classList.remove('is-tocando');
    try { a.v.pause(); } catch (e) {}
    a.v.removeAttribute('src');
    try { a.v.load(); } catch (e) {}   // solta o arquivo: o download para aqui
    if (a.v.parentNode) a.v.parentNode.removeChild(a.v);
  }
  function toca(el) {
    if (ativo && ativo.el === el) return;
    para();
    // 2x2 na tela larga e deitada do PC: o gameplay deitado (data-mv-pc), se o jogo tiver; senão o padrão
    var src = (mq('(min-width: 900px) and (orientation: landscape)') && el.getAttribute('data-mv-pc')) || el.getAttribute('data-mv');
    if (!src || el.hidden || !pode()) return;
    var v = d.createElement('video');
    v.className = 'lj-mt__v';
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
    v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
    v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    var a = ativo = { el: el, v: v };
    v.addEventListener('canplay', function () {
      if (ativo !== a) return;
      var p = v.play();
      if (p && p.catch) p.catch(function () { if (ativo === a) para(); });
    });
    v.addEventListener('playing', function () { if (ativo === a) { el.classList.add('is-tocando'); mede(el); } });
    v.addEventListener('error', function () { if (ativo === a) para(); });
    v.src = src;
    el.insertBefore(v, el.querySelector('.lj-mt__info'));
  }
  function agenda(el, ms) {
    clearTimeout(timer);
    timer = setTimeout(function () { timer = 0; toca(el); }, ms);
  }
  var cartao = function (t) { return t && t.closest ? t.closest('.lj-mt') : null; };
  var dentro = function (el, rel) { return !!(rel && el.contains(rel)); };
  function sai(el) { if (ativo && ativo.el === el) para(); else clearTimeout(timer); }

  if (mouse) {
    mos.addEventListener('pointerover', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      var el = cartao(e.target);
      if (!el || dentro(el, e.relatedTarget) || (ativo && ativo.el === el)) return;
      agenda(el, 150);
    });
    mos.addEventListener('pointerout', function (e) {
      var el = cartao(e.target);
      if (el && !dentro(el, e.relatedTarget)) sai(el);
    });
  }
  // teclado: o foco visível (Tab) faz o mesmo que o mouse
  mos.addEventListener('focusin', function (e) {
    var el = cartao(e.target), vis = true;
    if (!el) return;
    try { vis = el.matches(':focus-visible'); } catch (x) {}
    if (vis) agenda(el, 150);
  });
  mos.addEventListener('focusout', function (e) {
    var el = cartao(e.target);
    if (el && !dentro(el, e.relatedTarget)) sai(el);
  });

  // celular: só os 2x2, parados no meio da tela, em 4G
  if (!mouse && 'IntersectionObserver' in W && (!con.effectiveType || con.effectiveType === '4g')) {
    var cand = null, tempo = 0;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { cand = e.target; clearTimeout(tempo); tempo = setTimeout(function () { if (cand && !d.hidden) toca(cand); }, 700); }
        else { if (cand === e.target) { cand = null; clearTimeout(tempo); } if (ativo && ativo.el === e.target) para(); }
      });
    }, { rootMargin: '-30% 0px -30% 0px', threshold: 0.6 });
    Array.prototype.forEach.call(mos.querySelectorAll('.lj-mt--g[data-mv]'), function (el) { io.observe(el); });
  }

  // filtro trocado (o cartão pode ter sumido), aba escondida ou saindo da página: para
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-filtro], [data-filtro-ir]')) para(); });
  d.addEventListener('visibilitychange', function () { if (d.hidden) para(); });
  W.addEventListener('pagehide', para);
})();
