'use strict';
// ===== Minigames novos: MegaMatch e Adivinhe o membro (seed determinística, duelos justos) =====
const SH = () => (typeof Share !== 'undefined' ? Share : null);
const G2 = {
  speed: 1, cache: {}, cur: null, pending: null,
  async load(game) {
    const l = I18N.lang, key = game + ':' + l; if (this.cache[key]) return this.cache[key];
    const g = f => getJSON('data/' + game + '/' + f + '.json');
    const [model, a, b, c] = await Promise.all([g('model'), l !== 'pt' && l !== 'en' ? g(l) : null, g('en'), g('pt')]);
    if (!model) throw new Error('model');
    return (this.cache[key] = { model, txt: (l === 'pt' ? [c, b] : [a, b, c]).filter(Boolean) });
  },
  // texto com queda: idioma -> en -> pt
  tx(D, path, vars) {
    let v; for (const o of D.txt) { v = path.split('.').reduce((x, k) => x == null ? x : x[k], o); if (v != null) break; }
    if (typeof v === 'string' && vars) for (const k in vars) v = v.split('{' + k + '}').join(vars[k]);
    return v == null ? path : v;
  },
  // desafio recebido: pelo painel do módulo Share (Share.run.duel) ou, sem ele, pela URL (?desafio=&seed=&de=&r=)
  take(game) {
    const p = this.pending; if (p && p.game === game) { this.pending = null; return p; }
    const R = SH() && Share.run; if (R && R.jogo === game && R.duel) { const u = this.url && this.url.game === game && this.url.seed === R.seed ? this.url : null; return { game, seed: R.seed, from: (Share.ch && Share.ch.de) || (u && u.from) || '', r: u ? u.r : '', p: Share.ch && Share.ch.p }; }
    return null;
  },
  // seed da partida: desafio > seed já criada pelo Share > nova
  seed(game, ch) { if (ch) return ch.seed; const R = SH() && Share.run; return R && R.jogo === game && R.seed ? R.seed : Seed.make(); },
  stickers() { // adesivos flutuando no fundo (a CSS desliga no modo leve)
    const ic = (ART.icones || []).length ? ART.icones : ['bomb', 'camera', 'fones'];
    return '<div class="g2-float" aria-hidden="true">' + ic.slice(0, 8).map((n, i) => `<img src="img/icones/${n}.webp" alt="" style="--i:${i};left:${8 + i * 12}%" onerror="this.remove()">`).join('') + '</div>';
  },
  // link de desafio no formato do painel Share (utm + p/mx/m/de) mais o extra `r` (ranking do MegaMatch); sem Share, o link antigo
  link(game, seed, nick, r, o) { return SH() && Share.link ? Share.link(Object.assign({ jogo: game, seed, r }, o)) : Seed.url(game, seed, nick, r); },
  async copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { toast(text); } },
  // ponto de ligação do compartilhamento: usa Share.result (outro módulo) se existir; senão o cartão atual
  async share(p) {
    if (SH() && typeof Share.result === 'function') return Share.result(p);
    const lines = [p.extra && p.extra.linha, p.extra && p.extra.link].filter(Boolean);
    return shareCanvas(await resultCard({ title: p.titulo, big: p.big || String(p.pontos), lines, member: p.membro }), 'megakpop-' + p.jogo);
  },
  m: id => memberOf(id)
};
try { const c = G2.url = Seed.fromURL(); if (c && (c.game === 'megamatch' || c.game === 'adivinhe')) { let n = 0; const iv = setInterval(() => { if (SH()) return clearInterval(iv); /* com o Share, o banner/aceite é dele */ G2.pending = c; if (current === 'hub') { clearInterval(iv); go(c.game); } else if (++n > 240) clearInterval(iv); }, 500); } } catch (e) { }
const g2e = s => esc(s);
function g2err(box, D) { box.innerHTML = `<div class="qbox panel center"><p>⚠️ ${esc(I18N.dict.error || 'Error')}</p><button class="btn" data-go="hub">←</button></div>`; }

// ============================================================ MEGAMATCH
const MM = {
  PICK: 8,
  questions(D, seed) { return Seed.rng(seed, 'q').shuffle(D.model.questions).slice(0, MM.PICK); },
  order(seed, q) { return Seed.rng(seed, 'o' + q.id).shuffle([0, 1, 2, 3]); },
  // Matemática: afinidade bruta / máximo atingível naquelas 8 perguntas, curva suave, ruído controlado pela seed (±3)
  compute(D, seed, qs, ans) {
    const ms = D.model.members, noise = Seed.rng(seed, 'ruido'), raw = {}, max = {}, tags = {};
    ms.forEach(m => { raw[m] = 0; max[m] = 0; tags[m] = {}; });
    qs.forEach((q, i) => {
      ms.forEach(m => { max[m] += Math.max(...q.o.map(o => o.w[m] || 0)); });
      const o = q.o[ans[i]]; ms.forEach(m => { const w = o.w[m] || 0; raw[m] += w; if (w) o.t.forEach(t => tags[m][t] = (tags[m][t] || 0) + w); });
    });
    const res = ms.map(m => {
      const share = max[m] ? raw[m] / max[m] : 0, n = noise.range(-3, 3);
      return { id: m, pct: Math.max(55, Math.min(98, Math.round(55 + 43 * Math.pow(Math.min(1, share), .9) + n))), raw: raw[m], tags: tags[m] };
    });
    res.sort((a, b) => b.pct - a.pct || b.raw - a.raw || ms.indexOf(a.id) - ms.indexOf(b.id));
    return res;
  },
  reasons(D, seed, top) {
    const avail = D.txt.map(o => o.reasons && o.reasons[top.id]).filter(Boolean); const keys = [...new Set(avail.flatMap(o => Object.keys(o)))];
    const rr = Seed.rng(seed, 'motivos');
    const sc = keys.map(k => ({ k, s: (top.tags[k] || 0) + rr() * .5 })).sort((a, b) => b.s - a.s);
    return sc.slice(0, 3).map(x => G2.tx(D, 'reasons.' + top.id + '.' + x.k));
  },
  encode(res, ms) { return ms.map(m => String(res.find(r => r.id === m).pct).padStart(2, '0')).join(''); },
  decode(r, ms) { if (!/^\d{14}$/.test(r || '')) return null; const o = {}; ms.forEach((m, i) => o[m] = +r.slice(i * 2, i * 2 + 2)); return o; },
  between(a, b, ms) { // compatibilidade entre duas fãs: semelhança dos 7 resultados + bônus se o nº1 for o mesmo
    const d = ms.reduce((s, m) => s + Math.abs(a[m] - b[m]), 0) / ms.length / 43;
    const top = o => ms.slice().sort((x, y) => o[y] - o[x] || ms.indexOf(x) - ms.indexOf(y))[0];
    return Math.max(40, Math.min(99, Math.round(50 + 45 * (1 - d) + (top(a) === top(b) ? 4 : 0))));
  }
};
Screens.megamatch = {
  async enter(el) {
    const box = gameShell(el, 'megamatch', 'data-g2="mm"'); $('.stagebg', el).insertAdjacentHTML('beforeend', G2.stickers());
    box.innerHTML = '<div class="qbox panel center"><p>…</p></div>'; let D;
    try { D = await G2.load('megamatch'); } catch (e) { return g2err(box, D); }
    const ch = G2.take('megamatch'), seed = G2.seed('megamatch', ch), T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v));
    const m0 = D.model.members;
    const banner = ch ? `<div class="banner g2ban"><span>⚔️ ${ch.from ? T('challenge_banner', { from: esc(ch.from) }) : T('challenge_banner_anon')}</span></div>` : '';
    box.innerHTML = `<div class="qbox panel center g2intro">${banner}<h2 class="sticker g2title">💞 ${T('title')}</h2><p><b>${T('sub')}</b></p><div class="g2cast" aria-hidden="true"></div><p>${T('intro')}</p><p class="muted g2disc">${T('disclaimer')}</p><button class="btn big" id="mmstart">▶ ${T('start')}</button><p class="muted g2seed">${T('seed_label', { seed })}</p></div>`;
    MEMBERS.forEach(m => $('.g2cast', box).appendChild(memberEl(m.id, 'feliz', 70, false)));
    $('#mmstart', box).onclick = () => this.run(el, box, D, seed, ch);
  },
  run(el, box, D, seed, ch) {
    const qs = MM.questions(D, seed), ans = []; let i = 0;
    G2.cur = { game: 'megamatch', seed, qs };
    const next = () => {
      if (i >= qs.length) return this.result(el, box, D, seed, qs, ans, ch);
      const q = qs[i], ord = MM.order(seed, q), T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v));
      box.innerHTML = `<div class="qbox g2q"><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${qs.length}" aria-valuenow="${i}"><i style="width:${i / qs.length * 100}%"></i></div><p class="center muted"><b>${T('question', { n: i + 1, total: qs.length })}</b></p><div class="qtext g2qtext" aria-live="polite">${g2e(G2.tx(D, 'q.' + q.id + '.q'))}</div><div class="opts" role="group">${ord.map((k, n) => `<button class="opt g2opt" data-k="${k}"><span class="g2n">${'ABCD'[n]}</span> ${g2e(G2.tx(D, 'q.' + q.id + '.o')[k])}</button>`).join('')}</div></div>`;
      $$('.g2opt', box).forEach(b => b.onclick = () => {
        if (box.dataset.lock) return; box.dataset.lock = 1; b.classList.add('sel'); Sfx.pop(); FX.at(b, 18);
        ans.push(+b.dataset.k); setTimeout(() => { delete box.dataset.lock; i++; next(); }, G2.speed > 1 ? 30 : 420);
      });
      const f = $('.g2opt', box); f && f.focus && f.focus({ preventScroll: true });
    };
    next();
  },
  result(el, box, D, seed, qs, ans, ch) {
    const s = Store.get(), nick = s.profile.nick, ms = D.model.members, res = MM.compute(D, seed, qs, ans), top = res[0], tm = G2.m(top.id);
    const T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v)); const reasons = MM.reasons(D, seed, top);
    const code = MM.encode(res, ms), link = G2.link('megamatch', seed, nick, code, { pontos: top.pct, max: 100, membro: top.id });
    const prevBest = s.best.megamatch || 0; if (top.pct > prevBest) { s.best.megamatch = top.pct; Store.save(); }
    const earned = 10; finishGame(true, earned);
    G2.cur = { game: 'megamatch', seed, qs, res, link, done: true };
    let cmp = '';
    const fr = ch && MM.decode(ch.r, ms);
    if (fr) {
      const mine = {}; res.forEach(r => mine[r.id] = r.pct); const ftop = ms.slice().sort((x, y) => fr[y] - fr[x] || ms.indexOf(x) - ms.indexOf(y))[0], pc = MM.between(mine, fr, ms), fname = ch.from ? esc(ch.from) : T('friend_default');
      cmp = `<div class="g2cmp"><h4 class="sticker">🤝 ${T('compare_title', { friend: fname })}</h4><p>${ftop === top.id ? T('compare_same', { name: esc(tm.name) }) : T('compare_diff', { a: esc(tm.name), b: esc(G2.m(ftop).name) })}</p><div class="big sticker">${T('compare_pct', { pct: pc })}</div></div>`;
      G2.cur.compare = pc;
    }
    box.innerHTML = `<div class="result panel g2res"><div class="stars">${[0, 1, 2].map(k => `<i style="animation-delay:${k * .18}s">⭐</i>`).join('')}</div>
      <div class="g2hero" id="mmhero"></div><h2 class="sticker g2h2">${T('result_title', { nick: esc(nick), pct: top.pct, name: esc(tm.name) })}</h2><p>${g2e(G2.tx(D, 'tagline.' + top.id))}</p>
      <div class="g2why"><h4>💜 ${T('why')}</h4><ul>${reasons.map((r, k) => `<li style="animation-delay:${.3 + k * .25}s">${g2e(r)}</li>`).join('')}</ul></div>
      <div class="g2rank"><h4>${T('ranking')}</h4>${res.map((r, k) => `<div class="g2row" style="--mc:${G2.m(r.id).color}"><span class="g2nm">${k + 1}. ${esc(G2.m(r.id).name)}</span><span class="g2bar"><i data-w="${r.pct}"></i></span><b>${r.pct}%</b></div>`).join('')}</div>
      ${cmp}<p class="g2fun"><span class="g2tag">🎲 ${T('fun_label')}</span><br><small>${T('disclaimer')}</small></p>
      <p class="muted">${T('best_label', { pct: s.best.megamatch })} · ${T('stars', { n: earned })} · ${T('seed_label', { seed })}</p>
      <div class="row mt"><button class="btn purple" id="mmshare">📤 ${T('share')}</button><button class="btn" id="mmcmp">🤝 ${T('compare_btn')}</button><button class="btn yellow" id="mmagain">↻ ${T('again')}</button><button class="btn dark" data-go="hub">${T('to_hub')}</button></div></div>`;
    $('#mmhero', box).appendChild(memberEl(top.id, 'comemorando', 190)); $('#mmhero', box).classList.add('g2cheer');
    setTimeout(() => $$('.g2bar i', box).forEach(b => b.style.width = b.dataset.w + '%'), 60);
    setTimeout(() => { const r = $('#mmhero', box).getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 40, { colors: [tm.color, '#FFE500', '#FF007F', '#fff'] }); }, 250);
    $('#mmagain', box).onclick = () => go('megamatch');
    $('#mmcmp', box).onclick = () => G2.copy(link, G2.tx(D, 'ui.compare_copied'));
    $('#mmshare', box).onclick = () => G2.share({ jogo: 'megamatch', seed, max: 100, titulo: G2.tx(D, 'ui.share_title', { nick, pct: top.pct, name: tm.name }), pontos: top.pct, big: top.pct + '%', membro: top.id, r: code, extra: { seed, link, ranking: res.map(r => ({ membro: r.id, pct: r.pct })), linha: G2.tx(D, 'ui.share_line'), compat: G2.cur.compare } });
  },
  leave() { G2.cur = null; }
};

// ============================================================ ADIVINHE O MEMBRO
const AD = {
  ROUNDS: 8, HINT_MS: 12000, BASE: [100, 70, 45, 25, 10], TIME_BONUS: 20, PENALTY: 10, MEDALS: [0, 250, 500, 750, 950],
  // sorteia membros e 5 dicas (2 difíceis, 2 médias, 1 fácil), tudo função da seed; nenhuma dica repete na partida
  plan(D, seed) {
    const r = Seed.rng(seed, 'membros'), ms = D.model.members, order = r.shuffle(ms);
    order.push(r.pick(order.slice(0, ms.length - 1)));
    const pools = {}, used = {};
    ms.forEach(m => { const hr = Seed.rng(seed, 'dicas' + m); pools[m] = [1, 2, 3].map(lv => hr.shuffle(D.model.hints[m].filter(h => h.lv === lv))); used[m] = 0; });
    return order.slice(0, AD.ROUNDS).map((m, n) => {
      const k = used[m]++, P = pools[m], pick = [P[0][2 * k], P[0][2 * k + 1], P[1][2 * k], P[1][2 * k + 1], P[2][k]];
      const opt = Seed.rng(seed, 'op' + n).shuffle(ms);
      return { member: m, hints: pick, options: opt, expr: Seed.rng(seed, 'ex' + n).pick(['comemorando', 'feliz', 'surpreso']) };
    });
  },
  target(ch) { if (!ch) return null; const v = ch.p != null ? ch.p : /^\d+$/.test(ch.r || '') ? +ch.r : null; return v != null && Number.isFinite(+v) ? +v : null; },
  medal(score) { let k = 0; AD.MEDALS.forEach((v, i) => { if (score >= v) k = i; }); return k; }
};
Screens.adivinhe = {
  async enter(el) {
    const box = gameShell(el, 'adivinhe', 'data-g2="ad"'); $('.stagebg', el).insertAdjacentHTML('beforeend', G2.stickers());
    box.innerHTML = '<div class="qbox panel center"><p>…</p></div>'; let D;
    try { D = await G2.load('adivinhe'); } catch (e) { return g2err(box, D); }
    const ch = G2.take('adivinhe'), seed = G2.seed('adivinhe', ch), T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v));
    const banner = ch ? `<div class="banner g2ban"><span>⚔️ ${ch.from ? T('challenge_banner', { from: esc(ch.from) }) : T('challenge_banner_anon')}${AD.target(ch) != null ? ' · 🎯 ' + AD.target(ch) : ''}</span></div>` : '';
    box.innerHTML = `<div class="qbox panel center g2intro">${banner}<h2 class="sticker g2title">🕵️ ${T('title')}</h2><p><b>${T('sub')}</b></p><div class="g2mys" aria-hidden="true">❓</div><p>${T('intro')}</p><p class="muted g2disc">${T('fun_label')}</p><button class="btn big" id="adstart">▶ ${T('start')}</button><p class="muted g2seed">${T('seed_label', { seed })}</p></div>`;
    $('#adstart', box).onclick = () => this.run(el, box, D, seed, ch);
  },
  run(el, box, D, seed, ch) {
    const plan = AD.plan(D, seed), T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v)); AD.HINT_MS = TD('adivinhe').hint || 12000;   // tempo por dica: nível de mestria (Trilha)
    const st = { score: 0, streak: 0, bestCombo: 0, right: 0, hit: {}, log: [] }; let n = 0;
    G2.cur = { game: 'adivinhe', seed, plan, st };
    const round = () => {
      if (n >= plan.length) return this.result(el, box, D, seed, plan, st, ch);
      const R = plan[n]; R.state = { hint: 0, elapsed: 0, wrong: 0, done: false, banned: [] }; const S = R.state; G2.cur.round = R; G2.cur.n = n;
      box.innerHTML = `<div class="qbox g2ad"><div class="g2top"><span class="pill">${T('round', { n: n + 1, total: plan.length })}</span><span class="pill g2sc">🏆 <b id="adsc">${st.score}</b></span><span class="pill g2cb" id="adcb" ${st.streak > 1 ? '' : 'hidden'}>🔥 ${T('combo', { n: st.streak })}</span></div>
        <div class="progress g2time" role="progressbar" aria-label="timer" aria-valuemin="0" aria-valuemax="100"><i id="adtime"></i></div>
        <div class="g2stage"><div class="g2face" id="adface"><div class="g2mys big" aria-hidden="true">❓</div><small>${T('mystery')}</small></div>
        <div class="g2hints" id="adhints" aria-live="polite">${[0, 1, 2, 3, 4].map(k => `<div class="g2h lock" data-k="${k}"><span class="g2hn">${k + 1}</span><span class="g2ht">🔒</span></div>`).join('')}</div></div>
        <div class="qtext g2who">${T('who')}</div><div class="g2opts" id="adopts">${R.options.map(m => `<button class="opt g2m" data-m="${m}" style="--mc:${G2.m(m).color}">${esc(G2.m(m).name)}</button>`).join('')}</div><div class="g2msg" id="admsg" role="status"></div></div>`;
      const showHint = k => { const d = $(`.g2h[data-k="${k}"]`, box), h0 = R.hints[k]; d.classList.remove('lock'); d.classList.add('on'); $('.g2ht', d).innerHTML = g2e(G2.tx(D, 'hints.' + h0.id)) + `<small class="g2src">${T('source')}: ${esc(h0.src)}</small>`; S.elapsed = 0; Sfx.pop(); };
      showHint(0);
      clearInterval(this.tm);
      const finish = (ok, pts) => {
        S.done = true; clearInterval(this.tm); $('.g2ad', box).classList.add('done'); $$('.g2m', box).forEach(b => b.disabled = true);
        const m = G2.m(R.member), face = $('#adface', box);
        if (ok) { face.innerHTML = ''; face.classList.add('rev'); face.appendChild(memberEl(R.member, R.expr, 150)); face.insertAdjacentHTML('beforeend', `<div class="g2pts sticker">${T('pts', { n: pts })}</div>`); $(`.g2m[data-m="${R.member}"]`, box).classList.add('ok'); Sfx.ok(); Sfx.sparkle(); const r = face.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 36, { colors: [m.color, '#FFE500', '#FF007F', '#fff'] }); $('#admsg', box).textContent = G2.tx(D, 'ui.right', { name: m.name }); }
        else { $(`.g2m[data-m="${R.member}"]`, box).classList.add('ok'); $('#admsg', box).textContent = G2.tx(D, 'ui.missed', { name: m.name }); Sfx.bad(); }
        $('#adsc', box).textContent = st.score; st.log.push({ m: R.member, ok, pts, hints: S.hint + 1, wrong: S.wrong });
        if (ok) st.hit[R.member] = (st.hit[R.member] || 0) + 1;
        setTimeout(() => { n++; round(); }, G2.speed > 1 ? 30 : 1900);
      };
      const setBar = () => { const f = Math.max(0, 1 - S.elapsed / AD.HINT_MS), b = $('#adtime', box); if (b) { b.style.width = f * 100 + '%'; b.parentElement.setAttribute('aria-valuenow', Math.round(f * 100)); b.parentElement.classList.toggle('low', f < .3); } };
      setBar();
      this.tm = setInterval(() => {
        if (S.done || document.hidden) return; S.elapsed += 100 * G2.speed; setBar();
        if (S.elapsed >= AD.HINT_MS) {
          if (S.hint < 4) { S.hint++; showHint(S.hint); $('#admsg', box).textContent = G2.tx(D, 'ui.timeup_next'); setBar(); }
          else { st.streak = 0; $('#admsg', box).textContent = G2.tx(D, 'ui.timeup_end'); finish(false, 0); }
        }
      }, 100);
      $$('.g2m', box).forEach(b => b.onclick = () => {
        if (S.done || b.disabled) return; Sfx.click();
        if (b.dataset.m === R.member) {
          const base = Math.max(0, AD.BASE[S.hint] - AD.PENALTY * S.wrong), tb = Math.round(AD.TIME_BONUS * Math.max(0, 1 - S.elapsed / AD.HINT_MS)); st.streak++; st.bestCombo = Math.max(st.bestCombo, st.streak); st.right++;
          const cb = Math.min(40, 10 * (st.streak - 1)), pts = base + tb + cb; st.score += pts; finish(true, pts);
          if (cb) { const c = $('#adcb', box); c.hidden = false; c.textContent = '🔥 ' + G2.tx(D, 'ui.combo', { n: st.streak }); }
        } else {
          S.wrong++; b.disabled = true; b.classList.add('bad'); Sfx.bad(); $('#adhints', box).classList.remove('shake'); void $('#adhints', box).offsetWidth; $('#adhints', box).classList.add('shake');
          $('#admsg', box).textContent = G2.tx(D, 'ui.wrong', { n: -AD.PENALTY });
        }
      });
    };
    round();
  },
  result(el, box, D, seed, plan, st, ch) {
    const T = (k, v) => g2e(G2.tx(D, 'ui.' + k, v)), s = Store.get(), prev = s.best.adivinhe || 0, isNew = st.score > prev;
    if (isNew) { s.best.adivinhe = st.score; Store.save(); }
    const medals = G2.tx(D, 'ui.medals'), mi = AD.medal(st.score), mname = medals[mi];
    const earned = 5 + Math.round(st.score / 25); finishGame(st.score >= 250, earned);
    // curiosidade-bônus: dica ainda não usada do membro com mais acertos (ou do 1º da partida)
    const bm = Object.keys(st.hit).sort((a, b) => st.hit[b] - st.hit[a] || D.model.members.indexOf(a) - D.model.members.indexOf(b))[0] || plan[0].member;
    const usedIds = new Set(plan.flatMap(r => r.hints.map(h => h.id))), pool = D.model.hints[bm].filter(h => !usedIds.has(h.id)), bonus = Seed.rng(seed, 'bonus').pick(pool.length ? pool : D.model.hints[bm]);
    const link = G2.link('adivinhe', seed, s.profile.nick, String(st.score), { pontos: st.score, membro: bm });
    G2.cur = { game: 'adivinhe', seed, st, link, done: true, medal: mi };
    const ts = AD.target(ch), vs = ts != null ? `<p class="g2vs">⚔️ ${st.score} × ${ts} ${st.score > ts ? '🏆' : st.score === ts ? '🤝' : '💪'}</p>` : '';
    box.innerHTML = `<div class="result panel g2res"><div class="stars">${[0, 1, 2].map(k => `<i style="animation-delay:${k * .18}s">${k < [1, 1, 2, 3, 3][mi] ? '⭐' : '☆'}</i>`).join('')}</div>
      <h2 class="sticker g2h2">${T('result_title')}</h2><div class="big sticker">${st.score}</div><div class="g2medal m${mi}">🏅 ${T('medal', { name: esc(mname) })}</div>${vs}
      <p>${T('correct_count', { n: st.right, total: plan.length })} · ${T('best_combo', { n: st.bestCombo })}</p>
      <p class="muted">${isNew ? '🎉 ' + T('record_new') : T('record_best', { n: s.best.adivinhe })} · ${T('stars', { n: earned })} · ${T('seed_label', { seed })}</p>
      <div class="g2bonus"><div id="adbm"></div><div class="bubble"><span class="who">${T('bonus_title', { name: esc(G2.m(bm).name) })}</span>${g2e(G2.tx(D, 'hints.' + bonus.id))}<span class="tag">${T('source')}: ${esc(bonus.src)}</span></div></div>
      <div class="row mt"><button class="btn purple" id="adshare">📤 ${T('share')}</button><button class="btn" id="adchal">⚔️ ${T('challenge_copy')}</button><button class="btn yellow" id="adagain">↻ ${T('again')}</button><button class="btn dark" data-go="hub">${T('to_hub')}</button></div></div>`;
    $('#adbm', box).appendChild(memberEl(bm, mi >= 2 ? 'comemorando' : 'feliz', 130));
    $('#adagain', box).onclick = () => go('adivinhe');
    $('#adchal', box).onclick = () => G2.copy(link, G2.tx(D, 'ui.challenge_copied'));
    $('#adshare', box).onclick = () => G2.share({ jogo: 'adivinhe', seed, titulo: G2.tx(D, 'ui.share_title'), pontos: st.score, big: String(st.score), membro: bm, extra: { seed, link, medalha: mname, acertos: st.right, combo: st.bestCombo, linha: G2.tx(D, 'ui.share_line') + ' · ' + mname } });
  },
  leave() { clearInterval(this.tm); G2.cur = null; }
};
