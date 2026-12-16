/* ==========================================================================
   LIPY HUB — avisos no navegador (Web Push), 16/12/2026
   Carregado pelo hub.js só quando o bloco [data-push] tem motivo para aparecer. Regras:
   - a janela de permissão do navegador SÓ abre no toque no botão (nunca ao abrir a página);
   - negou = o botão some e não insiste; já ligado neste jogo = "Avisos ligados · desligar";
   - 1 inscrição por aparelho; tocar em outro jogo só acrescenta o interesse (sem nova janela);
   - iPhone fora do modo instalado: só a dica "Adicionar à Tela de Início"; sem suporte: nada.
   Banco: public.push_inscrever / push_sair (servidor/avisos-push.sql). Service worker: /sw-avisos.js.
   ========================================================================== */
(function () {
  'use strict';
  var VAPID = 'BG7ZtzwvUsrpUCCvXZUrSsIet74bgoYHLcBTvfqNe0u2qhBLEa8MIVasHO-ArFRRYB3ju-lrcUoloC-kI-HC0oE';
  var d = document, W = window, nav = navigator, html = d.documentElement;
  var API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var LANG = html.getAttribute('data-lang') || 'en';
  var CHAVE_LOCAL = 'lipy-avisos';
  var pode = 'serviceWorker' in nav && 'PushManager' in W && 'Notification' in W;
  var ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);

  if (!d.getElementById('aviso-push-css')) {
    var st = d.createElement('style'); st.id = 'aviso-push-css';
    st.textContent = '.aviso-push{margin:14px 0}.aviso-push__bt{width:100%;justify-content:center;text-align:center;white-space:normal;line-height:1.3;min-height:44px}' +
      '.aviso-push p{margin:6px 0 0;font-size:.92rem;opacity:.9}.aviso-push__sair{background:none;border:0;padding:4px;color:inherit;text-decoration:underline;cursor:pointer;font:inherit}' +
      '.aviso-push__dica{padding:10px 12px;border-radius:12px;background:rgba(127,127,127,.12)}';
    d.head.appendChild(st);
  }

  var lista = function () { try { return JSON.parse(localStorage.getItem(CHAVE_LOCAL) || '[]'); } catch (e) { return []; } };
  var grava = function (l) { try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(l)); } catch (e) {} };
  var chaveDe = function (el) { return el.getAttribute('data-jogo') + ':' + el.getAttribute('data-push'); };
  var rpc = function (fn, corpo) {
    if (!API || !CHAVE) return Promise.reject(new Error('sem servidor'));
    return fetch(API + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  };
  var b64 = function (s) { var p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
  var b64url = function (buf) { var s = '', u = new Uint8Array(buf); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var jogador = function () { try { var j = localStorage.getItem('lipy-jogador'); return /^[0-9a-f]{16}$/.test(j || '') ? j : null; } catch (e) { return null; } };
  var fuso = function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { return null; } };
  var registro = function () { return nav.serviceWorker.register('/sw-avisos.js', { scope: '/' }).then(function () { return nav.serviceWorker.ready; }); };

  function mostra(el, estado) {
    var q = function (s) { return el.querySelector(s); };
    q('[data-aviso-ligar]').hidden = estado !== 'botao';
    q('[data-aviso-ok]').hidden = estado !== 'ligado';
    q('[data-aviso-ios]').hidden = estado !== 'ios';
    q('[data-aviso-erro]').hidden = estado !== 'erro';
    el.hidden = estado === 'nada';
    if (estado === 'erro') q('[data-aviso-ligar]').hidden = false;
  }

  // inscreve o aparelho no aviso {jogo, tipo, pagina}. A janela do navegador abre AQUI, no toque de quem chamou.
  // Resolve true (ligado), false (negou) ou rejeita (erro). Avisa o organizador de pedidos (hub-app.js).
  var pedidos = function (tipo, r) { try { if (W.LipyPedidos) W.LipyPedidos.resultado(tipo, r); } catch (e) {} };
  function inscreve(alvo, tipoPedido) {
    return Promise.resolve(Notification.permission === 'granted' ? 'granted' : Notification.requestPermission()).then(function (p) {
      if (p !== 'granted') { pedidos(tipoPedido, 'recusado'); return false; }
      return registro().then(function (reg) {
        return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }); });
      }).then(function (sub) {
        return rpc('push_inscrever', { p_endpoint: sub.endpoint, p_p256dh: b64url(sub.getKey('p256dh')), p_auth: b64url(sub.getKey('auth')),
          p_jogo: alvo.jogo, p_tipo: alvo.tipo, p_idioma: LANG, p_pagina: alvo.pagina, p_fuso: fuso(), p_jogador: jogador() });
      }).then(function (ok) {
        if (ok !== true) throw new Error('recusado');
        var l = lista(), k = alvo.jogo + ':' + alvo.tipo; if (l.indexOf(k) < 0) l.push(k); grava(l);
        pedidos(tipoPedido, 'aceito');
        return true;
      });
    });
  }
  W.LipyAvisos = { ligaAlvo: function (alvo, tipoPedido) { if (!pode || !alvo || !alvo.jogo) return Promise.resolve(false); return inscreve(alvo, tipoPedido || 'avisos').catch(function () { return false; }); } };

  function liga(el) {
    var bt = el.querySelector('[data-aviso-ligar]'); bt.disabled = true;
    inscreve({ jogo: el.getAttribute('data-jogo'), tipo: el.getAttribute('data-push'), pagina: el.getAttribute('data-pagina') }, 'avisos').then(function (ok) {
      if (!ok) { grava(lista().filter(function (x) { return x !== chaveDe(el); })); mostra(el, 'nada'); return; }
      mostra(el, 'ligado'); el.querySelector('[data-aviso-sair]').focus();
    }).catch(function () { mostra(el, 'erro'); }).then(function () { bt.disabled = false; });
  }

  function desliga(el) {
    var resto = lista().filter(function (x) { return x !== chaveDe(el); });
    grava(resto); mostra(el, 'botao'); el.querySelector('[data-aviso-ligar]').focus();
    // SITE VIVO: o que a pessoa desligou à mão nunca volta sozinho (o hub-vivo.js consulta esta lista)
    try { var nao = JSON.parse(localStorage.getItem('lipy-avisos-nao') || '[]'); if (nao.indexOf(chaveDe(el)) < 0) { nao.push(chaveDe(el)); localStorage.setItem('lipy-avisos-nao', JSON.stringify(nao.slice(-60))); } } catch (e) {}
    registro().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return;
      return rpc('push_sair', { p_endpoint: sub.endpoint, p_jogo: el.getAttribute('data-jogo'), p_tipo: el.getAttribute('data-push') })
        .then(function () { if (!resto.length) return sub.unsubscribe(); });
    }).catch(function () {});
  }

  [].forEach.call(d.querySelectorAll('[data-push]'), function (el) {
    if (!pode) { mostra(el, ios && !nav.standalone ? 'ios' : 'nada'); return; }
    if (Notification.permission === 'denied') { mostra(el, 'nada'); return; }
    var ligado = Notification.permission === 'granted' && lista().indexOf(chaveDe(el)) >= 0;
    mostra(el, ligado ? 'ligado' : 'botao');
    el.querySelector('[data-aviso-ligar]').addEventListener('click', function () { liga(el); });
    el.querySelector('[data-aviso-sair]').addEventListener('click', function () { desliga(el); });
  });
})();
