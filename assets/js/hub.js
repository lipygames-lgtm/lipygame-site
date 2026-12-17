/* ==========================================================================
   LIPY HUB — comportamento (sem bibliotecas: a página abre rápido no 4G)
   busca (paleta), copiar código, abas de região, votos, "há X min", índice, aparecer ao rolar
   ========================================================================== */
(function () {
  'use strict';
  var d = document, W = window, html = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LANG = html.getAttribute('data-lang') || 'pt';
  var T = W.HUB_TEXTOS || {};
  var t = function (k, v) { var s = T[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; }); return s; };
  var guarda = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  /* medição (Umami, sem cookie; só existe se o script dele estiver na página). Mesmos nomes do GA4 depois. */
  var JOGO = html.getAttribute('data-jogo') || '';
  var mede = function (nome, dados) { try { if (W.umami && typeof W.umami.track === 'function') W.umami.track(nome, dados); } catch (e) {} };
  // termo de busca sem dado pessoal: confere o termo INTEIRO e só depois corta em 40 caracteres.
  // Com @, cara de link (barra, www, http, .com/.br…) ou 7+ algarismos no total (telefone, CPF) não vai.
  var termoLimpo = function (s) {
    s = (s || '').toLowerCase().trim();
    if (/@|https?:|www\.|\/|\.(com|net|org|br|io|gg|me|app|info|xyz)\b/.test(s) || (s.match(/\d/g) || []).length >= 7) return '[omitido]';
    return s.slice(0, 40);
  };

  /* ---------------- APP INSTALÁVEL (16/12/2026): o resto mora no hub-app.js ----------------
     O convite do navegador para instalar ("beforeinstallprompt") é guardado aqui, cedo, e só aparece quando o
     organizador de pedidos (LipyPedidos, hub-app.js) deixar. Atalho "Continue jogando" do ícone: abre o último jogo. */
  var appAberto = function () { try { return W.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
  W.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); W.__lipyBip = e; });
  W.addEventListener('appinstalled', function () { if (!W.LipyPedidos) guarda.set('lipy-app-instalou-pend', '1'); });
  if (/[?&]continuar=1/.test(location.search)) {
    try { var ult = JSON.parse(guarda.get('lipy-jogados') || '[]')[0]; if (/^[a-z0-9-]{2,40}$/.test(ult || '')) location.replace(location.pathname.replace(/\/?$/, '/') + ult + '/?origem=app'); } catch (e) {}
  }

  /* ---------------- SITE VIVO (16/12/2026): perfil do aparelho ----------------
     Fica SÓ neste navegador ('lipy-perfil'; nunca vai ao servidor): quantas visitas, quando foram a última e a
     anterior (visita nova = 30 min ou mais desde a outra), a que horas, por onde a pessoa costuma entrar (jogos ou
     códigos) e as páginas de códigos que abriu. O tempo de jogo é o hub-jogar.js que anota. Quem desligou
     "Personalizar para mim" (rodapé) não tem perfil. O resto mora no hub-vivo.js (carregado depois do load). */
  var VIVO_V = html.getAttribute('data-vivo-v');
  if (VIVO_V && guarda.get('lipy-vivo-off') !== '1') try {
    var pf = JSON.parse(guarda.get('lipy-perfil') || 'null') || { v: 1, c: Date.now(), n: 0, j: {}, k: {}, h: {}, e: {} }, agP = Date.now(), mudouP = false;
    pf.j = pf.j || {}; pf.k = pf.k || {}; pf.h = pf.h || {}; pf.e = pf.e || {};
    if (!sessionStorage.getItem('lipy-visita') && (!pf.u || agP - pf.u > 18e5)) {
      var hrP = new Date().getHours(), porCodigos = /^\/((pt|es|ar|hi|id|ja|zh)\/)?hub\/(?!(free-games|jogos-gratis|juegos-gratis|game-gratis)\/)[\w-]+\//.test(location.pathname);
      pf.a = pf.u || 0; pf.u = agP; pf.n = (pf.n || 0) + 1; pf.l = LANG;
      pf.h[hrP] = (pf.h[hrP] || 0) + 1; pf.e[porCodigos ? 'c' : 'j'] = (pf.e[porCodigos ? 'c' : 'j'] || 0) + 1; mudouP = true;
    }
    var pcod = $('[data-push="codigos"]'), jcod = pcod && pcod.getAttribute('data-jogo');
    if (/^[a-z0-9-]{2,40}$/.test(jcod || '')) {
      var kcod = pf.k[jcod] || (pf.k[jcod] = { n: 0 });
      if (!kcod.u || agP - kcod.u > 18e5) kcod.n = (kcod.n || 0) + 1;
      kcod.u = agP; mudouP = true;
    }
    if (mudouP) guarda.set('lipy-perfil', JSON.stringify(pf));
  } catch (e) { /* sem armazenamento: sem perfil */ }

  /* ---------------- origem da VISITA (04/12/2026) ----------------
     Na 1ª página da visita guarda (sessionStorage, some ao fechar a aba) de onde a pessoa veio (utm_source ou o site
     que mandou) e por qual página entrou. Quem entra por uma página de códigos vinda do Google e depois abre um
     jogo continua "google" (antes virava "organico", porque o jogo via o próprio site como origem). O hub-jogar.js
     lê isto e manda junto com a sessão do jogo. Nada pessoal: só o tipo de página e o nome curto do site de origem. */
  try {
    if (!sessionStorage.getItem('lipy-visita')) {
      var qsV = new URLSearchParams(location.search), rfV = '';
      try { rfV = d.referrer ? new URL(d.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
      var deFora = rfV && !/(^|\.)lipygame\.com$/.test(rfV);
      var p = location.pathname.replace(/^\/(pt|es|ar|hi|id|ja|zh)\//, '/'), m;
      var entrada = p === '/' ? 'raiz' : p === '/hub/' ? 'hub'
        : (m = p.match(/^\/hub\/(free-games|jogos-gratis|juegos-gratis|game-gratis)\/([\w-]+)\/?/)) ? 'jogo:' + m[2]
        : /^\/hub\/(free-games|jogos-gratis|juegos-gratis|game-gratis)\/?$/.test(p) ? 'catalogo'
        : (m = p.match(/^\/hub\/([\w-]+)\/[\w-]+\/?$/)) ? 'codigos:' + m[1]
        : (m = p.match(/^\/hub\/([\w-]+)\/?$/)) ? 'pagina:' + m[1] : 'outra';
      sessionStorage.setItem('lipy-visita', JSON.stringify({
        // 05/12: endereço inteiro (cn.bing.com, m.baidu.com, l.facebook.com) e "direto" sem referência (direto OU app que
        // não informa a origem, como Doubao/WeChat); o canal (busca, IA, social…) é classificado no banco (lipy_site.canal)
        // 16/12: aberto pelo app instalado (manifesto: ?origem=app; ou a janela do app) = 'app'
        origem: qsV.get('utm_source') || (qsV.get('origem') === 'app' || appAberto() ? 'app' : deFora ? rfV.slice(0, 40) : 'direto'), entrada: entrada.slice(0, 60) }));
    }
  } catch (e) { /* sem armazenamento: o jogo usa a regra antiga */ }

  /* ---------------- menu do celular ---------------- */
  var hh = $('.hh'), menu = $('.hh__menu');
  if (hh && menu) {
    menu.addEventListener('click', function () {
      var aberto = hh.classList.toggle('is-aberto');
      menu.setAttribute('aria-expanded', aberto);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hh.classList.contains('is-aberto')) { hh.classList.remove('is-aberto'); menu.setAttribute('aria-expanded', 'false'); menu.focus(); } });
  }

  /* ---------------- troca de idioma (details): fecha ao clicar fora ou com Esc ---------------- */
  var idm = $('[data-idioma]');
  if (idm) {
    $$('.hh__idiomas a', idm).forEach(function (a) {
      a.addEventListener('click', function () {
        var para = (a.getAttribute('hreflang') || '').slice(0, 2);
        if (para && para !== LANG) {
          mede('language_switch', { from_lang: LANG, to_lang: para, method: 'menu' });
          // trocou à mão: a faixa de idioma não aparece mais nesta visita (script do começo do <body>, tools/hub.mjs)
          try { sessionStorage.setItem('lipy-idioma-manual', '1'); } catch (e) {}
        }
      });
    });
    d.addEventListener('click', function (e) { if (idm.open && !idm.contains(e.target)) idm.open = false; });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && idm.open) { idm.open = false; $('summary', idm).focus(); } });
  }

  /* ---------------- faixa "esta página existe em …" (05/12/2026) ----------------
     Quem decide e monta é o <script> do começo do <body> (tools/hub.mjs, FAIXA_IDIOMA), antes da 1ª pintura.
     Aqui: medir que apareceu, e o fechar (some e não volta para esse idioma: localStorage lipy-faixa-idioma).
     O "aceito" vai pelo data-umami-event do próprio link (o Umami envia antes de trocar de página). */
  var faixa = $('[data-faixa-idioma]');
  if (faixa) {
    var paraF = faixa.getAttribute('data-faixa-idioma');
    var vistaF = function () { mede('idioma_sugerido', { from_lang: LANG, to_lang: paraF, pair: LANG + '→' + paraF }); };
    if (W.umami) vistaF(); else W.addEventListener('load', vistaF, { once: true });
    var fechaF = $('button', faixa);
    if (fechaF) fechaF.addEventListener('click', function () { guarda.set('lipy-faixa-idioma', paraF); faixa.remove(); });
  }

  /* ---------------- "há X min": a data exata vem no HTML; aqui vira tempo relativo ---------------- */
  // árabe com algarismos latinos, como o resto da página (códigos, horas, contagens)
  var rel = W.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat((html.lang || LANG) + (LANG === 'ar' ? '-u-nu-latn' : ''), { numeric: 'auto' }) : null;
  var relativo = function () {
    $$('[data-quando]').forEach(function (el) {
      var ms = Date.parse(el.getAttribute('data-quando'));
      if (!ms || !rel) return;
      var s = Math.round((ms - Date.now()) / 1000), a = Math.abs(s);
      el.textContent = a < 60 ? rel.format(0, 'second') : a < 3600 ? rel.format(Math.round(s / 60), 'minute') : a < 86400 ? rel.format(Math.round(s / 3600), 'hour') : rel.format(Math.round(s / 86400), 'day');
    });
  };
  relativo();
  setInterval(relativo, 60000);

  /* ---------------- copiar código ---------------- */
  var copia = function (txt) {
    if (navigator.clipboard && W.isSecureContext) return navigator.clipboard.writeText(txt);
    return new Promise(function (ok, erro) {
      var ta = d.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      try { d.execCommand('copy') ? ok() : erro(); } catch (e) { erro(e); }
      ta.remove();
    });
  };
  var aviso = $('[data-aviso]');
  $$('[data-copiar]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var cod = bt.getAttribute('data-copiar'), card = bt.closest('.cod');
      copia(cod).then(function () {
        if (card) { card.classList.remove('is-copiado'); void card.offsetWidth; card.classList.add('is-copiado'); }
        if (aviso) aviso.textContent = t('Código {c} copiado', { c: cod });
        mede('code_copy', { game: JOGO, code_status: 'active', page_lang: LANG, position: $$('[data-copiar]').indexOf(bt) + 1 });
        setTimeout(function () { if (card) card.classList.remove('is-copiado'); }, 2200);
      }, function () { if (aviso) aviso.textContent = t('Não deu para copiar. Selecione o código e copie à mão.'); });
    });
  });

  /* ---------------- abas de região ---------------- */
  $$('[data-regioes]').forEach(function (box) {
    var bts = $$('[role="tab"]', box);
    var mostra = function (i, foco) {
      bts.forEach(function (b, j) {
        var on = i === j;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        var p = d.getElementById(b.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (foco) bts[i].focus();
      guarda.set('hub:regiao', bts[i].getAttribute('data-regiao'));
    };
    bts.forEach(function (b, i) {
      b.addEventListener('click', function () { mostra(i); });
      b.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (html.dir === 'rtl') dir = -dir;
        if (dir) { e.preventDefault(); mostra((i + dir + bts.length) % bts.length, true); }
      });
    });
    // lembra a região escolhida na última visita
    var salva = guarda.get('hub:regiao'), k = bts.findIndex(function (b) { return b.getAttribute('data-regiao') === salva; });
    if (k >= 0) mostra(k);
  });

  /* ---------------- votos "funcionou?" ----------------
     O voto vai para o servidor (public.hub_votar: um por aparelho, dá para trocar ou tirar tocando de novo) e o
     aparelho lembra qual botão ficou aceso. O placar (últimos 14 dias) vem numa chamada só, depois do load.
     Sem data-api (protótipo no computador), fica só no aparelho. */
  var API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var rpc = function (fn, args) {
    if (!API || !W.fetch) return Promise.resolve(null);
    return fetch(API + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(args) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  };
  var caixas = $$('[data-votos]');
  var placar = function (box, p) {
    $('.sim b', box).textContent = p && p.sim > 0 ? p.sim : '';
    $('.nao b', box).textContent = p && p.nao > 0 ? p.nao : '';
    // muitos "não" nas últimas 48 h (conta do servidor): o código ganha um aviso, sem sumir da lista
    var card = box.closest('.cod'), suspeito = !!(p && p.estado === 'provavel_expirado') && !box.hasAttribute('data-permanente');
    if (!card) return;
    card.classList.toggle('cod--suspeito', suspeito);
    var av = $('.cod__alerta', card);
    if (suspeito && !av) { av = d.createElement('p'); av.className = 'cod__alerta'; av.setAttribute('role', 'status'); av.textContent = t('Vários jogadores disseram que este código parou de funcionar (últimas 48 h).'); card.appendChild(av); }
    else if (!suspeito && av) av.remove();
  };
  // depois de um "não funcionou": por quê? (expirou / já tinha usado / deu inválido) — ajuda a conferência a agir certo
  var pedeMotivo = function (box, id) {
    if ($('.votos__motivos', box) || box.hasAttribute('data-permanente')) return;
    var m = d.createElement('span');
    m.className = 'votos__motivos';
    m.innerHTML = '<span></span>';
    $('span', m).textContent = t('Por quê?');
    [['expirado', t('Expirou')], ['ja_usei', t('Já tinha usado')], ['invalido', t('Deu inválido')]].forEach(function (op) {
      var b = d.createElement('button');
      b.type = 'button';
      b.textContent = op[1];
      b.addEventListener('click', function () {
        m.remove();
        // só completa um "não" que já está valendo (outro voto a caminho ou trocado = ignora)
        if (box.getAttribute('aria-busy') === 'true' || guarda.get('hub:voto:' + id) !== 'nao') return;
        if (aviso) aviso.textContent = t('Obrigado! Isso ajuda a conferir mais rápido.');
        box.setAttribute('aria-busy', 'true');
        rpc('hub_votar', { p_chave: id, p_voto: 'nao', p_dispositivo: aparelho(), p_motivo: op[0] }).then(function (r) {
          box.removeAttribute('aria-busy');
          if (r && r.ok) placar(box, r);
        });
      });
      m.appendChild(b);
    });
    box.appendChild(m);
  };
  // código aleatório deste aparelho: é ele que identifica o voto (trocar de Wi-Fi para 4G não duplica nem
  // impede tirar o voto). Sem localStorage, vale enquanto a página estiver aberta.
  var meuAparelho = null;
  var aparelho = function () {
    if (meuAparelho) return meuAparelho;
    var a = guarda.get('hub:aparelho');
    if (!/^[a-z0-9]{16,40}$/.test(a || '')) {
      a = '';
      var cr = W.crypto && W.crypto.getRandomValues ? W.crypto.getRandomValues(new Uint8Array(12)) : null;
      for (var i = 0; i < 12; i++) a += ('0' + ((cr ? cr[i] : Math.floor(Math.random() * 256))).toString(16)).slice(-2);
      guarda.set('hub:aparelho', a);
    }
    return (meuAparelho = a);
  };
  caixas.forEach(function (box) {
    var id = box.getAttribute('data-votos'), sim = $('.sim', box), nao = $('.nao', box);
    var pinta = function (v) {
      sim.setAttribute('aria-pressed', v === 'sim');
      nao.setAttribute('aria-pressed', v === 'nao');
    };
    var soma = function (qual, d) { var n = $('b', qual === 'sim' ? sim : nao); var x = Math.max(0, (+n.textContent || 0) + d); n.textContent = x || ''; };
    pinta(guarda.get('hub:voto:' + id));
    [sim, nao].forEach(function (b) {
      b.addEventListener('click', function () {
        if (box.getAttribute('aria-busy') === 'true') return; // um voto de cada vez (a ordem não embaralha)
        var mm0 = $('.votos__motivos', box); if (mm0) mm0.remove(); // o "por quê?" era do voto anterior
        var v = b === sim ? 'sim' : 'nao', antes = guarda.get('hub:voto:' + id) || '';
        var novo = antes === v ? '' : v; // tocar de novo no mesmo botão tira o voto
        // na hora (otimista); a resposta do servidor corrige os números — ou desfaz tudo, se o voto não entrou
        if (antes) soma(antes, -1);
        if (novo) soma(novo, 1);
        guarda.set('hub:voto:' + id, novo);
        pinta(novo);
        if (!API) { if (aviso) aviso.textContent = novo ? t('Obrigado! Seu voto ajuda outros jogadores.') : t('Voto retirado.'); return; }
        box.setAttribute('aria-busy', 'true');
        rpc('hub_votar', { p_chave: id, p_voto: novo, p_dispositivo: aparelho() }).then(function (r) {
          box.removeAttribute('aria-busy');
          if (r && r.ok) {
            placar(box, r);
            mede('vote', { game: id.split(':')[0], vote_value: novo === 'sim' ? 'worked' : novo === 'nao' ? 'not_worked' : 'removed', page_lang: LANG });
            if (novo === 'nao') pedeMotivo(box, id);
            if (aviso) aviso.textContent = novo ? t('Obrigado! Seu voto ajuda outros jogadores.') : t('Voto retirado.');
            return;
          }
          if (novo) soma(novo, -1);
          if (antes) soma(antes, 1);
          guarda.set('hub:voto:' + id, antes);
          pinta(antes);
          if (aviso) aviso.textContent = r && r.erro === 'limite' ? t('Muitos votos seguidos. Tente de novo mais tarde.') : t('Não deu para registrar o voto agora. Tente de novo em instantes.');
        });
      });
    });
  });
  if (caixas.length && API) {
    // em lotes de 150 (o teto do servidor): o GTA San Andreas tem 340 caixas numa página só
    var buscaPlacar = function () {
      for (var ini = 0; ini < caixas.length; ini += 150) (function (lote) {
        rpc('hub_placares', { p_chaves: lote.map(function (b) { return b.getAttribute('data-votos'); }) }).then(function (m) {
          // caixa com voto a caminho fica com o número do próprio voto (a resposta dele traz o placar certo)
          if (m) lote.forEach(function (box) { if (box.getAttribute('aria-busy') !== 'true') placar(box, m[box.getAttribute('data-votos')]); });
        });
      })(caixas.slice(ini, ini + 150));
    };
    if (d.readyState === 'complete') buscaPlacar(); else W.addEventListener('load', buscaPlacar);
  }

  /* ---------------- busca: paleta de comando ---------------- */
  var paleta = $('[data-paleta]');
  if (paleta) {
    var campo = $('input', paleta), lista = $('.paleta__lista', paleta), itens = null, sel = 0, voltaFoco = null;
    var base = html.getAttribute('data-hub') || '';
    // busca sem acento e, no árabe, sem hamza/tashkeel (quase todo mundo digita أكواد como اكواد)
    var normal = function (s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
        .replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a');
    };
    var desenha = function () {
      var q = normal(campo.value.trim());
      var achados = (itens || []).filter(function (it) { return !q || normal(it.t + ' ' + (it.k || '') + ' ' + (it.s || '')).indexOf(q) >= 0; }).slice(0, 8);
      sel = Math.min(sel, Math.max(0, achados.length - 1));
      lista.textContent = '';
      if (!achados.length) { vazio(t('Nada encontrado. Tente o nome do jogo.')); return; }
      achados.forEach(function (it, i) {
        var a = d.createElement('a');
        a.href = base + it.u;
        a.setAttribute('role', 'option');
        a.setAttribute('aria-selected', i === sel);
        // montado por elementos (nada de texto virando HTML)
        var ic;
        if (it.i) { ic = d.createElement('img'); ic.src = it.i.charAt(0) === '/' ? it.i : base + it.i; ic.width = 36; ic.height = 36; ic.alt = ''; }
        else { ic = d.createElement('span'); ic.className = 'mono-ic'; ic.style.setProperty('--c1', it.c || '#2ad8ff'); ic.style.setProperty('--c2', it.c2 || '#2170ff'); ic.textContent = it.m || '·'; }
        var tx = d.createElement('span'), b = d.createElement('b'), sm = d.createElement('small');
        b.textContent = it.t; sm.textContent = it.s || '';
        tx.appendChild(b); tx.appendChild(sm);
        a.appendChild(ic); a.appendChild(tx);
        lista.appendChild(a);
      });
    };
    var vazio = function (msg) { var p = d.createElement('p'); p.className = 'paleta__vazio'; p.textContent = msg; lista.textContent = ''; lista.appendChild(p); };
    var abre = function () {
      voltaFoco = d.activeElement;
      paleta.hidden = false;
      d.body.style.overflow = 'hidden';
      campo.value = '';
      campo.focus();
      if (itens) return desenha();
      vazio(t('Carregando…'));
      fetch(base + 'busca.json').then(function (r) { return r.json(); }).then(function (j) { itens = j; desenha(); }, function () { itens = []; desenha(); });
    };
    var fecha = function () { paleta.hidden = true; d.body.style.overflow = ''; if (voltaFoco) voltaFoco.focus(); };
    $$('[data-busca]').forEach(function (b) { b.addEventListener('click', abre); });
    paleta.addEventListener('click', function (e) { if (e.target === paleta) fecha(); });
    // busca medida 1,5 s depois da última tecla (3+ caracteres, 1 vez por termo): termo sem resultado vira pauta
    var buscaMedida = {}, esperaBusca = null;
    campo.addEventListener('input', function () {
      sel = 0; desenha();
      clearTimeout(esperaBusca);
      esperaBusca = setTimeout(function () {
        var termo = termoLimpo(campo.value);
        if (termo.length < 3 || buscaMedida[termo]) return;
        buscaMedida[termo] = 1;
        mede('search', { search_term: termo, results_count: $$('[role="option"]', lista).length, page_lang: LANG });
      }, 1500);
    });
    paleta.addEventListener('keydown', function (e) {
      var opcoes = $$('[role="option"]', lista);
      if (e.key === 'Escape') { e.preventDefault(); fecha(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opcoes.length) % Math.max(1, opcoes.length);
        opcoes.forEach(function (o, i) { o.setAttribute('aria-selected', i === sel); });
        if (opcoes[sel]) opcoes[sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && opcoes[sel]) { e.preventDefault(); location.href = opcoes[sel].href; }
    });
    // "/" abre a busca de qualquer lugar (menos quando já se está digitando)
    d.addEventListener('keydown', function (e) {
      if (e.key !== '/' || !paleta.hidden) return;
      var tag = (d.activeElement && d.activeElement.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      e.preventDefault();
      abre();
    });
  }

  /* ---------------- campo de busca grande da home: digita nomes de jogos sozinho ---------------- */
  var digita = $('[data-digita]');
  if (digita && !RM) {
    var nomes = (digita.getAttribute('data-digita') || '').split('|'), n = 0, c = 0, apagando = false;
    var passo = function () {
      var alvo = nomes[n] || '';
      c += apagando ? -1 : 1;
      digita.textContent = alvo.slice(0, c);
      var espera = apagando ? 40 : 90;
      if (!apagando && c >= alvo.length) { apagando = true; espera = 1600; }
      else if (apagando && c <= 0) { apagando = false; n = (n + 1) % nomes.length; espera = 300; }
      setTimeout(passo, espera);
    };
    setTimeout(passo, 800);
  }

  /* ---------------- índice da matéria: marca a seção que está na tela ---------------- */
  var links = $$('.indice a[href^="#"]');
  if (links.length && 'IntersectionObserver' in W) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-aqui', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    links.forEach(function (a) { var s = d.getElementById(a.getAttribute('href').slice(1)); if (s) io.observe(s); });
  }

  /* ---------------- aparecer ao rolar ---------------- */
  var rv = $$('.rv');
  if (rv.length && 'IntersectionObserver' in W && !RM) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visto'); io2.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io2.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-visto'); });

  /* ---------------- anúncios: só existem com o AdSense ligado (hub/ANUNCIOS + hub/anuncios.json) ---------------- */
  // só o bloco visível (o lateral some abaixo de 1100 px; bloco escondido com largura 0 dá erro no Google)
  $$('ins.adsbygoogle').forEach(function (ins) { if (ins.offsetWidth > 0) try { (W.adsbygoogle = W.adsbygoogle || []).push({}); } catch (e) {} });

  /* ---------------- avisos no navegador (16/12/2026) ----------------
     O bloco [data-push] nasce escondido. Só carrega o hub-avisos.js (que mostra o botão) quando: o navegador
     suporta avisos (ou é iPhone sem modo instalado: mostra a dica) E a Resposta rápida aparece na tela (códigos)
     ou a pessoa já jogou nesta sessão (fichas). Nenhuma janela do navegador abre sem o toque no botão. */
  var avs = $$('[data-push]');
  if (avs.length) {
    var nav = navigator, ios = /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    var pode = 'serviceWorker' in nav && 'PushManager' in W && 'Notification' in W;
    // último alvo de avisos visto (o app instalado oferece os avisos dele no 1º acesso, pelo botão)
    try { var a0 = avs[0]; guarda.set('lipy-alvo-aviso', JSON.stringify({ jogo: a0.getAttribute('data-jogo'), tipo: a0.getAttribute('data-push'), pagina: a0.getAttribute('data-pagina'), nome: a0.getAttribute('data-nome') || '' })); } catch (e) {}
    if (pode || (ios && !nav.standalone)) {
      // 16/12: quem decide se o pedido aparece nesta visita é o organizador (LipyPedidos, no hub-app.js)
      var carregou = false, carrega = function () {
        if (carregou) return; carregou = true;
        comPedidos(function (P) {
          if (!pode) { if (P) P.pede('ios'); return; }   // iPhone fora do modo instalado: o pedido único de instalar
          if (P && !P.pede('avisos')) return;
          var s = d.createElement('script'); s.src = '/assets/js/hub-avisos.js?v=' + (html.getAttribute('data-avisos-v') || '1'); s.async = true; d.head.appendChild(s);
        });
      };
      avs.forEach(function (el) {
        if (el.getAttribute('data-push') === 'novidades') {
          if (W.lipyJogou) carrega(); else d.addEventListener('lipy:jogou', carrega);
        } else {
          var alvo = el.previousElementSibling || el.parentNode;
          if ('IntersectionObserver' in W) {
            var io3 = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io3.disconnect(); carrega(); } });
            io3.observe(alvo);
          } else carrega();
        }
      });
    }
  }

  /* ---------------- hub-app.js (app instalável, sem internet, pedidos): depois do load, no tempo livre ---------------- */
  function comPedidos(fn) {
    if (W.LipyPedidos) return fn(W.LipyPedidos);
    var feito = false, vai = function () { if (!feito) { feito = true; fn(W.LipyPedidos || null); } };
    d.addEventListener('lipy:app', vai); setTimeout(vai, 15000);
    carregaApp();
  }
  var appPedido = false;
  function carregaApp() {
    if (appPedido) return; appPedido = true;
    var s = d.createElement('script'); s.src = '/assets/js/hub-app.js?v=' + (html.getAttribute('data-app-v') || '1'); s.async = true; d.head.appendChild(s);
  }
  // SITE VIVO: o hub-vivo.js vem depois do hub-app.js, também no tempo livre (só nas páginas geradas com o site vivo)
  var vivoPedido = false;
  function carregaVivo() {
    if (vivoPedido || !VIVO_V) return; vivoPedido = true;
    var s = d.createElement('script'); s.src = '/assets/js/hub-vivo.js?v=' + VIVO_V; s.async = true; d.head.appendChild(s);
  }
  // BANNER COM VÍDEO (17/12/2026): o gameplay do banner de destaque só entra depois do load (hub-banner-video.js)
  function carregaBanner() {
    var bv = d.querySelector('.lj-heroi__video[data-bv]');
    if (!bv || bv.__pedido) return; bv.__pedido = 1;
    var s = d.createElement('script'); s.src = '/assets/js/hub-banner-video.js?v=' + bv.getAttribute('data-bv'); s.async = true; d.head.appendChild(s);
  }
  var osDois = function () { carregaApp(); carregaVivo(); carregaBanner(); };
  var ocioso = function () { if (W.requestIdleCallback) W.requestIdleCallback(osDois, { timeout: 4000 }); else setTimeout(osDois, 1500); };
  if (d.readyState === 'complete') ocioso(); else W.addEventListener('load', ocioso);

  /* ---------------- clique na fonte oficial (X, Discord, Roblox, Instagram…) ---------------- */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[target="_blank"][href^="http"]');
    if (!a) return;
    var dominio = ''; try { dominio = new URL(a.href).hostname.replace(/^www\./, ''); } catch (err) { return; }
    mede('source_click', { game: JOGO, source_domain: dominio, link_type: /play\.google|apps\.apple|store/.test(dominio) ? 'store' : 'official_source' });
  });
})();
