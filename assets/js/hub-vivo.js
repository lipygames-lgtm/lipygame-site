/* ==========================================================================
   LIPY HUB — SITE VIVO (16/12/2026). Carregado pelo hub.js DEPOIS do load, no tempo livre (nunca atrasa a página).
   Nada aqui mexe na tela que a pessoa já está vendo: ele prepara o PLANO da próxima página (guardado no aparelho),
   que o script do começo da vitrine (tools/vivo-cedo.js, embutido no HTML) aplica antes da 1ª pintura.
   - PERFIL DO APARELHO ('lipy-perfil', só neste navegador; nunca vai ao servidor): jogos jogados (segundos, última
     vez, fase), páginas de códigos visitadas, horário e idioma das visitas, por onde a pessoa costuma entrar. Quem
     grava: hub.js (visitas e páginas de códigos) e hub-jogar.js (tempo de jogo). Sem IP, sem cadastro.
   - Do servidor só vêm AGREGADOS públicos (public.vivo_estado, cache de 30 min, 1,5 s de prazo): interruptores, líder
     de horas por segmento, "em alta no idioma", coocorrência de jogos, prior do bandit e variações desligadas.
     Falhou ou demorou: vale a última resposta boa por até 24 h; depois disso o plano é apagado (HTML padrão).
   - RECOMENDAÇÃO: coocorrência ("quem jogou X também jogou Y") + categorias em comum (reserva quando falta dado);
     no celular, jogo só de computador ou só deitado fica para o fim.
   - BANDIT (Thompson Sampling Beta, por aparelho, com prior global vindo do banco, força 10 a 40; exploração mínima de
     5–10%): qual faixa aparece primeiro, qual banner (recomendado, líder de horas ou jogo novo) e quantos cartões por
     faixa. Recompensa: a visita virou partida de 60 s+; meio ponto a mais se a pessoa voltou em outro dia.
   - GRUPO DE CONTROLE: 10% dos aparelhos (sorteio único) sempre veem a home padrão. O resumo da visita (grupo +
     braços, sem dado pessoal) vai para public.vivo_eventos_saida; o banco desliga sozinho a variação que piorar.
   - "Personalizar para mim: ligado/desligado" (rodapé): desligar apaga o perfil, o plano e a lista de jogados.
   - Integrações: jogos guardados para jogar sem internet (hub-app.js → faixa offline) e interesses dos avisos (quem JÁ
     ligou os avisos passa a seguir os jogos que mais joga; nunca abre novo pedido de permissão).
   Servidor: servidor/site-vivo.sql. Teste: node tools/teste-site-vivo.cjs. Simulação: node tools/site-vivo-simulacao.cjs.
   ========================================================================== */
(function () {
  'use strict';
  var d = document, W = window, nav = navigator, html = d.documentElement;
  var LANG = html.getAttribute('data-lang') || 'en', API = html.getAttribute('data-api'), CHAVE = html.getAttribute('data-api-chave');
  var DADOS = html.getAttribute('data-vivo-dados'), PADRAO = (html.getAttribute('data-vivo-b') || '').split(',');   // [banner do build, banner da regra antiga]
  var T = W.HUB_TEXTOS || {};
  var t = function (k, v) { var s = T[k] || k; if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; }); return s; };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
  var json = function (arm, k, padrao) { try { var x = JSON.parse(arm.get(k) || 'null'); return x == null ? padrao : x; } catch (e) { return padrao; } };
  var celular = matchMedia('(pointer: coarse)').matches || innerWidth < 760, AP = celular ? 'celular' : 'computador';
  var V0 = W.__lipyVivo || {};   // o que o script do começo da página fez: modo (base | controle | vivo | off) e braços mostrados
  var mede = function (nome, dados) { try { if (W.umami && typeof W.umami.track === 'function') W.umami.track(nome, dados); } catch (e) {} };
  var hoje = function () { var x = new Date(); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
  var CHAVES = ['lipy-perfil', 'lipy-vivo-plano', 'lipy-vivo-guardados', 'lipy-jogados'];

  /* ---------------- interruptor "Personalizar para mim" (rodapé de todas as páginas do Hub) ---------------- */
  var desligado = function () { return ls.get('lipy-vivo-off') === '1'; };
  var aviso = d.querySelector('[data-aviso]');
  [].forEach.call(d.querySelectorAll('[data-vivo-chave]'), function (el) {
    var b = el.querySelector('[data-vivo-liga]');
    if (!b) return;
    var pinta = function () { var on = !desligado(); b.setAttribute('aria-pressed', String(on)); b.textContent = b.getAttribute(on ? 'data-on' : 'data-off') || ''; };
    pinta(); el.hidden = false;
    b.addEventListener('click', function () {
      if (desligado()) {
        ls.del('lipy-vivo-off');
        if (aviso) aviso.textContent = t('Personalização ligada. Ela usa só o que fica guardado neste aparelho.');
      } else {
        ls.set('lipy-vivo-off', '1');
        CHAVES.forEach(ls.del); ss.del('lipy-vivo-visita'); ss.del('lipy-vivo-arms');
        if (aviso) aviso.textContent = t('Personalização desligada. O que estava guardado neste aparelho foi apagado.');
        // a página volta ao padrão: tira as faixas pessoais (foi um toque da própria pessoa) e, se o banner era pessoal, recarrega
        [].forEach.call(d.querySelectorAll('[data-vivo-faixa]'), function (x) { x.remove(); });
        if (V0.b) setTimeout(function () { location.reload(); }, 600);
      }
      pinta(); mede('vivo_personalizar', { estado: desligado() ? 'desligado' : 'ligado' });
    });
  });
  if (desligado()) return;

  /* ---------------- perfil ---------------- */
  var perfil = function () { var P = json(ls, 'lipy-perfil', null); if (P && typeof P === 'object' && P.j && typeof P.j === 'object') { P.k = P.k || {}; P.b = P.b || {}; P.e = P.e || {}; return P; } return null; };
  var grava = function (P) {
    // limites: 40 jogos e 30 páginas de códigos (ficam os mais recentes)
    var corta = function (o, n) { var ks = Object.keys(o); if (ks.length > n) ks.sort(function (a, b) { return (o[b].u || 0) - (o[a].u || 0); }).slice(n).forEach(function (k) { delete o[k]; }); };
    corta(P.j, 40); corta(P.k, 30);
    ls.set('lipy-perfil', JSON.stringify(P));
  };
  // mexe no perfil lendo a versão mais nova (outra aba ou o hub-jogar.js podem ter gravado)
  var noPerfil = function (fn) { var P = perfil(); if (!P || desligado()) return null; fn(P); grava(P); return P; };

  /* ---------------- envio do resumo da visita (texto puro + chave na URL: sem pré-checagem CORS) ---------------- */
  var uuid = function () { try { return crypto.randomUUID(); } catch (e) { var x = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); return x.slice(0, 8) + '-' + x.slice(8, 12) + '-4' + x.slice(13, 16) + '-a' + x.slice(17, 20) + '-' + x.slice(20, 32); } };
  var jogador = function () { var j = ls.get('lipy-jogador'); if (!/^[0-9a-f]{16}$/.test(j || '')) { j = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); ls.set('lipy-jogador', j); } return j; };
  var MEDICAO = true;
  function envia(grupo, evs) {
    if (!evs.length || !MEDICAO || !API || !CHAVE || nav.webdriver || ls.get('lipy-interno') === '1') return;
    var corpo = JSON.stringify({ lote: { id: uuid(), ap: AP, l: LANG, g: grupo, e: evs.slice(0, 12) }, jogador: jogador() });
    var url = API + '/rest/v1/rpc/vivo_eventos_saida?apikey=' + encodeURIComponent(CHAVE);
    try { fetch(url, { method: 'POST', keepalive: true, body: corpo }).catch(function () {}); } catch (e) {}
  }
  var comBracos = function (tipo, arms) { var e = [[tipo, 'geral', '-']]; ['faixa1', 'banner', 'cartoes'].forEach(function (dm) { if (arms && arms[dm]) e.push([tipo, dm, String(arms[dm])]); }); return e; };

  /* ---------------- bandit: Thompson Sampling (Beta) por aparelho + prior global ---------------- */
  /* BANDIT:INICIO (a simulação tools/site-vivo-simulacao.cjs roda exatamente este trecho) */
  var FORCA = 10;
  function normal() { var u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function gama(k) {   // Marsaglia–Tsang
    if (k < 1) return gama(k + 1) * Math.pow(Math.random() || 1e-9, 1 / k);
    var dd = k - 1 / 3, c = 1 / Math.sqrt(9 * dd);
    for (;;) { var x, v; do { x = normal(); v = 1 + c * x; } while (v <= 0); v = v * v * v; var u = Math.random(); if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + dd * (1 - v + Math.log(v))) return dd * v; }
  }
  function beta(a, b) { var x = gama(a), y = gama(b); return x / (x + y); }
  // escolhe um braço: com probabilidade eps explora (sorteio simples); senão, o maior θ amostrado
  function escolhe(P, E, dim, bracos) {
    var desl = {}; (E.desligadas || []).forEach(function (x) { desl[x[0] + '|' + x[1]] = 1; });
    bracos = bracos.filter(function (b) { return !desl[dim + '|' + b]; });
    if (!bracos.length) return '';
    if (bracos.length === 1 || E.bandit === false) return bracos[0];
    var eps = Math.max(5, Math.min(10, +E.exploracao_pct || 8)) / 100;
    if (Math.random() < eps) return bracos[Math.floor(Math.random() * bracos.length)];
    var pr = (E.prior && E.prior[dim]) || {}, meu = (P.b && P.b[dim]) || {}, melhor = bracos[0], mv = -1;
    bracos.forEach(function (b) {
      var g = pr[b] || [0, 0], ng = (+g[0] || 0) + (+g[1] || 0), m = (1 + (+g[0] || 0)) / (2 + ng), x = meu[b] || [0, 0];
      var forca = Math.min(40, FORCA + ng / 100);   // o prior global pesa mais conforme o banco junta visitas (10 → 40)
      var th = beta(forca * m + (+x[0] || 0), forca * (1 - m) + (+x[1] || 0));
      if (th > mv) { mv = th; melhor = b; }
    });
    return melhor;
  }
  var soma = function (P, arms, i, v) { ['faixa1', 'banner', 'cartoes'].forEach(function (dm) { var b = arms && arms[dm]; if (!b) return; var D = P.b[dm] || (P.b[dm] = {}), x = D[b] || (D[b] = [0, 0]); x[i] = Math.round((x[i] + v) * 10) / 10; }); };
  /* BANDIT:FIM */

  /* ---------------- a visita de quem volta: o que viu (1 vez por visita), se jogou 60 s+ e se voltou outro dia ---------------- */
  var VIS = 'lipy-vivo-visita';
  function registraVisita() {
    var ja = json(ss, VIS, null);
    if (ja) {   // a visita já está na conta: o banner pessoal só aparece da 2ª página em diante — entra agora, 1 vez
      var bn = V0.m === 'vivo' && ja.g === 'v' && V0.arms && V0.arms.banner;
      if (bn && !ja.arms.banner) {
        ja.arms.banner = bn; ss.set(VIS, JSON.stringify(ja));
        noPerfil(function (P) { if (P.x && P.x.arms && !P.x.arms.banner) P.x.arms.banner = bn; });
        envia('v', [['v', 'banner', bn]]);
      }
      return;
    }
    if (V0.m !== 'vivo' && V0.m !== 'controle') return;
    var g = V0.m === 'controle' ? 'c' : 'v', arms = g === 'v' ? V0.arms || {} : {}, evs = comBracos('v', arms), antigo = null;
    var P = noPerfil(function (P) {
      var x = P.x; antigo = x || null;
      if (x && x.arms) { if (!x.ok) soma(P, x.arms, 1, 1); else if (x.d !== hoje()) soma(P, x.arms, 0, 0.5); }   // fecha a visita anterior
      P.x = { d: hoje(), g: g, arms: arms, ok: 0 };
    });
    if (!P) return;
    ss.set(VIS, JSON.stringify({ t: Date.now(), g: g, arms: arms, pago: 0 }));
    if (antigo && antigo.ok && antigo.d !== hoje() && antigo.g === g) evs = evs.concat(comBracos('r', antigo.arms));   // voltou em outro dia
    envia(g, evs);
    mede('vivo_visita', { modo: V0.m, faixa1: arms.faixa1 || '', banner: arms.banner || '', cartoes: arms.cartoes || '' });
  }
  function pagou() {
    var v = json(ss, VIS, null);
    if (!v || v.pago) return;
    v.pago = 1; ss.set(VIS, JSON.stringify(v));
    noPerfil(function (P) { if (P.x && !P.x.ok) { P.x.ok = 1; soma(P, v.arms, 0, 1); } });
    envia(v.g, comBracos('p', v.arms));
  }
  if (W.lipyJogou60) pagou(); else d.addEventListener('lipy:jogou60', pagou);

  /* ---------------- estado do banco e catálogo do idioma ---------------- */
  function pedeEstado(cb) {
    var c = json(ls, 'lipy-vivo-estado', null), agora = Date.now(), serve = c && c.l === LANG && c.d;
    if (serve && agora - c.t < 30 * 60e3) return cb(c.d);
    var velho = serve && agora - c.t < 864e5 ? c.d : null;   // sem resposta nova: a última boa vale por 24 h
    if (!API || !CHAVE || !W.fetch || nav.onLine === false) return cb(velho);
    var pronto = false, ctl = W.AbortController ? new AbortController() : null;
    var fim = function (D) { if (pronto) return; pronto = true; clearTimeout(tm); if (D) ls.set('lipy-vivo-estado', JSON.stringify({ t: Date.now(), l: LANG, d: D })); cb(D || velho); };
    var tm = setTimeout(function () { if (ctl) ctl.abort(); fim(null); }, 1500);
    // o hub-banner-video.js pede o mesmo estado: quem chegar primeiro faz o pedido, o outro espera por ele (W.__lipyEstadoP)
    (W.__lipyEstadoP || (W.__lipyEstadoP = fetch(API + '/rest/v1/rpc/vivo_estado?p_idioma=' + encodeURIComponent(LANG) + '&apikey=' + encodeURIComponent(CHAVE), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && typeof j === 'object' && typeof j.ligado === 'boolean' ? j : null; }, function () { return null; })))
      .then(fim);
  }
  function pedeCat(cb) {
    var c = json(ls, 'lipy-vivo-cat', null);
    if (c && c.u === DADOS && c.d) return cb(c.d);
    if (!DADOS || !W.fetch || nav.onLine === false) return cb(null);
    fetch(DADOS).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.jogos && j.l === LANG) { ls.set('lipy-vivo-cat', JSON.stringify({ u: DADOS, d: j })); cb(j); } else cb(null);
    }, function () { cb(null); });
  }

  /* ---------------- o PLANO da próxima página ---------------- */
  var aquecidas = {};
  function planeja(P, E, C) {
    if (!E || E.ligado !== true || !C) { ls.del('lipy-vivo-plano'); return null; }
    MEDICAO = E.medicao !== false;
    var J = C.jogos, COD = C.codigos || {};
    var joga = function (s) { return !!(J[s] && J[s].w); };
    var serve = function (s) { var g = J[s]; return g && g.w && !(celular && (g.pc || g.o === 'paisagem')) ? 1 : 0; };   // celular: funciona bem em pé / no toque
    var tempo = function (s) { return (P.j[s] && +P.j[s].s) || 0; };
    var cartao = function (s) { var c = J[s].c; return [s, c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7]]; };
    var bn = function (s) { var g = J[s], c = g.c, b = g.b; return [s, c[0], c[1], c[2], g.x, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], c[6], c[7], g.nv ? 1 : 0]; };
    var primeiroOsQueServem = function (l) { return l.filter(serve).concat(l.filter(function (s) { return !serve(s); })); };
    if (!P.g) P.g = Math.random() * 100 < (E.controle_pct == null ? 10 : +E.controle_pct) ? 'c' : 'v';   // sorteio ÚNICO do grupo
    var jogados = Object.keys(P.j).filter(function (s) { return J[s]; }).sort(function (a, b) { return (P.j[b].u || 0) - (P.j[a].u || 0); });
    // cartões do "Continue jogando" no idioma desta página (quem jogou em outro idioma vê os jogos dela aqui também)
    jogados.forEach(function (s) { P.j[s].c = J[s].c; P.j[s].l = LANG; });

    // líder de horas do segmento mais específico que existir (ou o fixado à mão; destaque desligado = regra antiga)
    var segs = E.segs || {};
    var lid = E.destaque_ligado === false ? PADRAO[1] : (E.fixo || segs['l:' + LANG + '|a:' + AP] || segs['l:' + LANG] || segs['a:' + AP] || segs.global || PADRAO[0]);
    if (!joga(lid)) lid = joga(PADRAO[0]) ? PADRAO[0] : '';

    var plano = { v: 1, l: LANG, t: Date.now(), p: 0, arms: {}, bs: {}, f: [], ks: [], lid: lid, pb: PADRAO[0] };
    if (lid) plano.bs.destaque = bn(lid);
    if (E.pessoal !== false) {
      plano.p = 1;
      // recomendação: coocorrência + categorias em comum, pesadas pelo quanto ela jogou cada jogo
      var co = E.co || {}, pontos = {};
      jogados.forEach(function (p, i) {
        var w = Math.min(1, 0.3 + tempo(p) / 600) * (i < 3 ? 1 : 0.5), lista = co[p] || [], kp = J[p].k || [];
        Object.keys(J).forEach(function (s) {
          if (s === p || !joga(s)) return;
          var ix = lista.indexOf(s), x = ix >= 0 ? 2 * (8 - Math.min(ix, 7)) / 8 : 0;
          if (kp.length) x += (J[s].k || []).filter(function (c) { return kp.indexOf(c) >= 0; }).length / kp.length;
          if (x) pontos[s] = (pontos[s] || 0) + w * x;
        });
      });
      (E.alta || []).forEach(function (s) { if (pontos[s]) pontos[s] += 0.3; });
      if (lid && pontos[lid]) pontos[lid] += 0.3;
      var porPontos = function (a, b) { return (pontos[b] || 0) - (pontos[a] || 0) || (J[b].d > J[a].d ? 1 : J[b].d < J[a].d ? -1 : a < b ? -1 : 1); };
      var recos = primeiroOsQueServem(Object.keys(pontos).filter(function (s) { return !P.j[s]; }).sort(porPontos));   // só o que ela nunca abriu

      // faixas, na ordem padrão (o bandit escolhe qual sobe para o 1º lugar)
      if (jogados.length) plano.f.push({ id: 'continue' });
      plano.f.push({ id: 'novidades' });
      var X = jogados.slice(0, 3).filter(function (s) { return tempo(s) >= 60 && joga(s); }).sort(function (a, b) { return tempo(b) - tempo(a); })[0];
      if (X) {
        var kx = J[X].k || [];
        var pq = (co[X] || []).filter(joga).concat(Object.keys(J).filter(function (s) { return joga(s) && (J[s].k || []).some(function (c) { return kx.indexOf(c) >= 0; }); }).sort(porPontos));
        pq = primeiroOsQueServem(pq.filter(function (s, i) { return s !== X && pq.indexOf(s) === i && tempo(s) < 120; }));   // sem repetir o que ela já joga muito
        if (pq.length >= 3) plano.f.push({ id: 'porque', t: t('Porque você jogou {jogo}', { jogo: J[X].c[1] }), c: pq.slice(0, 8).map(cartao) });
      }
      var alta = primeiroOsQueServem((E.alta || []).filter(joga));
      if (alta.length >= 3) plano.f.push({ id: 'alta', t: t('Em alta no seu idioma'), c: alta.slice(0, 8).map(cartao) });
      // códigos: as páginas que ELA visitou (e os jogos cujos avisos de códigos ela ligou) na frente
      var ks = Object.keys(P.k).filter(function (s) { return COD[s]; }).sort(function (a, b) { return (P.k[b].n || 0) - (P.k[a].n || 0) || (P.k[b].u || 0) - (P.k[a].u || 0); });
      json(ls, 'lipy-avisos', []).forEach(function (x) { var p = String(x).split(':'); if (p[1] === 'codigos' && COD[p[0]] && ks.indexOf(p[0]) < 0) ks.push(p[0]); });
      plano.ks = ks;
      var vemPorCodigos = ks.length > 0 && (+P.e.c || 0) > (+P.e.j || 0);
      if (ks.length) {
        var fc = { id: 'codigos', t: t('Códigos conferidos'), c: ks.concat(Object.keys(COD).filter(function (s) { return ks.indexOf(s) < 0; })).slice(0, 8).map(function (s) { var c = COD[s]; return [s, c[0], c[1], t('Códigos'), c[2], 256, 256, c[3], c[4], 1]; }) };
        if (vemPorCodigos) plano.f.unshift(fc); else plano.f.push(fc);
      }
      // banner pessoal: o melhor jogo que ela AINDA NÃO jogou (recomendação), o líder de horas ou o lançamento mais novo
      var rc = recos.filter(serve)[0];
      if (rc && rc !== lid) plano.bs.reco = bn(rc);
      var nv = Object.keys(J).filter(function (s) { return serve(s) && !P.j[s] && J[s].d && Date.now() - Date.parse(J[s].d + 'T12:00:00Z') < 30 * 864e5; }).sort(function (a, b) { return J[b].d > J[a].d ? 1 : -1; })[0];
      if (nv && nv !== lid && nv !== rc) plano.bs.novo = bn(nv);
      // braços da PRÓXIMA visita
      var c1 = vemPorCodigos ? ['codigos'] : plano.f.map(function (x) { return x.id; }).filter(function (id) { return id !== 'codigos'; });
      plano.arms = { faixa1: escolhe(P, E, 'faixa1', c1) || (c1[0] || ''), banner: escolhe(P, E, 'banner', ['destaque', 'reco', 'novo'].filter(function (b) { return plano.bs[b]; })), cartoes: escolhe(P, E, 'cartoes', ['6', '4', '8']) || '6' };
    }
    ls.set('lipy-vivo-plano', JSON.stringify(plano));
    grava(P);
    // baixa já a imagem do banner das próximas páginas e avisa o script do começo ('lipy-vivo-img', só desta aba) quando
    // ela estiver no cache: o banner só é trocado com a imagem pronta (na 1ª página da visita fica o do HTML)
    try {
      var sess = json(ss, 'lipy-vivo-arms', null), quais = P.g === 'c' ? [] : [sess && sess.banner, 'destaque'].filter(function (kk, i, l) { return kk && plano.bs[kk] && l.indexOf(kk) === i; });   // só o banner DESTA visita
      if (nav.onLine !== false && !(nav.connection && nav.connection.saveData)) quais.forEach(function (kk) {
        var b = plano.bs[kk], u = innerWidth <= 640 && b[8] ? b[8] : b[5];   // a mesma escolha do srcset do banner
        if (b[0] === PADRAO[0] || aquecidas[u]) return;
        aquecidas[u] = 1; var im = new Image(); im.decoding = 'async';
        im.onload = function () { var l = json(ss, 'lipy-vivo-img', []); if (l.indexOf(u) < 0) { l.push(u); ss.set('lipy-vivo-img', JSON.stringify(l.slice(-8))); } };
        im.src = u;
      });
    } catch (e) {}
    return plano;
  }

  /* ---------------- sem internet: espelho dos jogos guardados pelo hub-app.js (IndexedDB lipy-app → kv.jogos) ---------------- */
  function espelhaGuardados(C) {
    if (!W.indexedDB || !C) return;
    try {
      var r = indexedDB.open('lipy-app', 1);
      // o mesmo esquema do hub-app.js (se este arquivo abrir o banco primeiro, ele nasce certo)
      r.onupgradeneeded = function () { var b = r.result; if (!b.objectStoreNames.contains('fila')) b.createObjectStore('fila', { keyPath: 'k' }); if (!b.objectStoreNames.contains('kv')) b.createObjectStore('kv'); };
      r.onsuccess = function () {
        var b = r.result;
        try {
          var q = b.transaction('kv', 'readonly').objectStore('kv').get('jogos');
          q.onsuccess = function () {
            var j = q.result || {}, cs = Object.keys(j).filter(function (s) { return j[s] && j[s].p && C.jogos[s]; }).sort(function (a, c) { return (j[c].usado || 0) - (j[a].usado || 0); })
              .map(function (s) { var c = C.jogos[s].c; return [s, j[s].p, c[1], c[2], c[3], c[4], c[5], c[6], c[7]]; });
            ls.set('lipy-vivo-guardados', JSON.stringify(cs.slice(0, 12)));
            b.close();
          };
          q.onerror = function () { b.close(); };
        } catch (e) { b.close(); }
      };
    } catch (e) {}
  }

  /* ---------------- avisos: quem JÁ ligou os avisos passa a seguir o que mais joga (sem novo pedido de permissão) ---------------- */
  function interesses(P, C) {
    try {
      if (!('Notification' in W) || Notification.permission !== 'granted' || !('serviceWorker' in nav) || !API || !CHAVE || nav.webdriver) return;
      var lista = json(ls, 'lipy-avisos', []), nao = json(ls, 'lipy-avisos-nao', []), feitos = P.pi || [];
      if (!lista.length || feitos.length >= 6 || Date.now() - (P.pt || 0) < 864e5) return;   // 1 por dia, no máximo 6
      var cand = Object.keys(P.j).filter(function (s) { return C.jogos[s] && (+P.j[s].s || 0) >= 300 && (+P.j[s].p || 0) >= 2; }).map(function (s) { return [s, 'novidades', C.jogos[s].c[0]]; })
        .concat(Object.keys(P.k).filter(function (s) { return C.codigos[s] && (+P.k[s].n || 0) >= 2; }).map(function (s) { return [s, 'codigos', C.codigos[s][0]]; }))
        .filter(function (x) { var k = x[0] + ':' + x[1]; return lista.indexOf(k) < 0 && nao.indexOf(k) < 0 && feitos.indexOf(k) < 0; })[0];
      if (!cand) return;
      var b64 = function (buf) { var s = '', u = new Uint8Array(buf); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
      nav.serviceWorker.getRegistration('/').then(function (reg) { return reg && reg.pushManager ? reg.pushManager.getSubscription() : null; }).then(function (sub) {
        if (!sub) return;
        var fuso = null; try { fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) {}
        return fetch(API + '/rest/v1/rpc/push_inscrever', { method: 'POST', headers: { apikey: CHAVE, Authorization: 'Bearer ' + CHAVE, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_endpoint: sub.endpoint, p_p256dh: b64(sub.getKey('p256dh')), p_auth: b64(sub.getKey('auth')), p_jogo: cand[0], p_tipo: cand[1], p_idioma: LANG, p_pagina: cand[2], p_fuso: fuso, p_jogador: jogador() }) })
          .then(function (r) { return r.ok ? r.json() : false; }).then(function (ok) {
            if (ok !== true) return;
            var k = cand[0] + ':' + cand[1], l = json(ls, 'lipy-avisos', []); if (l.indexOf(k) < 0) { l.push(k); ls.set('lipy-avisos', JSON.stringify(l)); }
            noPerfil(function (Q) { Q.pi = (Q.pi || []).concat([k]); Q.pt = Date.now(); });
            mede('vivo_interesse', { jogo: cand[0], tipo: cand[1] });
          });
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---------------- roda: registra a visita, pede o estado e o catálogo, refaz o plano ---------------- */
  var ultimo = 0;
  function roda() {
    var P = perfil();
    if (!P || desligado()) return;
    pedeEstado(function (E) {
      pedeCat(function (C) {
        var Q = perfil();   // de novo: a visita pode ter sido registrada no meio
        if (!Q || desligado()) return;
        ultimo = Date.now();
        if (planeja(Q, E, C) && C) { espelhaGuardados(C); interesses(Q, C); }
      });
    });
  }
  registraVisita();
  roda();
  // o perfil muda enquanto ela joga: refaz o plano quando a partida chega a 60 s e ao sair da página
  d.addEventListener('lipy:jogou60', function () { setTimeout(roda, 300); });
  W.addEventListener('pagehide', function () { if (Date.now() - ultimo > 5000) { var P = perfil(), E = json(ls, 'lipy-vivo-estado', null), C = json(ls, 'lipy-vivo-cat', null); if (P && E && C && E.l === LANG && C.u === DADOS && Date.now() - E.t < 864e5) planeja(P, E.d, C.d); } });
  W.LipyVivo = { roda: roda, perfil: perfil };
})();
