'use strict';
// ===== TRILHA DA FÃ (16/12): mestria por minigame (Bronze → Lendária), desafio do dia, desbloqueios =====
// Tabela de metas, dificuldades e recompensas: data/trilha.json. Estado: Store.trilha (+ Store.covers, ver js/music.js).
// Carregado depois de engaja.js e antes de analytics.js. Eventos: mestria_sobe, desbloqueio, desafio_dia, trilha_aberta (ANALYTICS.md).
const TR_GAMES = ['guess', 'quiz', 'who', 'chant', 'setlist', 'memory', 'adivinhe', 'megamatch', 'booth', 'puzzle'];
const TR_MED = ['·', '🥉', '🥈', '🥇', '💎', '👑'];
const Trilha = {
  D: null, run: null, lastStars: 0, queue: [],
  ev(n, f) { try { MK.ev(n, f); } catch (e) { } },
  st() {
    const s = Store.get(); if (!s.trilha) s.trilha = { g: {}, vr: {}, got: [], title: null, daily: { day: '', s: {} } };
    const T = s.trilha; TR_GAMES.forEach(g => { T.g[g] = T.g[g] || { lv: 0, p: 0 }; }); T.vr = T.vr || {}; T.got = T.got || []; T.daily = T.daily || { day: '', s: {} };
    if (T.daily.day !== this.day()) T.daily = { day: this.day(), s: {} };
    return T;
  },
  day() { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); },
  lv(g) { return this.st().g[g].lv; },
  lvName(l) { return t('tr_lv_' + l); },
  gname(g) { return t('g_' + g); },
  // ---------- carga ----------
  async load() {
    const D = await getJSON('data/trilha.json?v=3'); if (!D || !D.games) return; this.D = D;
    try { // fotocard exclusivo "Mestria" de cada minigame (não sai em pacote: excl)
      for (const g of TR_GAMES) { const c = D.cards[g]; if (c && !CARDS.some(x => x.id === 'tr-' + g)) CARDS.push({ id: 'tr-' + g, m: c.m, era: c.era, r: 3, excl: 1, mestria: g }); }
      D.rewards.filter(r => r.type === 'room').forEach(r => { if (!ROOM_ITEMS.some(x => x.id === r.id)) ROOM_ITEMS.push({ id: r.id, ico: r.ico, unlock: 999, tr: r }); });
      if (typeof Music !== 'undefined') {
        Music.addDefs(D.covers.filter(c => c.file));
        // cover "surpresa" que ganhou arquivo depois: quem já tinha a recompensa recebe agora
        D.rewards.filter(r => r.type === 'cover' && this.has(r) && this.coverDef(r.id).file && !Music.owns(r.id)).forEach(r => Music.unlock(r.id, false));
      }
    } catch (e) { console.warn('trilha load', e); }
  },
  rewardsOf(g, lv) { return this.D ? this.D.rewards.filter(r => r.g === g && (lv == null || r.lv === lv)) : []; },
  rid(r) { return r.g + ':' + r.lv + ':' + r.type; },
  coverDef(id) { return (typeof MUSIC_TRACKS !== 'undefined' && MUSIC_TRACKS.find(x => x.id === id)) || (this.D && this.D.covers.find(c => c.id === id)) || { id }; },
  rwLabel(r) {
    if (r.type === 'stars') return t('tr_rw_stars', { n: r.n });
    if (r.type === 'cover') { const c = this.coverDef(r.id); return c.file || c.title ? t('tr_rw_cover', { x: c.title }) : t('tr_rw_soon'); }
    if (r.type === 'card') return t('tr_rw_card');
    if (r.type === 'title') return t('tr_rw_title', { x: t('trt_' + r.g) });
    if (r.type === 'room') return t('tr_rw_room', { x: r.ico });
    if (r.type === 'pzart') return t('pz_rw_art');
    return '';
  },
  rwIco(r) { return { stars: '⭐', cover: '🎵', card: '🃏', title: '🏅', room: r.ico || '🛏️', pzart: '🖼️' }[r.type] || '🎁'; },
  // dificuldade: nível atual; desafio do dia e duelo usam a base (todo mundo igual)
  base(g) { return !!(this.isDaily(g) || (typeof Share !== 'undefined' && Share.run && Share.run.jogo === g && Share.run.duel)); },
  diff(g) { const G = this.D && this.D.games[g]; if (!G) return {}; return G.diff[this.base(g) ? 0 : Math.min(this.lv(g), 4)] || {}; },
  diffText(g, lv) {
    const d = (this.D.games[g].diff[Math.min(lv, 4)]) || {}, o = [];
    if (d.clip) o.push(t('tr_d_clip', { n: d.clip })); if (d.opts && d.opts > 4) o.push(t('tr_d_opts', { n: d.opts })); if (d.replay === 0) o.push(t('tr_d_noreplay'));
    if (d.qtime) o.push(t('tr_d_qtime', { n: d.qtime })); if (d.bpm && d.bpm > 104) o.push(t('tr_d_bpm', { n: d.bpm })); if (d.n && d.n > 5) o.push(t('tr_d_n', { n: d.n }));
    if (d.pairs && d.pairs > 6) o.push(t('tr_d_pairs', { n: d.pairs })); if (d.flip && d.flip < 900) o.push(t('tr_d_flip')); if (d.hint && d.hint < 12000) o.push(t('tr_d_hint', { n: Math.round(d.hint / 100) / 10 }));
    return o.join(' · ');
  },
  goalText(g, lv) { // meta para chegar ao nível lv (1..5)
    const G = this.D.games[g], q = G.goals[lv - 1];
    if (G.metric === 'pct') return t('tr_goal_pct', { n: Math.round(q * 100) });
    if (G.metric === 'score') return t('tr_goal_score', { n: q });
    if (G.metric === 'pz') return q.secs ? t('pz_goal_t', { n: q.n + '×' + q.n, s: q.secs }) : t('pz_goal', { n: q.n + '×' + q.n });
    if (G.metric === 'mem') return q.done ? t('tr_goal_done') : q.secs ? t('tr_goal_err_t', { n: q.err, s: q.secs }) : t('tr_goal_err', { n: q.err });
    return t(g === 'booth' ? 'tr_goal_booth' : 'tr_goal_mm', { n: q });
  },
  // avalia uma partida contra a meta do próximo nível: { met, frac, left: texto }
  check(g, r, lv) {
    const G = this.D.games[g], q = G.goals[lv - 1], L = this.lvName(lv);
    if (G.metric === 'pct') { const need = Math.ceil(q * r.max - 1e-9); return { met: r.score >= need, frac: Math.min(1, r.score / need), left: t('tr_left_pct', { n: need - r.score, lv: L }) }; }
    if (G.metric === 'pz') { const okN = r.score >= q.n, okS = !q.secs || r.secs <= q.secs; return { met: okN && okS, frac: okN ? (q.secs ? Math.min(1, q.secs / Math.max(1, r.secs)) : 1) : Math.min(1, r.score / q.n), left: okN ? t('pz_left_t', { n: r.secs - q.secs, lv: L }) : t('pz_goal', { n: q.n + '×' + q.n }) }; }
    if (G.metric === 'score') return { met: r.score >= q, frac: Math.min(1, r.score / q), left: t('tr_left_score', { n: q - r.score, lv: L }) };
    if (G.metric === 'mem') {
      if (q.done) return { met: true, frac: 1, left: '' };
      const e = Math.max(0, r.err || 0), s = r.secs || 0, okE = e <= q.err, okS = !q.secs || s <= q.secs;
      return { met: okE && okS, frac: Math.min(1, (q.err + 1) / (e + 1)) * (q.secs ? Math.min(1, q.secs / Math.max(1, s)) : 1), left: !okE ? t('tr_left_err', { n: e - q.err, lv: L }) : t('tr_left_time', { n: s - q.secs, lv: L }) };
    }
    const n = (this.st().vr[g] || []).length; return { met: n >= q, frac: Math.min(1, n / q), left: t(g === 'booth' ? 'tr_left_booth' : 'tr_left_mm', { n: q - n, lv: L }) };
  },
  // ---------- fim de partida ----------
  done(g, r, root) {
    if (!this.D || !this.D.games[g]) return;
    const T = this.st(), S = T.g[g], daily = this.isDaily(g), out = { up: 0 };
    if (daily) this.dailyDone(g, r, root);
    const counts = !this.base(g) || S.lv === 0 || this.D.games[g].metric === 'var';   // dificuldade da partida = dificuldade do nível (no nível 0 a base é a mesma)
    if (counts && S.lv < 5) {
      let c = this.check(g, r, S.lv + 1);
      while (c.met && S.lv < 5) {
        S.lv++; S.p = 0; out.up++; this.ev('mestria_sobe', { j: g, n1: S.lv }); this.grant(g, S.lv);
        if (this.D.games[g].metric !== 'var' || S.lv >= 5) break; c = this.check(g, r, S.lv + 1);
      }
      if (S.lv < 5) { c = this.check(g, r, S.lv + 1); if (!out.up) S.p = Math.max(S.p || 0, c.frac); out.left = c.met ? '' : c.left; }
      Store.save();
    }
    if (root) this.box(g, root, out); else if (out.left && !out.up) toast('🗺️ ' + esc(out.left));
    if (out.up) setTimeout(() => this.levelPop(g, S.lv), root ? 900 : 300);
  },
  grant(g, lv) {
    const T = this.st();
    for (const r of this.rewardsOf(g, lv)) {
      const id = this.rid(r); if (T.got.includes(id)) continue; T.got.push(id);
      if (r.type === 'stars') addStars(r.n);
      else if (r.type === 'cover') { const c = this.coverDef(r.id); if (c.file && typeof Music !== 'undefined') Music.unlock(r.id, false); }
      else if (r.type === 'card') { const s = Store.get(); s.cards['tr-' + g] = (s.cards['tr-' + g] || 0) + 1; }
      else if (r.type === 'title') { if (!T.title) T.title = g; }
      this.ev('desbloqueio', { a: r.type, b: r.type === 'cover' || r.type === 'room' ? r.id : r.type === 'card' ? 'tr-' + g : g });
      this.queue.push(r);
    }
    Store.save();
  },
  lockedCovers() { if (!this.D) return []; return this.D.rewards.filter(r => r.type === 'cover' && this.coverDef(r.id).file && !(typeof Music !== 'undefined' && Music.owns(r.id))).sort((a, b) => a.lv - b.lv).map(r => ({ id: r.id, title: this.coverDef(r.id).title, hint: t('tr_lock_hint', { lv: this.lvName(r.lv), g: this.gname(r.g) }) })); },
  has(r) { return this.st().got.includes(this.rid(r)); },
  // caixa no fim da partida: nível, barra e "faltam X para Ouro" + recompensa que vem
  box(g, root, out) {
    const old = $('.trbox', root); if (old) old.remove();
    const S = this.st().g[g], nx = S.lv + 1;
    const nextR = nx <= 5 ? this.rewardsOf(g, nx).map(r => this.rwIco(r) + ' ' + this.rwLabel(r)).join(' · ') : '';
    const el = h(`<div class="trbox" style="--c1:${(GAMES.find(x => x.id === g) || {}).c1 || '#FF007F'}"><div class="trbox-h"><span class="trmed l${S.lv}">${TR_MED[S.lv]}</span><b class="sticker">${esc(S.lv ? this.lvName(S.lv) : t('tr_lv_0'))}</b><button type="button" class="btn small dark" data-go="trilha" data-arg="fim">🗺️ ${esc(t('tr_title'))}</button></div>
      ${nx <= 5 ? `<div class="trbar"><i style="width:${Math.round((S.p || 0) * 100)}%"></i></div><p class="trleft">${esc(out.up ? t('tr_next', { lv: this.lvName(nx) }) + ': ' + this.goalText(g, nx) : out.left || this.goalText(g, nx))}</p><p class="trnext">🎁 ${esc(nextR)}</p>` : `<p class="trleft">${esc(t('tr_maxed'))}</p>`}</div>`);
    const anchor = $(':scope > p', root); anchor ? anchor.after(el) : root.prepend(el);
  },
  levelPop(g, lv) {
    const rs = this.queue.splice(0); if (document.querySelector('.trpop')) document.querySelector('.trpop').remove();
    const harder = lv < 5 ? this.diffText(g, lv) : '';
    const rows = rs.map(r => {
      if (r.type === 'cover') { const c = this.coverDef(r.id); if (!c.file) return `<li>🎵 ${esc(t('tr_rw_soon'))}</li>`; return `<li class="trcov">${esc(t('tr_unlocked', { x: c.title }))} <button type="button" class="btn small yellow" data-pv="${esc(r.id)}">▶ ${esc(t('tr_listen'))}</button></li>`; }
      return `<li>${this.rwIco(r)} ${esc(t('tr_unlock_gen', { x: this.rwLabel(r) }))}</li>`;
    }).join('');
    const el = h(`<div class="lvup trpop" role="dialog" aria-live="polite"><div class="lvbox"><div class="lvico">${TR_MED[lv]}</div><b class="sticker">${esc(t('tr_up', { lv: this.lvName(lv), g: this.gname(g) }))}</b>${harder ? `<p class="trhard">⚡ ${esc(t('tr_harder', { d: harder }))}</p>` : ''}<ul class="trlist">${rows}</ul><button type="button" class="btn small dark trx">OK</button></div></div>`);
    document.body.appendChild(el); FX.confetti(110); Sfx.fanfare();
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 350); };
    let tm = setTimeout(close, 5200);
    el.addEventListener('click', e => { const pv = e.target.closest('[data-pv]'); if (pv) { clearTimeout(tm); tm = setTimeout(close, 10500); Music.preview(pv.dataset.pv); return; } if (e.target.closest('.trx') || e.target === el) { clearTimeout(tm); close(); } });
    const cv = rs.find(r => r.type === 'cover' && this.coverDef(r.id).file); if (cv) { clearTimeout(tm); tm = setTimeout(close, 10500); try { Music.preview(cv.id); } catch (e) { } }
  },
  // ---------- variedade (MegaMatch, Photo booth) ----------
  addVar(g, v) { const T = this.st(), a = T.vr[g] = T.vr[g] || []; if (v && !a.includes(v)) { a.push(v); if (a.length > 60) a.shift(); Store.save(); return true; } return false; },
  booth(stickers, box) { const u = [...new Set(stickers)].sort(); if (!u.length) { toast('🗺️ ' + esc(t('tr_booth_need'))); return; } this.addVar('booth', u.join('|').slice(0, 300)); this.done('booth', {}, null); },
  // ---------- desafio do dia ----------
  isDaily(g) { return !!(this.run && this.run.game === g && this.run.day === this.day()); },
  dailySeed(g) { return Seed.clean('dy' + this.day() + g); },
  dailyGames() { return TR_GAMES.filter(g => g !== 'booth'); },
  playDaily(g) {
    const seed = this.dailySeed(g); this.run = { game: g, day: this.day(), fresh: true };
    let v = null; if (g === 'quiz') { const er = ERAS[Seed.rng(seed, 'era').int(ERAS.length)]; v = 'e:' + er.id; }
    if (typeof Share !== 'undefined' && !Share.NOGAME.includes(g)) Share.next = { jogo: g, seed, v };
    go(g).then(() => { if (g === 'quiz' && v && current === 'quiz') { const b = $(`#s-quiz [data-e="${v.slice(2)}"]`); if (b) b.click(); } });
  },
  dailyDone(g, r, root) {
    const T = this.st(), first = !T.daily.s[g], perfect = !!r.perfect, mx = r.max || 0;
    if (first) {
      T.daily.s[g] = { p: r.score || 0, mx, pf: perfect ? 1 : 0 }; this.touchStreak();
      if (perfect && this.lastStars > 0) { addStars(this.lastStars); setTimeout(() => toast('🌟 ' + esc(t('tr_daily_perfect', { n: this.lastStars }))), 400); }
      this.ev('desafio_dia', { j: g, n1: r.score || 0, n2: mx, n3: perfect ? 1 : 0 });
    }
    const d = T.daily.s[g]; d.b = Math.max(d.b || 0, r.score || 0);
    Store.save();
    if (!root) return;
    const pt = x => g === 'megamatch' ? '✓' : x + (d.mx && g !== 'adivinhe' ? '/' + d.mx : '');
    const el = h(`<div class="trday"><b class="sticker">📅 ${esc(t('tr_daily'))} · ${esc(this.gname(g))}</b><p>${esc(first ? t('tr_daily_try') : t('tr_daily_training', { p: pt(d.p) }))}</p><p class="trbest">${esc(t('tr_daily_best', { p: pt(d.b) }))} · ${esc(t('tr_streak', { n: Store.get().streak || 1 }))}</p>${g === 'megamatch' ? '' : `<button type="button" class="btn yellow" data-trsh>⚔️ ${esc(t('tr_daily_share'))}</button>`}</div>`);
    const sb = $('[data-trsh]', el); if (sb) sb.onclick = () => this.shareDaily(g, d.p, d.mx);
    const anchor = $(':scope > p', root); anchor ? anchor.after(el) : root.prepend(el);
  },
  async shareDaily(g, p, mx) {
    const link = Share.link({ jogo: g, seed: this.dailySeed(g), pontos: p, max: g === 'adivinhe' ? undefined : mx, v: g === 'quiz' ? 'e:' + ERAS[Seed.rng(this.dailySeed(g), 'era').int(ERAS.length)].id : undefined });
    const tx = t('tr_daily_text', { p: p + (mx && g !== 'adivinhe' ? '/' + mx : ''), g: this.gname(g) });
    try { if (navigator.share) { await navigator.share({ title: 'MEGAKPOP', text: tx, url: link }); return; } } catch (e) { return; }
    if (await Share.copy(tx + ' ' + link)) toast('⚔️ ' + esc(t('sh_text_copied')));
  },
  touchStreak() { // o dia do desafio conta na sequência (igual ao presente diário do hub, se ainda não contou hoje)
    const s = Store.get(); if (s.lastDaily === todayKey()) return;
    const y = new Date(Date.now() - 864e5), yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    s.streak = s.lastDaily === yk ? s.streak + 1 : 1; s.lastDaily = todayKey(); s.freePack = true; Store.save(); addStars(20);
  },
  // ---------- tempo por pergunta (quiz, quem é quem) ----------
  timer(box, secs, onEnd) {
    const bar = $('.trtime i', box), scr = current; let left = secs * 1000, last = performance.now(), dead = false;
    const iv = setInterval(() => {
      const now = performance.now(), dt = now - last; last = now; if (dead) return;
      if (!bar || !bar.isConnected || current !== scr) { dead = true; clearInterval(iv); return; }
      if (document.hidden || document.querySelector('.modal,.lvup')) return;
      left -= dt; bar.style.width = Math.max(0, left / (secs * 10)) + '%'; bar.parentElement.classList.toggle('low', left < secs * 300);
      if (left <= 0) { dead = true; clearInterval(iv); onEnd(); }
    }, 100);
    return () => { dead = true; clearInterval(iv); };
  }
};
Trilha.ready = Trilha.load();

// ===== tela "Trilha da Fã" =====
Screens.trilha = {
  enter(el, from) {
    const T = Trilha.st(), D = Trilha.D, s = Store.get();
    Trilha.ev('trilha_aberta', { a: ['hub', 'perfil', 'fim'].includes(from) ? from : 'hub' });
    if (!D) { el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('tr_title'))}<div class="wrap center"><p>…</p></div>`; Trilha.ready.then(() => { if (current === 'trilha') go('trilha', from); }); return; }
    const dg = Trilha.dailyGames(), dn = dg.filter(g => T.daily.s[g]).length;
    const titles = TR_GAMES.filter(g => T.g[g].lv >= 5);
    const cards = TR_GAMES.map((g, i) => {
      const S = T.g[g], G = GAMES.find(x => x.id === g) || {}, nx = S.lv + 1;
      const rws = [1, 2, 3, 4, 5].map(lv => Trilha.rewardsOf(g, lv).map(r => { const ok = Trilha.has(r); return `<button type="button" class="trrw ${ok ? 'ok' : 'locked'}" data-hint="${esc(ok ? Trilha.rwLabel(r) : t('tr_lock_hint', { lv: Trilha.lvName(lv), g: Trilha.gname(g) }))}" title="${esc(ok ? '' : t('tr_lock_hint', { lv: Trilha.lvName(lv), g: Trilha.gname(g) }))}"><span class="trm">${TR_MED[lv]}</span>${ok ? Trilha.rwIco(r) : '🔒'} <span>${esc(Trilha.rwLabel(r))}</span></button>`; }).join('')).join('');
      const dd = T.daily.s[g], daily = g === 'booth' ? '' : `<button type="button" class="btn small ${dd ? 'dark' : 'yellow'}" data-trd="${g}">📅 ${esc(dd ? t('tr_daily_done', { p: g === 'megamatch' ? '✓' : dd.p + (dd.mx && g !== 'adivinhe' ? '/' + dd.mx : '') }) : t('tr_daily_play'))}</button>`;
      return `<div class="trg" style="--c1:${G.c1 || '#FF007F'};--c2:${G.c2 || '#2b0d4a'};animation-delay:${i * .04}s" data-g="${g}"><div class="trg-h"><span class="ico">${icoImg(G.k, G.ico || D.games[g].ico)}</span><b>${esc(Trilha.gname(g))}</b><span class="trmed l${S.lv}" title="${esc(S.lv ? Trilha.lvName(S.lv) : t('tr_lv_0'))}">${TR_MED[S.lv]} <small>${esc(S.lv ? Trilha.lvName(S.lv) : t('tr_lv_0'))}</small></span></div>
        ${nx <= 5 ? `<div class="trbar"><i style="width:${Math.round((S.p || 0) * 100)}%"></i></div><p class="trgoal">${esc(t('tr_next', { lv: Trilha.lvName(nx) }))}: ${esc(Trilha.goalText(g, nx))}</p><p class="trnext">🎁 ${esc(Trilha.rewardsOf(g, nx).map(r => Trilha.rwLabel(r)).join(' · '))}</p>` : `<p class="trgoal">${esc(t('tr_maxed'))}</p>`}
        <div class="trrws">${rws}</div><div class="row"><button type="button" class="btn small" data-go="${g}">▶ ${esc(t('play'))}</button>${daily}</div></div>`;
    }).join('');
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('tr_title'), from === 'perfil' ? 'profile' : 'hub')}<div class="wrap"><h2 class="title sticker">🗺️ ${esc(t('tr_title'))}</h2><p class="sub">${esc(t('tr_sub'))}</p>
      <div class="trtop panel"><div><b class="sticker">📅 ${esc(t('tr_daily'))}</b><p>${esc(t('tr_daily_sub'))}</p><p class="trbest">${esc(t('tr_daily_count', { n: dn, m: dg.length }))} · ${esc(t('tr_streak', { n: s.streak || 1 }))}</p></div>
      <div><b class="sticker">🏅 ${esc(t('tr_my_title'))}</b><div class="chips trtitles">${titles.length ? titles.map(g => `<button type="button" class="chip ${T.title === g ? 'on' : ''}" data-tt="${g}">${esc(t('trt_' + g))}</button>`).join('') : `<small class="muted">${esc(t('tr_title_hint'))}</small>`}</div></div></div>
      <div class="trgrid">${cards}</div></div>`;
    $$('[data-trd]', el).forEach(b => b.onclick = () => Trilha.playDaily(b.dataset.trd));
    $$('.trrw', el).forEach(b => b.onclick = () => toast((b.classList.contains('locked') ? '🔒 ' : '✓ ') + esc(b.dataset.hint)));
    $$('[data-tt]', el).forEach(b => b.onclick = () => { T.title = T.title === b.dataset.tt ? null : b.dataset.tt; Store.save(); $$('[data-tt]', el).forEach(x => x.classList.toggle('on', x.dataset.tt === T.title)); Sfx.sparkle(); });
  }
};

// ----- ganchos -----
{ // desafio do dia vale só na entrada pelo botão (jogar de novo = partida normal)
  const og = go;
  go = async function (name, arg) {
    const R = Trilha.run; if (R) { if (R.fresh && name === R.game) R.fresh = false; else if (name !== R.game || !R.fresh) Trilha.run = null; }
    return og.apply(this, arguments);
  };
  try { if (typeof Share !== 'undefined' && !Share.NOGAME.includes('trilha')) Share.NOGAME.push('trilha'); } catch (e) { }
}
{ // estrelas da última partida (o desafio perfeito dobra)
  const of = finishGame;
  finishGame = function (win, stars) { Trilha.lastStars = stars || 0; return of.apply(this, arguments); };
}
{ // minigames com tela de resultado comum
  const osr = showResult;
  showResult = function (el, o) {
    const r = osr.apply(this, arguments);
    try { Trilha.done(o.game, { score: o.score, max: o.max, err: o.err, secs: o.secs, perfect: o.game === 'memory' ? o.err === 0 : o.score >= o.max }, $('.result', el)); } catch (e) { console.warn('trilha', e); }
    return r;
  };
}
{ // MegaMatch (variedade de resultados) e Adivinhe o membro (pontos)
  const omm = Screens.megamatch.result;
  Screens.megamatch.result = function (el, box) {
    const r = omm.apply(this, arguments);
    try { const top = G2.cur && G2.cur.res && G2.cur.res[0]; if (top) { if (!Trilha.isDaily('megamatch') || !Trilha.st().daily.s.megamatch) Trilha.addVar('megamatch', top.id); Trilha.done('megamatch', { score: top.pct, max: 100 }, $('.result', box)); } } catch (e) { console.warn('trilha mm', e); }
    return r;
  };
  const oad = Screens.adivinhe.result;
  Screens.adivinhe.result = function (el, box, D, seed, plan, st) {
    const r = oad.apply(this, arguments);
    try { Trilha.done('adivinhe', { score: st.score, max: (Trilha.D && Trilha.D.games.adivinhe.max) || 1280, perfect: st.right === plan.length && st.log.every(x => !x.wrong) }, $('.result', box)); } catch (e) { console.warn('trilha ad', e); }
    return r;
  };
}
{ // hub: bloco da Trilha + medalha de nível em cada minigame
  const oh = Screens.hub.enter;
  Screens.hub.enter = function (el) {
    const r = oh.apply(this, arguments);
    try {
      const T = Trilha.st(), dg = Trilha.dailyGames(), dn = dg.filter(g => T.daily.s[g]).length;
      const grids = $$('.grid', el), world = grids[1];
      if (world) world.insertAdjacentHTML('afterbegin', `<button class="tile trtile" style="--c1:#FF007F;--c2:#3b0f6e" data-go="trilha" data-arg="hub"><span class="ico">🗺️</span><span>${esc(t('tr_title'))}</span><small>${esc(t('tr_hub_d'))}</small><span class="badge">📅 ${dn}/${dg.length}</span></button>`);
      if (grids[0]) $$('.tile[data-go]', grids[0]).forEach(b => { const g = b.dataset.go; if (T.g[g] && T.g[g].lv) b.insertAdjacentHTML('beforeend', `<span class="trtag" title="${esc(Trilha.lvName(T.g[g].lv))}">${TR_MED[T.g[g].lv]}</span>`); });
    } catch (e) { console.warn('trilha hub', e); }
    return r;
  };
}
{ // perfil: botão da Trilha + título
  const op = Screens.profile.enter;
  Screens.profile.enter = function (el) {
    const r = op.apply(this, arguments);
    try {
      if (Store.get().profile) {
        const T = Trilha.st(), tt = T.title ? t('trt_' + T.title) : '';
        $('.wrap', el).insertAdjacentHTML('afterbegin', `<div class="trprof panel"><span>🏅 <b>${esc(tt || t('tr_no_title'))}</b></span><button type="button" class="btn small" data-go="trilha" data-arg="perfil">🗺️ ${esc(t('tr_title'))}</button></div>`);
      }
    } catch (e) { console.warn('trilha perfil', e); }
    return r;
  };
  const oid = idCard;
  idCard = async function (W) {
    const cv = await oid.apply(this, arguments);
    try { const T = Trilha.st(); if (T.title) { const c = cv.getContext('2d'), k = cv.width / 840; stickerText(c, '🏅 ' + t('trt_' + T.title), cv.width - 24 * k, 92 * k, 20 * k, '#FFE500', 'right'); } } catch (e) { }
    return cv;
  };
}
{ // quarto: itens da Trilha liberados pelos níveis
  const orm = Screens.room.enter;
  Screens.room.enter = function (el) {
    ROOM_ITEMS.forEach(it => { if (it.tr) it.unlock = Trilha.has(it.tr) ? 0 : 999; });
    const r = orm.apply(this, arguments);
    try { ROOM_ITEMS.forEach(it => { if (!it.tr || !it.unlock) return; const b = $(`#tray [data-id="${it.id}"]`, el); if (b) b.title = t('tr_lock_hint', { lv: Trilha.lvName(it.tr.lv), g: Trilha.gname(it.tr.g) }); }); } catch (e) { }
    return r;
  };
}
{ // fotocard "Mestria": moldura especial por cima da lendária
  const oce = cardEl;
  cardEl = function (c) {
    const e = oce.apply(this, arguments);
    try { if (c && c.mestria) { e.classList.add('mestria'); e.insertAdjacentHTML('beforeend', `<span class="mst-rib">★ ${esc(t('tr_mestria'))} ★</span><span class="mst-ico">${(Trilha.D && Trilha.D.games[c.mestria].ico) || '👑'}</span>`); } } catch (x) { }
    return e;
  };
}
