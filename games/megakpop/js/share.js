'use strict';
// ===== MEGAKPOP · compartilhar, duelo de fãs, nível de fã, desafio da semana, MegaMatch =====
// API pública: Share.result({jogo,titulo,pontos,max,membro,extra,seed,...}) · Share.block(o) · Share.runFor(jogo) · Share.rng(jogo,salt). Ver README_share.md
const Share = {
  KNOW: ['guess', 'quiz', 'who', 'setlist', 'memory'],            // jogos legados semeados via Math.random
  NOGAME: ['open', 'group', 'profile', 'hub', 'dates', 'packs', 'album', 'room', 'ocean', 'dorama', 'play', 'booth', 'chant'],
  WEEKLY: ['quiz', 'who', 'setlist', 'memory', 'guess'],
  ch: null, run: null, next: null, cmap: new WeakMap(), fmt: 'feed',
  // ---------- link / desafio ----------
  base() { return (/^https?:$/.test(location.protocol) && !/^(localhost|127\.|192\.168\.|\[::1\])/.test(location.hostname)) ? location.origin + location.pathname : 'https://' + GAME_URL + '/'; },
  me() { return (Store.get().profile || {}).nick || 'ARMY'; },
  gname(j) { const k = 'g_' + j; const v = t(k); return v === k ? j : v; },
  parse() {
    try {
      const q = new URLSearchParams(location.search), j = q.get('desafio');
      if (!j || !/^[a-z0-9_-]{1,24}$/i.test(j)) return null;
      const num = k => { const v = q.get(k); return v !== null && /^\d{1,6}$/.test(v) ? +v : null; };
      const m = q.get('m'), v = q.get('v');
      return { jogo: j.toLowerCase(), seed: Seed.clean(q.get('seed')) || null, p: num('p'), mx: num('mx'), de: (q.get('de') || '').replace(/[<>"'&\u0000-\u001f]/g, '').slice(0, 16), m: MEMBERS.some(x => x.id === m) ? m : null, v: v && /^[ec]:[\w .-]{1,24}$/.test(v) ? v : null, wk: q.get('wk') === '1', played: false };
    } catch (e) { return null; }
  },
  link(o) {
    const run = this.run && this.run.jogo === o.jogo ? this.run : {}, seed = o.seed || run.seed, v = o.v || run.v;
    const u = new URLSearchParams();
    u.set('utm_source', 'megakpop_share'); u.set('utm_medium', String(o.jogo || 'geral').replace(/[^a-z0-9_-]/gi, '').slice(0, 24)); if (window.parent !== window) u.set('utm_campaign', 'hub');
    if (o.jogo && o.jogo !== 'carteirinha' && o.jogo !== 'carta') {
      u.set('desafio', o.jogo); if (seed) u.set('seed', seed);
      if (typeof o.pontos === 'number') u.set('p', Math.round(o.pontos)); if (typeof o.max === 'number') u.set('mx', Math.round(o.max));
      if (o.membro) u.set('m', memberOf(o.membro).id); if (v) u.set('v', v); if (o.weekly || run.weekly) u.set('wk', '1');
      if (o.r != null && /^[\w-]{1,40}$/.test(String(o.r))) u.set('r', String(o.r));
      u.set('de', this.me().slice(0, 16));
    }
    u.set('lang', I18N.lang);
    return this.base() + '?' + u.toString();
  },
  // ---------- semente (PRNG determinístico) ----------
  runFor(jogo) { if (!this.run || this.run.jogo !== jogo) this.run = { jogo, seed: Seed.make() }; return this.run; },
  rng(jogo, salt = '') { return Seed.rng(this.runFor(jogo).seed, salt); },
  seedRandom(s) { Math.random = Seed.rng(s, 'legacy'); },
  restoreRandom() { Math.random = NATIVE_RANDOM; },
  startRun(name) {
    this.restoreRandom();
    if (this.NOGAME.includes(name)) { if (name !== 'play') this.run = null; return; }
    let r = this.next; this.next = null;
    if (!r || r.jogo !== name) r = { jogo: name, seed: Seed.make() };
    this.run = r; // a semente só vale quando a tela entra (depois da cortina), ver wrapper de enter abaixo
  },
  // ---------- semana ----------
  week() {
    const d = new Date(); d.setHours(0, 0, 0, 0); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3);
    const y = d.getFullYear(), j1 = new Date(y, 0, 4), n = 1 + Math.round(((d - j1) / 864e5 - 3 + ((j1.getDay() + 6) % 7)) / 7);
    const game = this.WEEKLY[(y * 53 + n) % this.WEEKLY.length];
    return { key: y + '-W' + String(n).padStart(2, '0'), seed: 'wk' + y + 'w' + n, game, v: game === 'quiz' ? 'c:BTS' : null };
  },
  weekRec() { const s = Store.get(), w = this.week(); s.weekly = s.weekly || {}; return s.weekly[w.key] || (s.weekly[w.key] = { game: w.game, best: null, max: 0, n: 0 }); },
  playWeekly() { const w = this.week(); this.next = { jogo: w.game, seed: w.seed, v: w.v, weekly: true }; go(w.game); },
  // ---------- nível de fã ----------
  fan() { const f = Store.get().fan || { r: 0, n: 0 }; return f; },
  pct() { const f = this.fan(); return f.n ? Math.round(f.r / f.n * 100) : 0; },
  level() { const f = this.fan(), p = this.pct(); return f.n >= 90 && p >= 82 ? 3 : f.n >= 40 && p >= 65 ? 2 : f.n >= 15 && p >= 45 ? 1 : 0; },
  lvName(l = this.level()) { return t('lv_' + l); },
  lvLine() { return t('lv_line', { l: this.lvName(), n: this.pct() }); },
  levelUp(l) {
    const el = h(`<div class="lvup"><div class="lvbox"><div class="lvico">${['🌱', '⭐', '💜', '👑'][l]}</div><b class="sticker">${esc(t('lv_up', { l: this.lvName(l) }))}</b></div></div>`);
    document.body.appendChild(el); FX.confetti(120); Sfx.fanfare(); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000);
    el.onclick = () => el.remove();
  },
  // ---------- imagem (canvas) ----------
  img(src) { this._im = this._im || {}; return this._im[src] || (this._im[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; })); },
  async card(o, fmt = 'feed') {
    const W = 1080, H = fmt === 'story' ? 1920 : 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const mid = o.membro || (Store.get().profile || {}).member, m = memberOf(mid), F = getComputedStyle(document.body).fontFamily;
    const g = c.createLinearGradient(0, 0, W * .6, H); g.addColorStop(0, o.color || m.color); g.addColorStop(.5, '#2b0d4a'); g.addColorStop(1, '#080808'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rg = c.createRadialGradient(W / 2, H * .5, 40, W / 2, H * .5, W * .8); rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    const rn = Seed.rng(o.seed || String(o.titulo || 'x'), 'card');
    for (let i = 0; i < 80; i++) { c.fillStyle = rn.pick(['#FFE500', '#FF85C5', '#fff', '#8955F7']); c.globalAlpha = rn.range(.25, .85); c.beginPath(); c.arc(rn() * W, rn() * (H - 120), rn.range(2, 8), 0, 7); c.fill(); } c.globalAlpha = 1;
    const yo = fmt === 'story' ? 190 : 0;
    const logo = await logoImg(); if (logo) { const lw = 300, lh = lw * logo.height / logo.width; c.drawImage(logo, (W - lw) / 2, 10 + yo, lw, lh); }
    stickerText(c, t('sh_fan', { nick: (Store.get().profile || {}).nick || 'ARMY' }), W / 2, 328 + yo, 46, '#FFE500');
    // dupla (MegaMatch): dois membros lado a lado
    if (o.duo) {
      const { a, b } = o.duo; const ys = 400 + yo, hh = H - 560 - ys - 100;
      for (const [side, who] of [[-1, a], [1, b]]) {
        const mm = memberOf(who.m), im = ART.membros.includes(mm.id) ? await this.img('img/membros/' + mm.id + '/feliz.webp') : null, cx = W / 2 + side * 250;
        if (im) { const s = Math.min(480 / im.width, hh / im.height); await this.sticker(c, im, cx - im.width * s / 2, ys + hh - im.height * s, im.width * s, im.height * s); } else { c.fillStyle = mm.color; c.strokeStyle = '#000'; c.lineWidth = 10; c.beginPath(); c.arc(cx, ys + hh / 2, 150, 0, 7); c.fill(); c.stroke(); }
        stickerText(c, who.nick.slice(0, 14), cx, ys + hh + 44, 40); stickerText(c, '💜 ' + mm.name, cx, ys + hh + 96, 36, '#FFE500');
      }
      stickerText(c, '💜', W / 2, ys + hh * .5, 120);
      c.font = `900 50px ${F}`; c.fillStyle = '#fff'; c.textAlign = 'center'; wrapText(c, o.duo.txt, W / 2, H - 470, W - 180, 62);
    } else {
      stickerText(c, o.titulo || '', W / 2, 382 + yo, o.titulo && o.titulo.length > 22 ? 50 : 62);
      const im = ART.membros.includes(m.id) ? await this.img('img/membros/' + m.id + '/' + (o.expr || (o.win === false ? 'feliz' : 'comemorando')) + '.webp') : null, ay = 425 + yo, ah = H - 560 - ay;
      if (im) { const s = Math.min(760 / im.width, ah / im.height); await this.sticker(c, im, (W - im.width * s) / 2, ay + ah - im.height * s, im.width * s, im.height * s); }
      else { c.fillStyle = m.color; c.strokeStyle = '#000'; c.lineWidth = 12; c.beginPath(); c.arc(W / 2, ay + ah / 2, 190, 0, 7); c.fill(); c.stroke(); stickerText(c, '💜', W / 2, ay + ah / 2, 150); }
      stickerText(c, '💜 ' + m.name, W / 2, ay + ah + 30, 44, '#fff');
      let big = o.big; if (big == null && typeof o.pontos === 'number') big = o.pontos + (o.max ? '/' + o.max : (o.pct ? '%' : ''));
      if (big != null) { c.save(); c.translate(W / 2, H - 415); c.rotate(-.03); stickerText(c, String(big), 0, 0, String(big).length > 7 ? 110 : 150, '#FFE500'); c.restore(); }
      c.font = `800 40px ${F}`; c.fillStyle = '#fff'; c.textAlign = 'center';
      let y = H - 318; const lines = (o.lines || []).concat(o.extra && typeof o.extra === 'string' && !/</.test(o.extra) ? [o.extra] : []);
      for (const l of lines.slice(0, 2)) { y = wrapText(c, l, W / 2, y, W - 200, 48) + 52; }
    }
    // nível de fã
    if (Store.get().fan && Store.get().fan.n) { c.fillStyle = 'rgba(0,0,0,.6)'; roundRect(c, 70, H - 238, W - 140, 66, 33); c.fill(); c.strokeStyle = '#FF007F'; c.lineWidth = 4; c.stroke(); c.font = `900 33px ${F}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👑 ' + this.lvLine(), W / 2, H - 205); }
    // chamada de competição
    c.save(); c.translate(W / 2, H - 135); c.rotate(-.025); c.fillStyle = '#FF007F'; c.strokeStyle = '#000'; c.lineWidth = 8; roundRect(c, -380, -34, 760, 68, 34); c.fill(); c.stroke(); c.restore();
    stickerText(c, (o.duo ? t('mm_duo') : o.jogo === 'carteirinha' || o.jogo === 'carta' ? '💜 ARMY' : t('sh_beat')), W / 2, H - 135 - 2, 40, '#fff');
    drawFooter(c, W, H); return cv;
  },
  async sticker(c, im, x, y, w, hh) { // contorno branco de adesivo
    const off = document.createElement('canvas'); off.width = Math.ceil(w) + 40; off.height = Math.ceil(hh) + 40; const o = off.getContext('2d');
    o.drawImage(im, 20, 20, w, hh); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#fff'; o.fillRect(0, 0, off.width, off.height);
    for (let a = 0; a < 16; a++) { const r = 9, dx = Math.cos(a * Math.PI / 8) * r, dy = Math.sin(a * Math.PI / 8) * r; c.drawImage(off, x - 20 + dx, y - 20 + dy); }
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24; c.drawImage(im, x, y, w, hh); c.shadowBlur = 0;
  },
  // ---------- texto ----------
  text(o, kind) {
    const hash = '#MEGAKPOP #ARMY #BTS';
    let tx;
    if (o.texto) tx = o.texto;
    else if (kind === 'challenge') tx = t('sh_t_ch', { p: o.pontos != null ? o.pontos : '', g: o.titulo || this.gname(o.jogo) });
    else if (o.compat) tx = t('sh_t_match', { p: o.pontos, m: memberOf(o.membro).name });
    else if (o.jogo === 'carteirinha') tx = Store.get().fan && Store.get().fan.n ? t('sh_t_lv', { l: this.lvName() }) : t('sh_t_id');
    else if (o.jogo === 'dorama') tx = t('sh_t_dorama', { x: o.extraTxt || o.titulo, g: o.gtitulo || '' });
    else if (o.jogo === 'carta') tx = t('sh_t_card', { x: o.titulo || '' });
    else if (typeof o.pontos === 'number') tx = t('sh_t_game', { p: o.pontos + (o.max ? '/' + o.max : (o.pct ? '%' : '')), g: o.titulo || this.gname(o.jogo) });
    else tx = t('sh_t_generic');
    return tx + ' ' + hash;
  },
  // ---------- recompensas ----------
  reward(o) {
    const s = Store.get(); s.shares = (s.shares || 0) + 1; let msg = '';
    if (s.shareDay !== todayKey()) {
      s.shareDay = todayKey(); addStars(15); msg = t('sh_reward', { n: 15 });
      if (!s.cards['x-army-share']) { s.cards['x-army-share'] = 1; setTimeout(() => { toast('🃏 ' + t('sh_card')); FX.confetti(60); }, 900); } else s.cards['x-army-share']++;
    }
    const MS = { 3: 20, 10: 40, 30: 80 }; if (MS[s.shares]) { addStars(MS[s.shares]); setTimeout(() => { toast('🏅 ' + t('sh_ach', { n: MS[s.shares] })); FX.confetti(80); }, 1600); }
    Store.save(); if (msg) toast('💜 ' + msg); $$('.sh-count').forEach(e => e.textContent = t('sh_count', { n: s.shares }));
    if (o && o.jogo === 'carteirinha') Store.set('sharedCard', true);
    Hub.send('compartilhou');
  },
  async copy(txt) { try { await navigator.clipboard.writeText(txt); return true; } catch (e) { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { } ta.remove(); return ok; } },
  async canvasFor(o, fmt) { if (o.canvas && fmt === 'feed') return o.canvas; if (o.canvas && !o.canvas._o) return o.canvas; return this.card(o.canvas ? o.canvas._o : o, fmt); },
  async act(kind, o) {
    const link = this.link(o), cname = 'megakpop-' + (o.jogo || 'geral');
    try {
      if (kind === 'copy') { if (await this.copy(link)) toast('🔗 ' + t('sh_copied')); this.reward(o); return; }
      if (kind === 'challenge') {
        const tx = this.text(o, 'challenge');
        if (navigator.share) { await navigator.share({ title: 'MEGAKPOP', text: tx, url: link }); this.reward(o); }
        else { await this.copy(tx + ' ' + link); toast('⚔️ ' + t('sh_text_copied')); this.reward(o); }
        return;
      }
      const cv = await this.canvasFor(o, this.fmt), tx = this.text(o, 'share');
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const file = new File([blob], cname + '-' + this.fmt + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'MEGAKPOP', text: tx + ' ' + link }); }
      else if (kind === 'download' || true) { // sem Web Share com arquivo: baixa a imagem e copia texto + link
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        await this.copy(tx + ' ' + link); toast('📥 ' + t('sh_saved'));
      }
      this.reward(o);
    } catch (e) { /* cancelado pela usuária */ }
  },
  // ---------- bloco visível ----------
  block(o) {
    const s = Store.get(), cmp = !!o.compat || o.jogo === 'megamatch';
    const ch = this.ch && this.ch.jogo === o.jogo && this.ch.played !== 'x' ? this.ch : null;
    let duel = '';
    if (ch && o.kind === 'game' && ch.p != null && typeof o.pontos === 'number' && this.run && this.run.duel) {
      const a = o.pontos, b = ch.p, d = Math.abs(a - b), n = ch.de || t('du_anon');
      const msg = a > b ? t('du_win', { d }) : a < b ? t('du_lose', { n: esc(n), d }) : t('du_tie');
      duel = `<div class="duel ${a > b ? 'w' : a < b ? 'l' : 'e'}"><b class="sticker duel-t">⚔️ ${esc(t('du_title'))}</b><div class="duel-sc"><div><small>${esc(t('du_you'))}</small><strong>${a}</strong></div><i>VS</i><div><small>${esc(n)}</small><strong>${b}</strong></div></div><p>${esc(msg)}</p>
        <div class="row"><button class="btn yellow small" data-rev>↻ ${esc(t('du_rematch'))}</button><button class="btn small" data-again>⚔️ ${esc(t('du_again'))}</button></div></div>`;
    }
    let cmpTxt = '';
    if (cmp && this.ch && this.ch.jogo === o.jogo && this.ch.m && o.membro) {
      const same = this.ch.m === memberOf(o.membro).id, A = memberOf(o.membro), B = memberOf(this.ch.m);
      cmpTxt = same ? t('mm_same', { m: A.name }) : t('mm_diff', { a: A.name, b: B.name });
      o = Object.assign({}, o, { duo: { a: { nick: this.me(), m: A.id }, b: { nick: this.ch.de || t('du_anon'), m: B.id }, txt: cmpTxt } });
    }
    const wk = o.weekly || (this.run && this.run.jogo === o.jogo && this.run.weekly);
    if (!o.titulo && o.kind === 'game' && o.jogo) o = Object.assign({}, o, { titulo: this.gname(o.jogo) });
    const el = h(`<div class="sharebox"><div class="sh-glow"></div>${duel}${cmpTxt ? `<p class="cmpline sticker">${esc(cmpTxt)}</p>` : ''}${wk ? `<p class="wkline">🗓️ ${esc(t('wk_title'))}</p>` : ''}
      <h3 class="sh-title sticker">${esc(t('sh_title'))}</h3><div class="sh-prev"><span class="sh-load">💜</span></div>
      <div class="sh-fmt"><button type="button" data-f="feed" class="on">${esc(t('sh_feed'))} 4:5</button><button type="button" data-f="story">${esc(t('sh_story'))} 9:16</button></div>
      <div class="row sh-btns"><button class="btn big sh-go" type="button">📤 ${esc(t('sh_share'))}</button><button class="btn yellow sh-ch" type="button">${cmp ? '💜 ' + esc(t('mm_compare')) : '⚔️ ' + esc(t('sh_challenge'))}</button><button class="btn dark small sh-cp" type="button">🔗 ${esc(t('sh_copy'))}</button></div>
      <p class="muted sh-hint">${esc(t('sh_hint'))} · <span class="sh-count">${esc(t('sh_count', { n: s.shares || 0 }))}</span></p></div>`);
    const prev = $('.sh-prev', el); let cvEl = null;
    const draw = async () => { const cv = await this.canvasFor(o, this.fmt); if (cvEl) cvEl.remove(); cvEl = cv; cv.className = 'sh-cv ' + this.fmt; $('.sh-load', prev)?.remove(); prev.appendChild(cv); };
    setTimeout(draw, 60);
    $$('.sh-fmt button', el).forEach(b => b.onclick = () => { this.fmt = b.dataset.f; $$('.sh-fmt button', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $('.sh-go', el).onclick = () => this.act('share', o); $('.sh-ch', el).onclick = () => this.act('challenge', o); $('.sh-cp', el).onclick = () => this.act('copy', o);
    const rev = $('[data-rev]', el); if (rev) rev.onclick = () => { this.next = { jogo: o.jogo, seed: this.run.seed, v: this.run.v, duel: true, weekly: this.run.weekly }; go(o.jogo); };
    const ag = $('[data-again]', el); if (ag) ag.onclick = () => this.act('challenge', o);
    if (!RM) setTimeout(() => FX.at($('.sh-go', el), 16, { speed: 7 }), 500);
    return el;
  },
  result(o) { // API pública: abre o painel de compartilhar em um modal
    o = Object.assign({ kind: 'game' }, o);
    const md = h(`<div class="modal"><div class="panel shpanel"><button class="btn dark small shx" type="button" aria-label="${esc(t('mp_close'))}">✕</button></div></div>`);
    $('.panel', md).appendChild(this.block(o)); document.body.appendChild(md);
    $('.shx', md).onclick = () => md.remove(); md.addEventListener('click', e => { if (e.target === md) md.remove(); });
    return md;
  },
  // ---------- banners (desafio recebido, desafio da semana) ----------
  chBanner(withBtn = true) {
    const ch = this.ch; if (!ch || ch.played) return null;
    const n = ch.de || t('du_anon'), g = this.gname(ch.jogo);
    const el = h(`<div class="chbanner"><div class="chm"></div><div class="cht"><b class="sticker">⚔️ ${esc(t('du_title'))}</b><p>${esc(ch.p != null ? t('du_banner', { n, p: ch.p, pts: t('sh_pts'), g }) : t('du_banner0', { n, g }))}</p>${withBtn ? `<button class="btn yellow small" type="button">${esc(t('ch_accept'))}</button>` : ''}</div></div>`);
    if (ch.m) $('.chm', el).appendChild(memberEl(ch.m, 'confiante', 84, false));
    const b = $('button', el); if (b) b.onclick = () => this.accept();
    return el;
  },
  accept() {
    const ch = this.ch; if (!ch) return; ch.played = true;
    if (!Store.get().profile) { go('group'); return; }
    this.next = { jogo: ch.jogo, seed: ch.seed || Seed.make(), v: ch.v, duel: true, weekly: ch.wk }; go(ch.jogo);
  },
  wkBanner() {
    const w = this.week(), r = this.weekRec(), g = this.gname(w.game);
    const hist = Object.entries(Store.get().weekly || {}).sort().reverse().slice(0, 6).map(([k, v]) => `${k}: ${v.best == null ? '-' : v.best + (v.max ? '/' + v.max : '')}`).join(' · ');
    const el = h(`<div class="wkbox"><div><b class="sticker">🗓️ ${esc(t('wk_title'))}: ${esc(g)}</b><p>${esc(t('wk_sub'))}</p><p class="wkbest">${esc(r.best == null ? t('wk_none') : t('wk_best', { p: r.best + (r.max ? '/' + r.max : '') }))}</p>${hist ? `<small class="muted">${esc(t('wk_hist'))}: ${esc(hist)}</small>` : ''}</div><button class="btn yellow small" type="button">▶ ${esc(t('wk_play'))}</button></div>`);
    $('button', el).onclick = () => this.playWeekly(); return el;
  },
  levelBadge() { const f = this.fan(); return h(`<div class="lvbadge" title="${esc(this.lvLine())}"><span>${['🌱', '⭐', '💜', '👑'][this.level()]}</span><b>${esc(this.lvName())}</b><small>${f.n ? this.pct() + '%' : '–'}</small></div>`); }
};
Share.ch = Share.parse();
Share.KNOW.forEach(g => { const sc = Screens[g]; if (!sc || !sc.enter) return; const oe = sc.enter; sc.enter = function (...a) { if (Share.run && Share.run.jogo === g) Share.seedRandom(Share.run.seed + (Share.run.v || '')); return oe.apply(this, a); }; });

// ----- cartas: a carta exclusiva do compartilhamento não sai nos pacotes -----
try {
  CARDS.push({ id: 'x-army-share', m: 'ot7', era: ERAS[ERAS.length - 1].id, r: 2, excl: 1 });
  const orc = rollCard; rollCard = function () { let c, n = 0; do { c = orc(); } while (c.excl && ++n < 20); return c; };
} catch (e) { }
{ const oce = cardEl; cardEl = function (c, o) { const e = oce(c, o); try { if (c && c.id) Share.cmap.set(e, c); } catch (x) { } return e; }; }

// ----- partículas não consomem a sequência semeada -----
['burst', 'confetti'].forEach(k => { const o = FX[k]; FX[k] = function (...a) { const r = Math.random; Math.random = NATIVE_RANDOM; try { return o.apply(this, a); } finally { Math.random = r; } }; });

// ----- legado: shareCanvas/resultCard passam a usar o novo painel viral -----
resultCard = async function ({ title, big, lines = [], member, color } = {}) {
  const o = { jogo: 'geral', kind: 'generic', titulo: title, big, lines, membro: member, color };
  const cv = await Share.card(o, 'feed'); cv._o = o; return cv;
};
shareCanvas = async function (cv, name = 'megakpop') {
  const j = (String(name).replace(/^megakpop-/, '') || 'geral');
  const o = Object.assign({ jogo: j, kind: 'generic', canvas: cv }, cv._o || {}, { jogo: j, canvas: cv });
  Share.result(o);
};

// ----- resultado dos minigames -----
{
  const osr = showResult;
  showResult = function (el, o) {
    const lvBefore = Share.level();
    osr.call(this, el, o);
    try {
      const s = Store.get(), run = Share.run && Share.run.jogo === o.game ? Share.run : null;
      if (Share.KNOW.includes(o.game)) { s.fan = s.fan || { r: 0, n: 0 }; s.fan.r += Math.max(0, o.score); s.fan.n += Math.max(1, o.max); Store.save(); }
      const wk = !!(run && run.weekly);
      if (wk) { const r = Share.weekRec(); r.n++; r.max = o.max; if (r.best == null || o.score > r.best) r.best = o.score; Store.save(); toast('🗓️ ' + t('wk_saved', { p: o.score + '/' + o.max })); }
      const box = $('.result', el); const old = $('#rshare', el); if (old) old.remove();
      if (box) { const cta = h(`<div class="row"><button class="btn big sh-cta" type="button">💜 ${esc(t('sh_title'))}</button></div>`); const anchor = $('#rcomp', box) || box.lastElementChild; box.insertBefore(cta, anchor); $('button', cta).onclick = () => { const b = $('.sharebox', box); if (b) b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }; }
      if (box) box.appendChild(Share.block({ jogo: o.game, kind: 'game', pontos: o.score, max: o.max, win: o.win, membro: s.profile.member, weekly: wk, seed: run && run.seed, v: run && run.v }));
      const lvA = Share.level(); if (lvA > lvBefore) setTimeout(() => Share.levelUp(lvA), 700);
      if (run && Share.ch && Share.ch.jogo === o.game) Share.ch.played = true;
    } catch (e) { console.warn('share', e); }
    Share.restoreRandom();
  };
}
// ----- dorama (final) -----
if (typeof Screens !== 'undefined' && Screens.play && Screens.play.ending) {
  const oe = Screens.play.ending;
  Screens.play.ending = function (el, c, cast) {
    oe.call(this, el, c, cast);
    try {
      const f = c.final, panel = $('.ending', el); if (!panel) return;
      const old = $('#eshare', el); if (old) old.remove();
      const medal = { melhor: '🏆', bom: '💜', neutro: '🌙', pior: '🌧️' }[f.tipo] || '💜', ft = Dorama.fill(f.titulo), gt = Dorama.data.titulo.split('—')[0].trim();
      panel.appendChild(Share.block({ jogo: 'dorama', kind: 'dorama', titulo: gt, big: medal, lines: [ft], extraTxt: ft, gtitulo: gt, membro: Dorama.ep, win: f.tipo !== 'pior' }));
    } catch (e) { console.warn('share dorama', e); }
  };
}
// ----- carteirinha -----
if (Screens.profile && Screens.profile.showCard) {
  const osc = Screens.profile.showCard;
  Screens.profile.showCard = async function (el, first) {
    await osc.call(this, el, first);
    try { const out = $('#cardout', el); const b = $('#c-share', out); if (b) b.remove(); out.appendChild(Share.block({ jogo: 'carteirinha', kind: 'id', titulo: 'ARMY ID', big: Share.level() > 0 || Share.fan().n ? Share.lvName() : '💜', lines: [Share.lvLine()] })); } catch (e) { }
  };
  const oid = idCard;
  idCard = async function (W) {
    const cv = await oid(W); try {
      const c = cv.getContext('2d'), k = cv.width / 840, F = getComputedStyle(document.body).fontFamily;
      c.fillStyle = '#FF007F'; c.strokeStyle = '#000'; c.lineWidth = 3 * k; roundRect(c, 310 * k, cv.height - 84 * k, 500 * k, 34 * k, 17 * k); c.fill(); c.stroke();
      c.font = `900 ${19 * k}px ${F}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👑 ' + Share.lvLine(), 560 * k, cv.height - 67 * k);
    } catch (e) { } return cv;
  };
}
// ----- pacotes: carta rara ganha o bloco -----
{
  let tm = 0;
  const check = () => {
    const root = $('#s-packs'); if (!root || $('.sharebox', root)) return;
    let best = null; $$('.flip.open .pc', root).forEach(p => { const c = Share.cmap.get(p); if (c && c.r >= 2 && (!best || c.r > best.r)) best = c; });
    if (!best) return;
    const stage = $('#stage', root); if (!stage) return;
    const m = best.m === 'ot7' ? 'ot7' : best.m, era = ERAS.find(e => e.id === best.era);
    stage.after(Share.block({ jogo: 'carta', kind: 'card', titulo: t('r_' + RARITIES[best.r]) + ' · ' + (era ? era.name : ''), big: '★'.repeat(best.r + 1), membro: m === 'ot7' ? undefined : m, lines: [best.m === 'ot7' ? 'BTS' : memberOf(best.m).name] }));
  };
  new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(check, 400); }).observe($('#s-packs'), { subtree: true, attributes: true, attributeFilter: ['class'] });
}
// ----- roteamento: semente por jogo, banners, nível, quiz automático -----
document.addEventListener('click', e => {
  if (current !== 'quiz' || !Share.run) return; const b = e.target.closest && e.target.closest('#s-quiz [data-e],#s-quiz [data-c]'); if (!b) return;
  const v = b.dataset.e ? 'e:' + b.dataset.e : 'c:' + b.dataset.c; Share.run.v = v; Share.seedRandom(Share.run.seed + v);
}, true);
{
  const og = go;
  go = async function (name, arg) {
    Share.startRun(name);
    const r = await og(name, arg);
    try {
      if (name === 'hub') { const w = $('#s-hub .wrap'); if (w) { const bn = Share.chBanner(); if (bn) w.prepend(bn); w.prepend(Share.wkBanner()); const tb = $('#s-hub .topbar .pill'); if (tb && !$('#s-hub .lvbadge')) tb.before(Share.levelBadge()); } }
      else if (name === 'open') { const bn = Share.chBanner(!!Store.get().profile); if (bn) { bn.classList.add('onopen'); $('#s-open').appendChild(bn); } }
      else if (Share.run && Share.run.duel && !Share.run.started && name === 'quiz' && Share.run.v) {
        Share.run.started = true; const b = $(`#s-quiz [data-${Share.run.v[0]}="${(window.CSS && CSS.escape) ? CSS.escape(Share.run.v.slice(2)) : Share.run.v.slice(2)}"]`); if (b) b.click();
      }
      if (name === 'profile') { const tb = $('#s-profile .topbar .pill'); if (tb && !$('#s-profile .lvbadge')) tb.before(Share.levelBadge()); }
    } catch (e) { console.warn('share go', e); }
    return r;
  };
}
