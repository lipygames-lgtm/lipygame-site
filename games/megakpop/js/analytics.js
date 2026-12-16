'use strict';
// ===== MEGAKPOP · inteligência de dados (catálogo, privacidade e como estender: ANALYTICS.md) =====
// Eventos em lote (fila pequena, fetch keepalive / sendBeacon ao sair, falha silenciosa) para o banco do Lipy Hub
// (public.megakpop_enviar, servidor/megakpop-analytics.sql no repo lipygames-site). NÃO coleta: apelido, aniversário,
// música favorita digitada, texto livre, IP. Só ids técnicos e contagens. O banco aceita só uma lista fechada de eventos.
//   - localhost / arquivo / navegador automatizado: NADA é coletado nem enviado (use ?mk_analytics=log para só registrar
//     em MK.hist, ou ?mk_analytics=dev para enviar marcado env=dev, que os painéis ignoram; ?mk_analytics=off desliga).
//   - respeita Do Not Track / Global Privacy Control e o aparelho marcado como "meu" no painel do Lipy (lipy-interno).
//   - sem localStorage: o código do aparelho vive só na memória daquela visita.
// Carregado por último (depois de share.js); instala "capas" em go/showResult/finishGame/Share/Music/Preventa/Dorama,
// então o código dos minigames quase não muda. Chamadas diretas que existem: MK.cq / MK.et / MK.q (ver ANALYTICS.md).
const MK = (() => {
  const API = 'https://ldpccejvvzqaocyhioju.supabase.co', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxkcGNjZWp2dnpxYW9jeWhpb2p1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyNjc2ODIsImV4cCI6MjEwNTg0MzY4Mn0.Usf-hgs3rAxIiFCQx7MKW41NZUufOqIsxtFcpbussDo';
  const QS = new URLSearchParams(location.search), FLAG = QS.get('mk_analytics') || '';
  const NAV = navigator, UA = NAV.userAgent || '';
  const LOCAL = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|10\.|192\.168\.|\[::1\]$)|\.local$/.test(location.hostname);
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const hex16 = () => { try { return Array.from(crypto.getRandomValues(new Uint8Array(8)), b => ('0' + b.toString(16)).slice(-2)).join(''); } catch (e) { let s = ''; for (let i = 0; i < 16; i++) s += Math.floor(Math.random() * 16).toString(16); return s; } };
  const uuid = () => { try { return crypto.randomUUID(); } catch (e) { const h = hex16() + hex16(); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20) + '000000000000'.slice(0, 12 - h.slice(20).length); } };
  // modo: off (nada) | log (só memória) | dev (envia env=dev) | prod (envia)
  let mode = 'prod';
  if (FLAG === 'off' || NAV.doNotTrack === '1' || NAV.globalPrivacyControl === true || lsGet('lipy-interno') === '1') mode = 'off';
  else if (FLAG === 'log') mode = 'log';
  else if (FLAG === 'dev') mode = 'dev';
  else if (LOCAL || NAV.webdriver) mode = 'off';
  const on = mode !== 'off', doSend = mode === 'prod' || mode === 'dev';

  // ---------- aparelho (o mesmo código aleatório do Hub: lipy-jogador) e sessão ----------
  let AP = lsGet('lipy-jogador');
  if (!/^[0-9a-f]{16}$/.test(AP || '')) { AP = hex16(); lsSet('lipy-jogador', AP); }
  const SID = uuid(), T0 = Date.now(), EMB = (() => { try { return parent !== window; } catch (e) { return true; } })();
  const sess = { telas: 0, ini: 0, fim: 0, ativo: 0, carga: null, ab: {}, primeiraTela: null };
  const hist = [], queue = []; let seq = 0, tokens = 80, lastTok = Date.now(), timer = null, flushed = 0, dropped = 0, retryAt = 0;
  const MAXQ = 300, BATCH = 40, BYTES = 14000;

  // ---------- limpeza dos campos (o banco limpa de novo: defesa em profundidade) ----------
  const tx = (v, n = 40) => v == null ? undefined : (String(v).replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, n) || undefined);
  const num = v => (typeof v === 'number' && isFinite(v)) ? Math.max(-1, Math.min(1e8, Math.round(v))) : undefined;
  const slug = v => tx(String(v == null ? '' : v).replace(/[\s/]+/g, '_'), 40);

  // ---------- origem: utm do link, senão o site de onde veio, senão direto ----------
  function origem() {
    let o = QS.get('utm_source'), host = '';
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { }
    if (!o && EMB) { try { const v = JSON.parse(sessionStorage.getItem('lipy-visita') || 'null'); if (v && v.origem) o = v.origem; } catch (e) { } }
    if (!o && host && host !== location.hostname) o = host;
    return { o: tx(o || 'direto'), c: tx(QS.get('utm_campaign'), 60), k: tx(QS.get('utm_content'), 60), m: tx(QS.get('utm_medium'), 24) };
  }
  const ORI = origem();
  const NAVEG = /Instagram/i.test(UA) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(UA) ? 'facebook' : /musical_ly|TikTok|BytedanceWebview/i.test(UA) ? 'tiktok' : /SamsungBrowser/i.test(UA) ? 'samsung' : /CriOS|Chrome/i.test(UA) ? 'chrome' : /Safari/i.test(UA) ? 'safari' : /Firefox|FxiOS/i.test(UA) ? 'firefox' : 'outro';
  const TIPO = (matchMedia('(pointer: coarse)').matches || innerWidth < 760) ? 'celular' : 'computador';

  // ---------- teste A/B (atribuição determinística por aparelho; só ordem e rótulo, nada de lógica) ----------
  const AB = { hub_ordem: 1, hub_badge: 1 };   // 1 = ligado; 0 = todos veem a versão A. ?mk_ab=A / ?mk_ab=B força (testes)
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  function variant(exp) {
    const f = QS.get('mk_ab'); if (f === 'A' || f === 'B') return f;
    return AB[exp] ? (fnv(AP + ':' + exp) % 2 ? 'B' : 'A') : 'A';
  }
  const abStr = () => Object.keys(sess.ab).map(k => k + ':' + sess.ab[k]).join('.');   // 'hub_ordem:B.hub_badge:A' (só [A-Za-z0-9_.:-], o banco limpa o resto)

  // ---------- fila e envio ----------
  function ev(name, f) {
    if (!on) return;
    f = f || {};
    const now = Date.now(); tokens = Math.min(80, tokens + (now - lastTok) / 1000); lastTok = now;   // limite local: 1 evento/s em média, rajada de 80
    if (tokens < 1) { dropped++; return; } tokens--;
    const e = { q: ++seq, ev: name, t: now };
    ['j', 'a', 'b'].forEach(k => { const v = f[k] == null ? undefined : tx(f[k]); if (v !== undefined) e[k] = v; });
    ['r', 'n1', 'n2', 'n3', 'n4', 'n5'].forEach(k => { const v = num(f[k]); if (v !== undefined) e[k] = v; });
    if (mode !== 'prod') { hist.push(e); if (hist.length > 600) hist.shift(); }
    if (!doSend) return;
    queue.push(e); if (queue.length > MAXQ) { queue.shift(); dropped++; }
    if (queue.length >= 30) flush(false); else if (!timer) timer = setTimeout(() => { timer = null; flush(false); }, flushed ? 6000 : 3500);
  }
  function meta() {
    const lang = (typeof I18N !== 'undefined' && I18N.lang) || document.documentElement.lang || 'en';
    const m = { id: SID, ap: AP, idioma: lang, tipo: TIPO, origem: ORI.o, campanha: ORI.c, criativo: ORI.k, env: mode === 'dev' ? 'dev' : 'prod', emb: EMB, leve: typeof LITE !== 'undefined' && !!LITE, nav: NAVEG };
    if (sess.carga != null) m.carga = sess.carga;
    const ab = abStr(); if (ab) m.ab = ab;
    return m;
  }
  function pack(final) {
    // um lote de até 40 eventos / ~14 KB; d = ms atrás (o servidor não confia no relógio do aparelho)
    const now = Date.now(), m = meta(), e = [], used = []; let size = JSON.stringify(m).length + 40;
    while (queue.length && e.length < BATCH) {
      const x = queue[0], o = Object.assign({}, x, { d: Math.max(0, now - x.t) }); delete o.t; delete o._n;
      const l = JSON.stringify(o).length + 1; if (e.length && size + l > BYTES) break;
      size += l; e.push(o); used.push(queue.shift());
    }
    return e.length ? { p: { s: m, e }, used } : null;
  }
  function flush(final) {
    if (!doSend || !queue.length) return;
    if (!final && Date.now() < retryAt) { if (!timer) timer = setTimeout(() => { timer = null; flush(false); }, retryAt - Date.now() + 50); return; }
    while (queue.length) {
      const k = pack(final); if (!k) break;
      flushed++;
      if (final) { beacon(k.p); continue; }
      post(k.p, k.used);
      if (queue.length) { if (!timer) timer = setTimeout(() => { timer = null; flush(false); }, 400); break; }
    }
  }
  function beacon(p) {   // saída: texto puro, chave na URL = pedido "simples" sem pré-checagem CORS (igual a jogo_sessao_saida)
    const url = API + '/rest/v1/rpc/megakpop_enviar_saida?apikey=' + encodeURIComponent(KEY), body = JSON.stringify(p);
    try { if (NAV.sendBeacon && NAV.sendBeacon(url, body)) return; } catch (e) { }
    try { fetch(url, { method: 'POST', keepalive: true, body }).catch(() => { }); } catch (e) { }
  }
  function post(p, src) {
    const retry = () => {   // 3 tentativas com espera crescente; depois descarta (falha silenciosa)
      const back = src.filter(x => (x._n = (x._n || 0) + 1) <= 3);
      if (!back.length) return;
      queue.unshift(...back); retryAt = Date.now() + 12000 * Math.max(...back.map(x => x._n));
      if (!timer) timer = setTimeout(() => { timer = null; flush(false); }, retryAt - Date.now() + 50);
    };
    try {
      fetch(API + '/rest/v1/rpc/megakpop_enviar', { method: 'POST', keepalive: true, headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p }) })
        .then(r => { if (!r.ok && (r.status >= 500 || r.status === 429)) retry(); }).catch(retry);
    } catch (e) { retry(); }
  }

  // ---------- minigames: partida (run) ----------
  const G = { r: 0, run: null, n: {} };
  const secs = run => Math.max(0, Math.round((Date.now() - run.t0) / 1000));
  const modoDe = id => { const s = typeof Share !== 'undefined' ? Share.run : null; return s && s.jogo === id ? (s.weekly ? 'semana' : s.duel ? 'duelo' : 'normal') : 'normal'; };
  function gStart(id, o) {
    o = o || {};
    if (G.run && !G.run.ended) gAband('outro');
    G.run = { id, r: ++G.r, t0: Date.now(), modo: o.modo || modoDe(id), et: 0, tot: 0, ended: false, ab: false, ok: 0, n: 0, cq: null, qt: Date.now(), defer: false };
    G.n[id] = (G.n[id] || 0) + 1; sess.ini++;
    ev('j_ini', { j: id, r: G.run.r, a: G.run.modo, b: o.b, n1: G.n[id] });
    return G.run;
  }
  function et(id, i, total) {
    const run = G.run; if (!run || run.ended || run.id !== id) return;
    run.et = Math.max(run.et, i); if (total) run.tot = total; run.qt = Date.now();
    ev('j_et', { j: id, r: run.r, n1: i, n2: run.tot });
  }
  function cq(id, qid, i, total, ans) {   // pergunta atual na tela (para saber o id quando o clique acontece)
    const run = G.run; if (!run || run.ended || run.id !== id) return;
    run.cq = { id: slug(qid), ans, t: Date.now(), done: false };
    if (i) et(id, i, total);
  }
  function q(id, f) {
    const run = G.run; if (!run || run.id !== id) return;
    ev('j_q', Object.assign({ j: id, r: run.r }, f));
    if (f && f.n1 === 1) run.ok++;
    run.n++;
  }
  function gEnd(o) {
    const run = G.run; if (!run || run.ended) return; o = o || {};
    run.ended = true; sess.fim++;
    const score = o.score != null ? o.score : undefined;
    ev('j_fim', { j: run.id, r: run.r, a: run.modo, b: o.result || (o.win ? 'win' : 'lose'), n1: score, n2: o.max, n3: secs(run), n4: o.acertos != null ? o.acertos : run.ok, n5: o.dicas });
    try {   // duelo: compara com a pontuação do amigo (o link traz p=)
      const ch = typeof Share !== 'undefined' ? Share.ch : null;
      if (run.modo === 'duelo' && ch && ch.jogo === run.id && ch.p != null && typeof score === 'number')
        ev('duelo_fim', { j: run.id, a: score > ch.p ? 'venceu' : score < ch.p ? 'perdeu' : 'empate', n1: score, n2: ch.p });
    } catch (e) { }
  }
  function gAband(how) {
    const run = G.run; if (!run || run.ended || (how === 'oculto' && run.ab)) return;
    run.ab = true; if (how !== 'oculto' && how !== 'fechou') run.ended = true;
    ev('j_aband', { j: run.id, r: run.r, a: run.modo, b: how, n1: run.et, n2: run.tot, n3: secs(run), n4: run.ok });
  }

  // clique numa resposta: descobre acerto/erro depois que o próprio jogo marcou o botão (classe .ok) — sem editar cada minigame
  document.addEventListener('click', e => {
    try {
      const run = G.run; if (!on || !run || run.ended) return;
      let btn = null;
      if (run.id === 'quiz' || run.id === 'guess') btn = e.target.closest('.opt');
      else if (run.id === 'who') btn = e.target.closest('#mm .tile');
      else if (run.id === 'megamatch') btn = e.target.closest('.g2opt');
      else return;
      if (!btn) return;
      const box = btn.closest('.gbody');
      if (box && box.dataset.lock) return;                       // 2º clique durante a pausa: o jogo ignora, nós também
      if (run.id === 'megamatch') {
        const cur = typeof G2 !== 'undefined' && G2.cur, pr = btn.closest('.g2q') && btn.closest('.g2q').querySelector('[role=progressbar]');
        const i = pr ? +pr.getAttribute('aria-valuenow') : -1, qq = cur && cur.qs && cur.qs[i];
        if (qq) { q('megamatch', { a: qq.id, n1: -1, n2: +btn.dataset.k, n3: Date.now() - run.qt }); if (i + 2 <= cur.qs.length) et('megamatch', i + 2, cur.qs.length); }
        return;
      }
      const c = run.cq; if (!c || c.done) return; c.done = true;
      setTimeout(() => {
        const ok = run.id === 'who' ? btn.dataset.m === c.ans : btn.classList.contains('ok');
        q(run.id, { a: c.id, n1: ok ? 1 : 0, n2: 1, n3: Date.now() - c.t });
      }, 0);
    } catch (x) { }
  }, true);

  // ---------- dorama ----------
  let D = null;
  const dorKind = (c, k) => { const es = c.escolhas || [], mx = Math.max.apply(null, es.map(x => x.amizade || 0)), v = (es[k] && es[k].amizade) || 0; return v <= 0 ? (mx > 0 ? 0 : 1) : (v >= mx ? 2 : 1); };
  function dorScene(P, sid, first) {
    if (!on) return;
    const c = P.byId && P.byId[sid]; if (!c) return;
    if (first || !D || D.ended) {
      if (D && !D.ended) dorLeave();
      D = { r: ++G.r, ep: slug(typeof Dorama !== 'undefined' ? Dorama.ep : ''), t0: Date.now(), idx: 0, n: 0, esc: 0, last: null, ended: false };
      ev('dor_ini', { r: D.r, a: D.ep });
    }
    if (D.last && D.last.escolhas) {
      const k = D.last.escolhas.findIndex(x => x.vai_para === sid);
      if (k >= 0) { D.esc++; ev('dor_esc', { r: D.r, a: D.ep, b: D.last.id, n1: k, n2: dorKind(D.last, k) }); }
    }
    const idx = (P.order || []).indexOf(sid) + 1, total = (P.order || []).length;
    D.idx = Math.max(D.idx, idx); D.total = total; D.last = c; D.n++;
    ev('dor_cena', { r: D.r, a: D.ep, b: sid, n1: idx, n2: total });
    if (c.final) { D.ended = true; ev('dor_fim', { r: D.r, a: D.ep, b: c.final.tipo, n1: Math.round((Date.now() - D.t0) / 1000), n2: D.n, n3: D.esc }); }
  }
  function dorLeave(hid) {
    if (!D || D.ended || (hid && D.hid)) return; if (hid) D.hid = true; else D.ended = true;
    ev('dor_sai', { r: D.r, a: D.ep, b: D.last && D.last.id, n1: D.idx, n2: D.total, n3: Math.round((Date.now() - D.t0) / 1000) });
  }

  // ---------- música: o que toca, o que pula, quanto se ouve ----------
  const L = { idx: -1, sec: 0, announced: -1, origin: 'inicio', dur: 0 };
  const trId = i => { try { return Music.TR[i].id; } catch (e) { return undefined; } };
  function musFlush(why, keep) {   // keep: só entregou o que já ouviu (aba escondida), a faixa segue "anunciada"
    if (L.idx >= 0 && L.sec > 0) ev('mus_ouvido', { a: trId(L.idx), b: why, n1: L.sec, n2: L.dur });
    L.sec = 0; if (!keep) L.announced = -1;
  }
  function musTick() {
    try {
      if (typeof Music === 'undefined' || !Music.au || document.hidden) return;
      const playing = Music.isPlaying() && !Music.au.paused && !Music.au.ended;
      if (!playing) return;
      if (L.idx !== Music.st.idx) { L.idx = Music.st.idx; L.sec = 0; L.announced = -1; }
      if (L.announced !== L.idx) { L.announced = L.idx; ev('mus_toca', { a: trId(L.idx), b: L.origin, n1: L.idx + 1 }); L.origin = 'auto'; }
      L.sec++; L.dur = Math.round(Music.au.duration) || L.dur;
    } catch (e) { }
  }

  // ---------- erros e carga ----------
  const errSeen = new Set(); let early = (window.__mkerr || []).slice(0, 5);
  function erro(tipo, msg, linha) {
    if (!on) return;
    const k = tipo + '|' + msg; if (errSeen.has(k) || errSeen.size >= 10) return; errSeen.add(k);
    ev('erro', { a: tipo, b: slug(String(msg).slice(0, 60)), n1: linha });
  }
  addEventListener('error', e => {
    if (e.target && e.target !== window && e.target.tagName) {   // erro de recurso (script/css/áudio) do próprio site; imagens de arte têm reserva e são ignoradas
      const t = e.target; if (/^(SCRIPT|LINK|AUDIO|SOURCE)$/.test(t.tagName)) { const u = t.src || t.href || ''; if (u.indexOf(location.origin) === 0) erro('recurso', u.slice(location.origin.length).replace(/\?.*/, '')); }
      return;
    }
    erro('js', e.message || 'erro', e.lineno);
  }, true);
  addEventListener('unhandledrejection', e => { const r = e.reason; erro('promise', (r && (r.message || r.name)) || String(r || 'rejeicao')); });

  // ---------- ciclo de vida ----------
  setInterval(() => { if (!document.hidden) sess.ativo++; musTick(); }, 1000);
  let ended = false;
  function fimSessao() { if (ended) return; ended = true; ev('fim_sessao', { n1: sess.ativo, n2: sess.telas, n3: sess.ini, n4: sess.fim }); }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { ended = false; return; }
    gAband('oculto'); dorLeave(true); musFlush('sai', true); fimSessao(); flush(true);
  });
  addEventListener('pagehide', () => { gAband('fechou'); dorLeave(true); musFlush('sai', true); fimSessao(); flush(true); });
  // o Hub pode dizer qual é o código do aparelho dele (mensagem {lipy:'jogador', id}); só vale antes do 1º envio
  addEventListener('message', e => { try { if (e.source === parent && e.data && e.data.lipy === 'jogador' && /^[0-9a-f]{16}$/.test(e.data.id || '') && !flushed) AP = e.data.id; } catch (x) { } });

  // ---------- instalação das capas (chamada no fim deste arquivo, antes do boot do jogo) ----------
  function install() {
    if (!on) return;
    const PLAIN = ['guess', 'who', 'chant', 'setlist', 'memory', 'booth'];
    // roteador
    const og = go;
    go = async function (name, arg) {
      try { if (G.run && !G.run.ended && name !== G.run.id) gAband('menu'); } catch (e) { }
      const r = await og.apply(this, arguments);
      try { onScreen(name); } catch (e) { }
      return r;
    };
    // início dos minigames "simples" (a tela já é a partida) e do quiz (no clique da categoria)
    const ogs = gameShell;
    gameShell = function (el, id, x) { const b = ogs.apply(this, arguments); try { if (PLAIN.includes(id)) gStart(id); } catch (e) { } return b; };
    const oqr = quizRound;
    quizRound = function (box, o) {
      try { const f = o.qs[0] && o.qs[0].qid; gStart('quiz', { b: f ? f.split(':').slice(0, 2).join(':') : undefined }); G.run.tot = o.qs.length; } catch (e) { }
      const orender = o.render;
      return oqr.call(this, box, Object.assign({}, o, { render: (qq, i) => { try { cq('quiz', qq.qid, i + 1, o.qs.length); } catch (e) { } return orender ? orender(qq, i) : ''; } }));
    };
    // resultado e fim
    const osr = showResult;
    showResult = function (el, o) { try { gEnd({ score: o.score, max: o.max, win: o.win }); } catch (e) { } return osr.apply(this, arguments); };
    const ofg = finishGame;
    finishGame = function (win, stars, best) { try { if (G.run && !G.run.ended && !G.run.defer) gEnd({ win }); } catch (e) { } return ofg.apply(this, arguments); };
    // MegaMatch e Adivinhe: a partida começa no botão "Começar", não ao abrir a tela
    const mm = Screens.megamatch, oMmRun = mm.run, oMmRes = mm.result;
    mm.run = function () { try { gStart('megamatch'); const r = oMmRun.apply(this, arguments); const c = typeof G2 !== 'undefined' && G2.cur; if (c && c.qs) et('megamatch', 1, c.qs.length); return r; } catch (e) { return oMmRun.apply(this, arguments); } };
    mm.result = function () { if (G.run) G.run.defer = true; const r = oMmRes.apply(this, arguments); try { const c = G2.cur; const top = c && c.res && c.res[0]; gEnd({ score: top && top.pct, max: 100, result: top && top.id, win: true }); } catch (e) { } return r; };
    const ad = Screens.adivinhe, oAdRun = ad.run, oAdRes = ad.result;
    ad.run = function () {
      gStart('adivinhe'); const r = oAdRun.apply(this, arguments);
      try {
        const c = G2.cur, st = c && c.st; if (!st) return r;
        G.run.tot = c.plan.length; et('adivinhe', 1, c.plan.length);
        st.log.push = function (x) {   // cada rodada termina aqui: qual membro, quantas dicas, se acertou
          const n = Array.prototype.push.call(this, x), R = c.round, h = R && R.hints && R.hints[Math.max(0, x.hints - 1)];
          try { q('adivinhe', { a: x.m, b: h && h.id, n1: x.ok ? 1 : 0, n2: x.hints }); et('adivinhe', Math.min(n + 1, c.plan.length), c.plan.length); } catch (e) { }
          return n;
        };
      } catch (e) { }
      return r;
    };
    ad.result = function () {
      if (G.run) G.run.defer = true; const r = oAdRes.apply(this, arguments);
      try { const c = G2.cur, st = c && c.st; gEnd({ score: st.score, win: st.score >= 250, acertos: st.right, dicas: st.log.reduce((s, x) => s + (x.hints || 0), 0) }); } catch (e) { }
      return r;
    };
    // dorama
    const P = Screens.play, oShow = P.show, oLeave = P.leave;
    P.show = function (el, sid, first) { try { dorScene(this, sid, first); } catch (e) { } return oShow.apply(this, arguments); };
    P.leave = function () { try { dorLeave(); } catch (e) { } return oLeave.apply(this, arguments); };
    const opl = Dorama.pickLine;
    Dorama.pickLine = function (m, grupo) { try { if (D && !D.ended && /^ociosa/.test(grupo || '')) ev('dor_ocioso', { r: D.r, a: D.ep, b: D.last && D.last.id, n1: grupo === 'ociosa2' ? 2 : 1 }); } catch (e) { } return opl.apply(this, arguments); };
    // compartilhar e duelo
    if (typeof Share !== 'undefined') {
      const oAct = Share.act, oBlock = Share.block, oCard = Share.card, oAcc = Share.accept;
      Share.act = function (kind, o) {
        try {
          let canal = 'copiar';
          if (kind === 'challenge') canal = NAV.share ? 'desafio' : 'desafio_copia';
          else if (kind !== 'copy') { let can = false; try { can = !!(NAV.canShare && NAV.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); } catch (x) { } canal = can ? 'nativo' : 'baixar'; }
          ev('cmp_acao', { j: o && o.jogo, a: canal, b: this.fmt === 'story' ? 'story' : 'feed' });
        } catch (e) { }
        return oAct.apply(this, arguments);
      };
      Share.block = function (o) { try { ev('cmp_abre', { j: o && o.jogo, a: (o && o.kind) || 'generic' }); } catch (e) { } return oBlock.apply(this, arguments); };
      Share.card = function (o, fmt) { try { ev('cmp_cartao', { j: o && o.jogo, a: fmt === 'story' ? 'story' : 'feed' }); } catch (e) { } return oCard.apply(this, arguments); };
      Share.accept = function () { try { if (this.ch) ev('duelo_aceito', { j: this.ch.jogo }); } catch (e) { } return oAcc.apply(this, arguments); };
      document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('[data-rev],[data-again]'); if (!b) return;
        const j = (Share.run && Share.run.jogo) || undefined; ev('duelo_rev', { j, a: b.hasAttribute('data-rev') ? 'revanche' : 'outro' });
      }, true);
    }
    // música
    if (typeof Music !== 'undefined') {
      const oSel = Music.select, oStep = Music.step, oProf = Music.onProfile, oFav = Music.setFavorite;
      Music.onProfile = function () { L.origin = 'perfil'; return oProf.apply(this, arguments); };
      Music.step = function (dir, auto) { this._mkWhy = auto ? 'auto' : 'skip'; try { return oStep.apply(this, arguments); } finally { this._mkWhy = null; } };
      Music.select = function (i) { try { if (i !== this.st.idx) { musFlush(this._mkWhy || 'troca'); if (L.origin !== 'perfil') L.origin = this._mkWhy === 'auto' ? 'auto' : 'manual'; } } catch (e) { } return oSel.apply(this, arguments); };
      Music.setFavorite = function (i) { try { ev('mus_fav', { a: trId(i) }); } catch (e) { } return oFav.apply(this, arguments); };
    }
    // pré-venda Dorama+
    if (typeof Preventa !== 'undefined') {
      const oTrack = Preventa.track, oCardH = Preventa.cardHTML; let cardSeen = false;
      Preventa.track = function (nome) { try { const m = { preventa_abriu: 'pv_abre', preventa_clique: 'pv_compra', preventa_ok: 'pv_ok' }[nome]; if (m) ev(m); } catch (e) { } return oTrack.apply(this, arguments); };
      Preventa.cardHTML = function () { try { if (!cardSeen) { cardSeen = true; ev('pv_card'); } } catch (e) { } return oCardH.apply(this, arguments); };
      document.addEventListener('change', e => { if (e.target && e.target.id === 'pv-ok') ev('pv_check', { n1: e.target.checked ? 1 : 0 }); }, true);
    }
    // pacotes de fotocards: o rollCard é chamado 5 vezes por pacote
    const orc = rollCard; let buf = [], bt = null;
    const pacote = () => { clearTimeout(bt); bt = null; if (!buf.length) return; ev('pacote', { n1: Math.max.apply(null, buf), n2: buf.filter(x => x >= 2).length, n3: buf.filter(x => x === 3).length }); buf = []; };
    rollCard = function () { const c = orc.apply(this, arguments); try { buf.push(c.r); if (buf.length >= 5) pacote(); else { clearTimeout(bt); bt = setTimeout(pacote, 3000); } } catch (e) { } return c; };
    // hub: teste A/B, cliques e presente diário
    const hub = Screens.hub, oHubEnter = hub.enter;
    hub.enter = function (el) {
      const r = oHubEnter.apply(this, arguments);
      try {
        const grid = el.querySelector('.grid'), vo = variant('hub_ordem'), vb = variant('hub_badge');
        sess.ab.hub_ordem = vo; sess.ab.hub_badge = vb;
        if (grid) {
          const novos = ['megamatch', 'adivinhe'].map(id => grid.querySelector(`[data-go="${id}"]`)).filter(Boolean);
          if (vo === 'B') novos.slice().reverse().forEach(t => grid.prepend(t));
          if (vb === 'B') novos.forEach(t => { if (!t.querySelector('.badge')) t.appendChild(h('<span class="badge">'+(window.t?window.t('badge_new'):'NEW')+'</span>')); });
        }
        if (!sess._abv) { sess._abv = 1; ev('ab', { a: 'hub_ordem', b: vo }); ev('ab', { a: 'hub_badge', b: vb }); }
        const p = Store.get().profile;
        if (p && sess._perfil !== p.member + '|' + p.era) { sess._perfil = p.member + '|' + p.era; ev('perfil', { a: p.member, b: p.era }); }
        const s = Store.get(), hoje = todayKey();
        if (s.lastDaily === hoje && lsGet('mk-dia') !== hoje) { lsSet('mk-dia', hoje); ev('diario', { n1: s.streak }); }
      } catch (e) { }
      return r;
    };
    document.addEventListener('click', e => {
      try {
        if (typeof current === 'undefined' || current !== 'hub') return;
        const t = e.target.closest && e.target.closest('#s-hub [data-go]'); if (!t) return;
        const all = Array.from(document.querySelectorAll('#s-hub .hubgrid .tile'));
        ev('hub_clique', { a: t.dataset.go, n1: all.indexOf(t) + 1, n2: sess._clk ? 0 : 1 }); sess._clk = 1;
      } catch (x) { }
    }, true);
  }

  function onScreen(name) {
    sess.telas++;
    if (sess.primeiraTela == null) { sess.primeiraTela = Math.round(performance.now()); jogavel(); }
    ev('tela', { a: name });
  }
  // tempo até jogável: loader sumiu (n1) e 1ª tela montada (n2)
  function jogavel() {
    const ld = document.getElementById('loader');
    const mede = () => { sess.carga = Math.round(performance.now()); ev('jogavel', { n1: sess.carga, n2: sess.primeiraTela, n3: typeof LITE !== 'undefined' && LITE ? 1 : 0 }); };
    if (!ld || ld.classList.contains('hide')) { sess.carga = sess.primeiraTela; return ev('jogavel', { n1: sess.carga, n2: sess.primeiraTela, n3: typeof LITE !== 'undefined' && LITE ? 1 : 0 }); }
    try { new MutationObserver((m, ob) => { if (ld.classList.contains('hide')) { ob.disconnect(); mede(); } }).observe(ld, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
  }

  // início da sessão: como chegou (direto, link de desafio, link compartilhado, volta da pré-venda) e se é novo/retorno
  function sessaoIni() {
    if (!on) return;
    let a = 'direto', jlink;
    try {
      const ch = typeof Share !== 'undefined' ? Share.ch : null;
      if (ch) { a = 'desafio'; jlink = ch.jogo; }
      else if (ORI.o === 'megakpop_share') a = 'share';
      else if (QS.get('preventa') === 'ok') a = 'preventa';
    } catch (e) { }
    let novo, dias; const prev = +lsGet('mk-ult') || 0;   // só um carimbo de data deste aparelho (sem código); sem localStorage fica vazio
    if (lsSet('mk-ult', String(Date.now()))) { novo = prev ? 0 : 1; dias = prev ? Math.max(0, Math.floor((Date.now() - prev) / 864e5)) : -1; }
    ev('sessao', { a, n1: novo, n2: dias });
    try {
      const ch = typeof Share !== 'undefined' ? Share.ch : null;
      if (ch) ev('link_aberto', { j: ch.jogo, a: ch.wk ? 'semana' : 'desafio', b: ORI.m });
      else if (ORI.o === 'megakpop_share') ev('link_aberto', { j: 'geral', a: 'share', b: ORI.m });
    } catch (e) { }
    early.forEach(m => erro('js', m.m, m.l)); early = [];
  }

  const api = { cq, et, q, ev, flush, install, sessaoIni, gStart, gEnd, gAband, state: () => ({ mode, on, doSend, ap: AP, sid: SID, hist, queue, dropped, seq, run: G.run, sess }), variant, _G: G };
  return api;
})();
try { MK.install(); MK.sessaoIni(); } catch (e) { }
