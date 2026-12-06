/* LIPY COMMUNITY — Fase 1 (06/12/2026). Só entra em página de jogo COM gameplay aprovado e na página de criadores.
   1) Miniatura → player youtube-nocookie só no clique (nada do YouTube carrega antes).
   2) Denunciar vídeo (código do aparelho lipy-jogador, sem dado pessoal) → public.gameplay_denunciar.
   3) Página de criadores: envio (conta ADULTA, public.gameplay_enviar), seus envios, link rastreável com o seu código.
   Texto de usuário/YouTube NUNCA vai por innerHTML: só textContent. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var mede = function (n, p) { try { if (window.umami) window.umami.track(n, p); } catch (e) {} };

  /* ---------- 1. player só no clique ---------- */
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-gp]');
    if (!b) return;
    var id = b.getAttribute('data-gp');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    var f = d.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    f.title = b.getAttribute('data-gp-titulo') || 'YouTube';
    f.width = 320; f.height = 180;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.className = 'gp__frame';
    b.replaceWith(f);
    mede('gameplay_play', { video: id, jogo: html.getAttribute('data-jogo') || location.pathname.split('/').filter(Boolean).pop() });
  });

  /* ---------- 2. denúncia ---------- */
  function aparelho() {
    var j = null;
    try { j = localStorage.getItem('lipy-jogador'); } catch (e) {}
    if (!/^[0-9a-f]{16}$/.test(j || '')) {
      j = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem('lipy-jogador', j); } catch (e) {}
    }
    return j;
  }
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-gp-den]');
    if (!b || !API || !CHAVE) return;
    var sec = b.closest('.gp'), det = b.closest('details');
    var fim = function (ok) { var p = d.createElement('span'); p.className = 'gp__den-ok'; p.textContent = sec.getAttribute(ok ? 'data-gp-ok' : 'data-gp-erro'); det.replaceWith(p); };
    fetch(API + '/rest/v1/rpc/gameplay_denunciar', { method: 'POST', headers: { apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: +b.getAttribute('data-gp-den'), p_jogador: aparelho(), p_motivo: b.getAttribute('data-motivo') }) })
      .then(function (r) { return r.json(); }).then(function (j) { fim(j && (j.ok || j.erro === 'nao_achou')); }).catch(function () { fim(false); });
  });

  /* ---------- 3. página de criadores ---------- */
  var caixa = d.querySelector('[data-gp-envio]');
  // copiar link (funciona sem conta)
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-gp-copiar]');
    if (!b) return;
    var i = d.getElementById(b.getAttribute('data-gp-copiar'));
    i.select();
    var ok = function () { var t = b.textContent; b.textContent = M.copiado || '✓'; setTimeout(function () { b.textContent = t; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(i.value).then(ok, function () { try { d.execCommand('copy'); ok(); } catch (e) {} });
    else { try { d.execCommand('copy'); ok(); } catch (e) {} }
  });
  var M = {};
  try { M = JSON.parse((d.getElementById('gp-msgs') || {}).textContent || '{}'); } catch (e) {}
  if (!caixa) return;
  var C = window.LipyConta, form = caixa.querySelector('[data-gp-form]'), msg = caixa.querySelector('[data-gp-msg]');
  var entrar = caixa.querySelector('[data-gp-entrar]'), meus = caixa.querySelector('[data-gp-meus]'), lista = caixa.querySelector('[data-gp-lista]');
  var qs = new URLSearchParams(location.search), jogoQs = qs.get('jogo');
  if (jogoQs && /^[a-z0-9-]{1,40}$/.test(jogoQs)) { form.jogo.value = jogoQs; var k = d.getElementById('kit-' + jogoQs); if (k) k.open = true; }
  if (!C || !C.api) return;   // conta desligada: o kit continua funcionando, o envio fica escondido
  caixa.hidden = false;
  entrar.querySelector('button').addEventListener('click', function () { if (C.abreEntrar) C.abreEntrar(); });

  function pintaMeus(j) {
    meus.hidden = false;
    while (lista.firstChild) lista.removeChild(lista.firstChild);
    if (!j.envios || !j.envios.length) { var v = d.createElement('li'); v.textContent = M.nenhum || ''; lista.appendChild(v); }
    (j.envios || []).forEach(function (e) {
      var li = d.createElement('li'), t = d.createElement('span'), s = d.createElement('b');
      t.textContent = (e.titulo || 'youtu.be/' + e.video_id) + ' · ' + (e.jogo || '');
      s.textContent = M[e.estado] || e.estado; s.className = 'gpk__est gpk__est--' + e.estado;
      li.appendChild(t); li.appendChild(s);
      var x = d.createElement('button'); x.type = 'button'; x.className = 'gpk__retirar'; x.textContent = M.retirar || 'x';
      x.addEventListener('click', function () { C.rpc('gameplay_remover', { p_id: e.id }).then(carrega); });
      li.appendChild(x); lista.appendChild(li);
    });
    // link rastreável com o código da pessoa (só adulto recebe código)
    if (j.codigo && /^[A-Z0-9]{8}$/.test(j.codigo)) d.querySelectorAll('[data-gp-link]').forEach(function (i) { i.value = i.getAttribute('data-gp-link') + '&utm_content=' + j.codigo; });
  }
  function carrega() {
    if (!C.logado()) { entrar.hidden = false; form.hidden = true; meus.hidden = true; return; }
    C.rpc('gameplay_meus').then(function (j) {
      if (!j.ok) { entrar.hidden = false; form.hidden = true; if (j.erro && M[j.erro]) entrar.firstChild.textContent = M[j.erro] + ' '; return; }
      entrar.hidden = true;
      if (j.faixa !== 'maior') { form.hidden = true; meus.hidden = true; entrar.hidden = false; entrar.firstChild.textContent = M.menor; entrar.querySelector('button').hidden = true; return; }
      form.hidden = false; pintaMeus(j);
    });
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!form.termos.checked) { msg.textContent = M.termos; return; }
    if (!form.jogo.value) { msg.textContent = M.jogo; return; }
    var bt = form.querySelector('[type=submit]'); bt.disabled = true;
    C.rpc('gameplay_enviar', { p_url: form.url.value.trim(), p_jogo: form.jogo.value, p_idioma: form.idioma.value }).then(function (j) {
      bt.disabled = false;
      msg.textContent = j.ok ? M.ok : (M[j.erro] || M.rede);
      if (j.ok) { form.url.value = ''; mede('gameplay_enviado', { jogo: form.jogo.value }); carrega(); }
    });
  });
  (C.pronto || Promise.resolve()).then(carrega, carrega);
  if (C.ouve) C.ouve(carrega);
})();
