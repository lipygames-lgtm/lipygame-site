'use strict';
// ===== MEGAKPOP · player de música (covers liberados pelo dono) =====
// Áudio por streaming SOB DEMANDA: <audio preload="none"> e src só no 1º play. Nada de áudio no carregamento inicial.
const MUSIC_TRACKS = [
  { id: 'seven', file: 'audio/seven.mp3', title: 'Seven (Jung Kook)', c1: '#FF5A36', c2: '#7a1f0c', ico: '7️⃣' },
  { id: 'butter', file: 'audio/butter.mp3', title: 'Butter', c1: '#FFE500', c2: '#b8860b', ico: '🧈' },
  { id: 'fake-love', file: 'audio/fake-love.mp3', title: 'FAKE LOVE', c1: '#8955F7', c2: '#1b0a3d', ico: '🖤' },
  { id: 'savage-love', file: 'audio/savage-love.mp3', title: 'Savage Love', c1: '#FF007F', c2: '#5e0030', ico: '🌹' },
  { id: 'id-do-it-all', file: 'audio/id-do-it-all.mp3', title: "I'd do it all (Burn the Stage)", c1: '#2EC4B6', c2: '#0b4a44', ico: '🎬' },
  { id: 'no-more-dream', file: 'audio/no-more-dream.mp3', title: 'No More Dream', c1: '#FFB800', c2: '#6b3e00', ico: '🌙' },
  { id: 'go-go', file: 'audio/go-go.mp3', title: 'GO GO', c1: '#FF4FA3', c2: '#6b1d48', ico: '💣' }
];
// ---- covers liberados (Trilha da Fã, data/trilha.json): jogadora NOVA começa com 3; quem já jogava mantém todos (migração única) ----
const COVERS_START = ['butter', 'seven', 'no-more-dream'];
function coversOwned() {
  const s = Store.get();
  if (!Array.isArray(s.covers)) { const old = s.plays > 0 || Object.keys(s.cards || {}).length > 0 || Object.keys(s.best || {}).length > 0 || !!s.profile; s.covers = old ? MUSIC_TRACKS.map(x => x.id) : COVERS_START.slice(); s.coversOld = old ? 1 : 0; Store.save(); }
  return s.covers;
}
const Music = {
  TR: MUSIC_TRACKS.slice(), KEY: 'megakpop.music.v1',
  st: { idx: 0, vol: .7, shuffle: false, repeat: 1, userPaused: false, fav: -1 },
  au: null, want: false, holds: new Set(), autoPaused: false, hist: [], duckT: 0, duckOn: false, ready: false, expanded: false, seeking: false,
  // ---- estado ----
  load() { try { Object.assign(this.st, JSON.parse(localStorage.getItem(this.KEY)) || {}); } catch (e) { } this.st.idx = Math.min(Math.max(+this.st.idx || 0, 0), this.TR.length - 1); this.st.vol = Math.min(1, Math.max(0, +this.st.vol)); },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.st)); } catch (e) { } },
  cur() { return this.TR[this.st.idx]; },
  // lista do player = covers liberados, na ordem de MUSIC_TRACKS; troca de lista preserva faixa atual e favorita pelo id
  rebuild() {
    const curId = this.TR[this.st.idx] && this.TR[this.st.idx].id, favId = this.st.fav >= 0 && this.TR[this.st.fav] ? this.TR[this.st.fav].id : null, own = coversOwned();
    this.TR = MUSIC_TRACKS.filter(x => own.includes(x.id) && x.file); if (!this.TR.length) this.TR = MUSIC_TRACKS.filter(x => COVERS_START.includes(x.id));
    const ci = this.TR.findIndex(x => x.id === curId); this.st.idx = ci >= 0 ? ci : Math.max(0, Math.min(this.st.idx, this.TR.length - 1));
    this.st.fav = favId ? this.TR.findIndex(x => x.id === favId) : -1;
  },
  // novas faixas declaradas no data/trilha.json (cover novo do dono: mp3 em audio/ + 1 linha no json)
  addDefs(defs) { (defs || []).forEach(d => { if (d && d.id && d.file && !MUSIC_TRACKS.some(x => x.id === d.id)) MUSIC_TRACKS.push({ id: d.id, file: d.file, title: d.title || d.id, c1: d.c1 || '#FF007F', c2: d.c2 || '#2b0d4a', ico: d.ico || '🎵' }); }); this.rebuild(); this.renderList(); },
  owns(id) { return coversOwned().includes(id); },
  // desbloqueio: entra na playlist com selo NOVA e toca 10 s de prévia (depois volta ao que estava tocando)
  unlock(id, preview = true) {
    const own = coversOwned(); if (own.includes(id)) return false; own.push(id); Store.save();
    this.st.nw = (this.st.nw || []).concat(id); this.rebuild(); this.save(); this.renderList(); this.ui(true);
    if (preview) this.preview(id); return true;
  },
  preview(id, secs = 10) {
    const i = this.TR.findIndex(x => x.id === id); if (i < 0) return;
    const back = { idx: this.st.idx, want: this.want && !this.st.userPaused }; clearTimeout(this._pvT);
    this.show(); this.select(i, true); this._pv = id;
    this._pvT = setTimeout(() => { if (this._pv !== id || this.TR[this.st.idx].id !== id) return; this._pv = null; if (back.want && back.idx !== this.st.idx) this.select(back.idx, true); else this.pause(false); }, secs * 1000);
  },
  hasProfile() { return !!Store.get().profile; },
  // ---- áudio ----
  audio() {
    if (this.au) return this.au;
    const a = this.au = new Audio(); a.preload = 'none'; a.volume = this.st.vol;
    a.addEventListener('timeupdate', () => this.tick());
    a.addEventListener('loadedmetadata', () => this.tick());
    a.addEventListener('play', () => this.ui());
    a.addEventListener('playing', () => this.ui());
    a.addEventListener('pause', () => { if (!this._internal && this.want && !this.holds.size && !this.autoPaused && !a.ended) { this.want = false; this.st.userPaused = true; this.save(); } this.ui(); });
    a.addEventListener('ended', () => this.onEnded());
    a.addEventListener('error', () => { if (!a.src) return; this._errs = (this._errs || 0) + 1; if (this._errs < this.TR.length && this.want) this.step(1, true); else { this.want = false; this.ui(); } });
    return a;
  },
  setSrc() { const a = this.audio(), f = new URL(this.cur().file, location.href).href; if (a.src !== f) { a.src = f; } this.setMeta(); },
  setVol(v, persist = true) { this.st.vol = Math.min(1, Math.max(0, v)); if (persist) this.save(); this.applyVol(); this.ui(); },
  applyVol() { if (this.au) this.au.volume = this.st.vol * (this.duckOn ? .3 : 1); },
  duck(ms = 800) { if (!this.au || this.au.paused) return; this.duckOn = true; this.applyVol(); clearTimeout(this.duckT); this.duckT = setTimeout(() => { this.duckOn = false; this.fadeBack(); }, ms); },
  fadeBack() { const a = this.au; if (!a) return; const target = this.st.vol; let n = 0; const iv = setInterval(() => { if (this.duckOn || ++n > 8) { clearInterval(iv); if (!this.duckOn) this.applyVol(); return; } a.volume = Math.min(target, a.volume + (target * .7) / 8); }, 50); },
  apply() {
    const a = this.audio();
    if (this.want && !this.holds.size && !this.autoPaused) {
      this.setSrc(); this._internal = false;
      const p = a.play(); if (p && p.catch) p.catch(() => { this.armTap(); });
    } else if (!a.paused) { this._internal = true; a.pause(); setTimeout(() => this._internal = false, 60); }
    this.ui();
  },
  play(userAction) { this.want = true; if (userAction) { this.st.userPaused = false; this.save(); } this.ensureViz(); this.apply(); },
  pause(userAction) { this.want = false; if (userAction) { this.st.userPaused = true; this.save(); } this.apply(); },
  toggle() { (this.want && !this.holds.size ? this.pause(true) : this.play(true)); },
  hold(k) { this.holds.add(k); this.apply(); },
  release(k) { if (this.holds.delete(k)) this.apply(); },
  select(i, autoplay = true) {
    if (i === this.st.idx && this.au && this.au.src && !this.au.ended) { if (autoplay) this.play(true); return; }
    this.hist.push(this.st.idx); if (this.hist.length > 30) this.hist.shift();
    this.st.idx = (i + this.TR.length) % this.TR.length; this.save(); this._errs = 0;
    if (this.au) { this._internal = true; this.au.pause(); this.au.removeAttribute('src'); this.au.load(); setTimeout(() => this._internal = false, 60); }
    this.setMeta(); this.ui(true);
    if (autoplay) this.play(true);
  },
  step(dir, auto) {
    const n = this.TR.length; let i = this.st.idx;
    if (dir > 0) { if (this.st.shuffle && n > 1) { do { i = Math.floor(NATIVE_RANDOM() * n); } while (i === this.st.idx); } else i = (i + 1) % n; }
    else { if (this.au && this.au.currentTime > 3) { this.au.currentTime = 0; return; } if (this.hist.length) i = this.hist.pop(); else i = (i - 1 + n) % n; }
    if (dir < 0 && this.hist.length === 0) { /* pilha esgotada: apenas volta uma faixa */ }
    const keep = this.hist.slice(); this.select(i, auto ? this.want : true); if (dir < 0) this.hist = keep;
  },
  onEnded() {
    if (this.st.repeat === 2) { this.au.currentTime = 0; this.au.play().catch(() => { }); return; }
    const last = this.st.idx === this.TR.length - 1 && !this.st.shuffle;
    if (last && this.st.repeat === 0) { this.want = false; this.ui(); return; }
    this.step(1, true);
  },
  armTap() {
    if (this._armed) return; this._armed = true;
    const fire = e => { if (e.target.closest && e.target.closest('#mp,#mpfull')) return; this._armed = false; removeEventListener('pointerup', fire, true); removeEventListener('keydown', fire, true); if (this.want && !this.st.userPaused) this.apply(); };
    addEventListener('pointerup', fire, true); addEventListener('keydown', fire, true);
  },
  // ---- integração com o perfil/favorita ----
  indexOfTitle(s) { const i = this.TR.findIndex(x => x.title === s); return i < 0 ? 0 : i; },
  onProfile(song) {
    this.st.fav = this.indexOfTitle(song); this.st.userPaused = false; this.save();
    this.show(); this.select(this.st.fav, true);
  },
  setFavorite(i) {
    this.st.fav = i; this.save();
    const p = Store.get().profile; if (p) { p.song = this.TR[i].title; Store.save(); }
    toast(t('mp_fav_set')); this.ui(); this.renderList();
  },
  // ---- MediaSession ----
  setMeta() {
    if (!('mediaSession' in navigator)) return;
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: this.cur().title, artist: t('mp_cover'), album: 'MEGAKPOP', artwork: [{ src: new URL('img/logo.webp', location.href).href, sizes: '512x512', type: 'image/webp' }] }); } catch (e) { }
  },
  initMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const set = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) { } };
    set('play', () => this.play(true)); set('pause', () => this.pause(true));
    set('previoustrack', () => this.step(-1)); set('nexttrack', () => this.step(1));
    set('seekto', d => { if (this.au && d.seekTime != null) this.au.currentTime = d.seekTime; });
  },
  // ---- visualizador (Web Audio) ----
  canViz() { return !LITE && !RM && /^https?:$/.test(location.protocol) && !!(window.AudioContext || window.webkitAudioContext); },
  ensureViz() {
    if (this.an || this.vizFail || !this.canViz() || !this.expanded) return;
    try {
      const a = this.audio(); this.setSrc();
      if (new URL(a.src).origin !== location.origin) { this.vizFail = true; return; }
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.src = this.ctx.createMediaElementSource(a); this.an = this.ctx.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = .78;
      this.src.connect(this.an); this.an.connect(this.ctx.destination); this.ctx.resume && this.ctx.resume();
      this.ctx.onstatechange = () => { if (this.ctx.state === 'suspended' && this.want) { const f = () => { this.ctx.resume(); removeEventListener('pointerup', f, true); }; addEventListener('pointerup', f, true); } };
    } catch (e) { this.vizFail = true; }
  },
  vizLoop() {
    if (!this.expanded || document.hidden) { this.vizOn = false; return; }
    const cv = $('#mpviz'); if (!cv) { this.vizOn = false; return; }
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
    const n = 28, bw = W / n; let data = null;
    if (this.an && this.want && !this.holds.size) { data = new Uint8Array(this.an.frequencyBinCount); this.an.getByteFrequencyData(data); }
    const tt = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      let v;
      if (data) v = data[Math.floor(i * data.length * .75 / n)] / 255; else v = this.want && !this.holds.size ? (.25 + .25 * Math.sin(tt * 4 + i * .7)) * (.5 + .5 * Math.sin(tt * 1.3 + i)) : .06;
      const bh = Math.max(4, v * H * .95), x = i * bw + 2;
      const g = c.createLinearGradient(0, H - bh, 0, H); g.addColorStop(0, i % 3 === 0 ? '#FFE500' : '#FF007F'); g.addColorStop(1, '#8955F7');
      c.fillStyle = g; c.strokeStyle = '#fff'; c.lineWidth = 2; roundRect(c, x, H - bh, bw - 4, bh, 6); c.fill(); c.stroke();
    }
    requestAnimationFrame(() => this.vizLoop());
  },
  startViz() { if (this.vizOn || !this.canViz()) return; this.vizOn = true; requestAnimationFrame(() => this.vizLoop()); },
  // ---- UI ----
  fmt(s) { if (!isFinite(s)) return '0:00'; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; },
  isPlaying() { return this.want && !this.holds.size && !this.autoPaused; },
  discHTML(tr) { return `<span class="mp-disc" style="--d1:${tr.c1};--d2:${tr.c2}"><i class="mp-hole"></i><b>${tr.ico}</b></span>`; },
  build() {
    if ($('#mp')) return;
    const bar = h(`<div id="mp" class="mp" role="region" aria-label="${esc(t('mp_music'))}"><i class="mp-prog"><b></b></i>
      <button type="button" class="mp-open" id="mp-open" aria-label="${esc(t('mp_open'))}"><span id="mp-disc"></span><span class="mp-txt"><b id="mp-title"></b><small id="mp-sub"></small></span><span class="mp-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>
      <span class="mp-ctl"><button type="button" class="mp-b mp-prev" id="mp-prev" aria-label="${esc(t('mp_prev'))}">⏮</button><button type="button" class="mp-b mp-pp" id="mp-pp" aria-label="${esc(t('mp_play'))}">▶</button><button type="button" class="mp-b mp-next" id="mp-next" aria-label="${esc(t('mp_next'))}">⏭</button></span></div>`);
    document.body.appendChild(bar);
    $('#mp-open').onclick = () => this.expand(true);
    $('#mp-pp').onclick = () => this.toggle(); $('#mp-prev').onclick = () => this.step(-1); $('#mp-next').onclick = () => this.step(1);
    this.ui(true);
  },
  show() { if (!this.hasProfile()) return this.hide(); this.build(); document.body.classList.add('mp-on'); this.compactFor(typeof current !== 'undefined' ? current : ''); this.syncH(); },
  hide() { document.body.classList.remove('mp-on'); this.syncH(); },
  // reserva de espaço: --mp-h = altura real do mini-player + distância do rodapé (inclui safe-area do iPhone); 0 sem player
  syncH() {
    const mp = $('#mp'), on = document.body.classList.contains('mp-on') && mp && getComputedStyle(mp).display !== 'none';
    const v = on ? Math.ceil(innerHeight - mp.getBoundingClientRect().top + 14) : 0;
    document.documentElement.style.setProperty('--mp-h', v + 'px');
    if (!this._ro && window.ResizeObserver && mp) { this._ro = new ResizeObserver(() => this.syncH()); this._ro.observe(mp); addEventListener('resize', () => this.syncH()); addEventListener('orientationchange', () => setTimeout(() => this.syncH(), 300)); }
  },
  compactFor(scr) { const calm = ['open', 'group', 'profile', 'hub', 'dates', 'packs', 'album', 'room', 'ocean', 'dorama', 'trilha', '']; document.body.classList.toggle('mp-cpt', !calm.includes(scr) || innerHeight < 560); setTimeout(() => this.syncH(), 60); },
  ui(trackChanged) {
    const tr = this.cur(), pl = this.isPlaying();
    const bar = $('#mp'); if (bar) {
      bar.classList.toggle('playing', pl);
      const d = $('#mp-disc'); if (d && (trackChanged || !d.firstChild)) d.innerHTML = this.discHTML(tr);
      $('#mp-title').textContent = tr.title; $('#mp-sub').textContent = pl || this.want ? t('mp_cover') : (this.st.userPaused || !this.want ? t('mp_tap') : t('mp_cover'));
      const pp = $('#mp-pp'); pp.textContent = pl ? '⏸' : '▶'; pp.setAttribute('aria-label', t(pl ? 'mp_pause' : 'mp_play'));
    }
    const f = $('#mpfull'); if (f) {
      f.classList.toggle('playing', pl);
      const big = $('#mpf-disc'); if (big && (trackChanged || !big.firstChild)) big.innerHTML = this.discHTML(tr);
      $('#mpf-title').textContent = tr.title; $('#mpf-sub').textContent = t('mp_cover');
      $('#mpf-pp').textContent = pl ? '⏸' : '▶'; $('#mpf-pp').setAttribute('aria-label', t(pl ? 'mp_pause' : 'mp_play'));
      $('#mpf-sh').classList.toggle('on', this.st.shuffle); $('#mpf-sh').setAttribute('aria-pressed', this.st.shuffle);
      $('#mpf-rp').classList.toggle('on', this.st.repeat > 0); $('#mpf-rp').textContent = this.st.repeat === 2 ? '🔂' : '🔁'; $('#mpf-rp').setAttribute('aria-pressed', this.st.repeat > 0);
      const fv = $('#mpf-fav'); fv.classList.toggle('on', this.st.fav === this.st.idx); fv.textContent = this.st.fav === this.st.idx ? '💜 ' + t('mp_faved') : '🤍 ' + t('mp_fav');
      const v = $('#mpf-vol'); if (v && document.activeElement !== v) v.value = Math.round(this.st.vol * 100);
      this.markList(); if (trackChanged) this.tick();
    }
    if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = pl ? 'playing' : 'paused'; } catch (e) { } }
    this.tick();
  },
  tick() {
    const a = this.au, d = a && isFinite(a.duration) ? a.duration : 0, p = d ? a.currentTime / d : 0;
    const b = $('#mp .mp-prog b'); if (b) b.style.width = (p * 100) + '%';
    const r = $('#mpf-seek'); if (r && !this.seeking) { r.value = Math.round(p * 1000); r.style.setProperty('--p', (p * 100) + '%'); }
    const ct = $('#mpf-cur'); if (ct) { ct.textContent = this.fmt(a ? a.currentTime : 0); $('#mpf-dur').textContent = this.fmt(d); }
    if ('mediaSession' in navigator && d && navigator.mediaSession.setPositionState && a && !a.paused) { try { navigator.mediaSession.setPositionState({ duration: d, playbackRate: 1, position: Math.min(a.currentTime, d) }); } catch (e) { } }
  },
  expand(on) {
    this.expanded = on; let f = $('#mpfull');
    if (!on) { if (f) { f.classList.add('out'); setTimeout(() => f.remove(), 250); } document.body.classList.remove('mp-open'); return; }
    if (f) return;
    f = h(`<div id="mpfull" class="mpfull" role="dialog" aria-modal="true" aria-label="${esc(t('mp_music'))}"><div class="mpf-in">
      <div class="mpf-top"><button type="button" class="iconbtn" id="mpf-x" aria-label="${esc(t('mp_close'))}">⌄</button><b class="sticker">${esc(t('mp_now'))}</b><span></span></div>
      <div class="mpf-main"><div class="mpf-left"><div class="mpf-disc" id="mpf-disc"></div><canvas id="mpviz" width="560" height="120"></canvas></div>
      <div class="mpf-right"><h2 class="sticker" id="mpf-title"></h2><p class="mpf-sub" id="mpf-sub"></p>
        <div class="mpf-seekrow"><span id="mpf-cur">0:00</span><input type="range" id="mpf-seek" min="0" max="1000" value="0" aria-label="seek"><span id="mpf-dur">0:00</span></div>
        <div class="mpf-ctl"><button type="button" id="mpf-sh" class="mpf-b" aria-label="${esc(t('mp_shuffle'))}">🔀</button><button type="button" id="mpf-prev" class="mpf-b" aria-label="${esc(t('mp_prev'))}">⏮</button><button type="button" id="mpf-pp" class="mpf-b big">▶</button><button type="button" id="mpf-next" class="mpf-b" aria-label="${esc(t('mp_next'))}">⏭</button><button type="button" id="mpf-rp" class="mpf-b" aria-label="${esc(t('mp_repeat'))}">🔁</button></div>
        <div class="mpf-volrow"><span aria-hidden="true">🔈</span><input type="range" id="mpf-vol" min="0" max="100" value="70" aria-label="${esc(t('mp_volume'))}"><span aria-hidden="true">🔊</span></div>
        <button type="button" class="btn small" id="mpf-fav"></button>
        <h3 class="sticker mpf-lh">${esc(t('mp_tracks'))}</h3><ul class="mpf-list" id="mpf-list"></ul></div></div></div></div>`);
    document.body.appendChild(f); document.body.classList.add('mp-open');
    $('#mpf-x').onclick = () => this.expand(false);
    $('#mpf-pp').onclick = () => this.toggle(); $('#mpf-prev').onclick = () => this.step(-1); $('#mpf-next').onclick = () => this.step(1);
    $('#mpf-sh').onclick = () => { this.st.shuffle = !this.st.shuffle; this.save(); this.ui(); };
    $('#mpf-rp').onclick = () => { this.st.repeat = (this.st.repeat + 1) % 3; this.save(); this.ui(); };
    $('#mpf-fav').onclick = () => this.setFavorite(this.st.idx);
    const vol = $('#mpf-vol'); vol.oninput = () => this.setVol(vol.value / 100);
    const sk = $('#mpf-seek');
    sk.addEventListener('input', () => { this.seeking = true; sk.style.setProperty('--p', (sk.value / 10) + '%'); if (this.au && isFinite(this.au.duration)) $('#mpf-cur').textContent = this.fmt(this.au.duration * sk.value / 1000); });
    sk.addEventListener('change', () => { if (this.au && isFinite(this.au.duration)) this.au.currentTime = this.au.duration * sk.value / 1000; this.seeking = false; });
    addEventListener('keydown', this._esc = e => { if (e.key === 'Escape') this.expand(false); }, { once: false });
    this.renderList(); this.ui(true); this.ensureViz(); this.startViz();
    $('#mpf-pp').focus({ preventScroll: true });
  },
  renderList() {
    const ul = $('#mpf-list'); if (!ul) return;
    const nw = this.st.nw || [];
    ul.innerHTML = this.TR.map((tr, i) => `<li><button type="button" class="mpf-it" data-i="${i}" data-id="${tr.id}">${this.discHTML(tr)}<span class="mpf-nm">${esc(tr.title)}${nw.includes(tr.id) ? ` <b class="mp-new">${esc(t('tr_new'))}</b>` : ''}</span><span class="mpf-fv">${this.st.fav === i ? '💜' : ''}</span><span class="mp-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button></li>`).join('');
    try { if (typeof Trilha !== 'undefined') ul.insertAdjacentHTML('beforeend', Trilha.lockedCovers().map(c => `<li><button type="button" class="mpf-it mpf-lk" data-hint="${esc(c.hint)}" title="${esc(c.hint)}"><span class="mp-disc mp-lkd"><b>🔒</b></span><span class="mpf-nm">${esc(c.title)}<small>${esc(c.hint)}</small></span></button></li>`).join('')); } catch (e) { }
    $$('.mpf-lk', ul).forEach(b => b.onclick = () => toast('🔒 ' + esc(b.dataset.hint)));
    $$('.mpf-it:not(.mpf-lk)', ul).forEach(b => b.onclick = () => { this.seen(b.dataset.id); this.select(+b.dataset.i, true); });
    this.markList();
  },
  seen(id) { const nw = this.st.nw || []; if (nw.includes(id)) { this.st.nw = nw.filter(x => x !== id); this.save(); setTimeout(() => this.renderList(), 0); } },
  markList() { $$('#mpf-list .mpf-it').forEach(b => { const on = +b.dataset.i === this.st.idx; b.classList.toggle('now', on); b.setAttribute('aria-current', on ? 'true' : 'false'); }); },
  // ---- partida ----
  init() {
    this.TR = MUSIC_TRACKS.filter(x => coversOwned().includes(x.id)); this.load(); this.initMediaSession();
    // pausa quando a aba perde o foco (regra do Hub) e retoma se estava tocando
    addEventListener('mk-pause', () => { this.autoPaused = true; this.apply(); });
    addEventListener('mk-resume', () => { this.autoPaused = false; this.apply(); if (this.expanded) this.startViz(); });
    this.setMeta();
    // reabrir: barrinha pausada; toca no 1º toque (a não ser que ela tenha pausado de propósito)
    if (this.hasProfile()) {
      this.show();
      if (!this.st.userPaused) { this.want = true; this.armTap(); }
      this.ui(true);
    }
  }
};
Music.init();
// o player some das telas de “sem perfil” e volta quando houver perfil; ajusta modo compacto nos jogos
(function () {
  const og = go;
  go = async function (name, arg) {
    Music.release('yt');
    const r = await og(name, arg);
    Music.show(); Music.compactFor(name); Music.ui(true);
    return r;
  };
  // ducking nos sons importantes
  [['ok', 700], ['bad', 600], ['fanfare', 1700], ['sparkle', 800]].forEach(([k, ms]) => { const o = Sfx[k]; Sfx[k] = function (...a) { Music.duck(ms); return o.apply(this, a); }; });
  // pausa enquanto o YouTube do “Adivinhe a música”/doramas toca
  if (typeof YT_API !== 'undefined') {
    const op = YT_API.player.bind(YT_API);
    YT_API.player = async function (container, id, opts) {
      const pl = await op(container, id, opts);
      try { pl.addEventListener('onStateChange', e => { if (e.data === 1) Music.hold('yt'); else if (e.data === 2 || e.data === 0 || e.data === 5 || e.data === -1) Music.release('yt'); }); } catch (e) { }
      return pl;
    };
  }
})();
