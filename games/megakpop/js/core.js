'use strict';
// ===== utilidades =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME_URL = 'lipygame.com';

// ===== integração Hub =====
// formato lido por hub-jogar.js do site: {lipy:'carregou'|'fase'|'venceu'|'perdeu'|'evento', jogo, n?}; venceu.n vira p_fase_max
const Hub = { send(ev, n) { try { if (parent && parent !== window) { const m = { lipy: ev, jogo: 'megakpop' }; if (typeof n === 'number' && isFinite(n)) m.n = n; parent.postMessage(m, '*'); } } catch (e) { } } };

// ===== modo leve / movimento reduzido =====
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LITE = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2 || /lite=1/.test(location.search);
if (RM) document.documentElement.classList.add('rm');
if (LITE) document.documentElement.classList.add('lite');

// ===== i18n =====
const LANGS = ['en', 'pt', 'es', 'ar', 'hi', 'id', 'ja', 'zh'];
const I18N = { lang: 'en', dict: {}, en: {} };
const LANG_FLAG = { en: '🇺🇸', pt: '🇧🇷', es: '🇪🇸', ar: '🇸🇦', hi: '🇮🇳', id: '🇮🇩', ja: '🇯🇵', zh: '🇨🇳' };
const LANG_NAME = { en: 'English', pt: 'Português', es: 'Español', ar: 'العربية', hi: 'हिन्दी', id: 'Indonesia', ja: '日本語', zh: '中文' };
// idioma do aparelho: 1º idioma do navegador/Intl (se não for inglês) ou fuso do Brasil/Portugal. O navegador do Instagram
// costuma informar en-US mesmo em celular brasileiro, então o fuso decide quando o idioma vem "en".
const PT_TZ = /^America\/(Sao_Paulo|Fortaleza|Recife|Bahia|Belem|Maceio|Araguaina|Santarem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Eirunepe|Noronha)$|^Brazil\/|^Europe\/Lisbon$|^Atlantic\/(Azores|Madeira)$/;
function deviceLang() {
  let loc = '', tz = ''; try { const o = Intl.DateTimeFormat().resolvedOptions(); loc = o.locale || ''; tz = o.timeZone || ''; } catch (e) { }
  const first = [(navigator.languages || [])[0], navigator.language, loc].map(x => String(x || '').slice(0, 2).toLowerCase()).find(x => x && x !== 'en' && LANGS.includes(x));
  if (first) return first;
  if (PT_TZ.test(tz)) return 'pt';
  return null;
}
// ordem: escolha do jogador (lembrada, para a mesma página) > página do Hub em idioma não-inglês (?lang=pt...) >
// escolha antiga > aparelho (quando a página é a padrão em inglês ou sem ?lang) > inglês. I18N.auto marca a troca automática.
function detectLang() {
  const st = Store.get(), q = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2).toLowerCase(), s = LANGS.includes(st.lang) ? st.lang : null;
  if (s && (st.langQ ?? '') === q) return s;
  if (q && q !== 'en' && LANGS.includes(q)) return q;
  if (s) return s;
  const dev = deviceLang();
  if (dev && dev !== 'en') { if (LANGS.includes(q)) I18N.auto = { de: q, para: dev }; return dev; }
  return 'en';
}
// troca pelo seletor: lembra no aparelho e redesenha a tela atual
async function setLang(l, how = 1) {
  if (!LANGS.includes(l)) return; const old = I18N.lang;
  await loadLang(l); const st = Store.get(); st.lang = l; st.langQ = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2).toLowerCase(); Store.save(); I18N.auto = null;
  try { MK.ev('idioma_trocado', { a: old, b: l, n1: how }); } catch (e) { }
  if (current) go(current);
}
async function loadLang(l) {
  const get = async x => { try { const r = await fetch('i18n/' + x + '.json?v=3'); return await r.json(); } catch (e) { return {}; } };
  if (!Object.keys(I18N.en).length) I18N.en = await get('en');
  I18N.dict = l === 'en' ? I18N.en : await get(l);
  I18N.lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
}
function t(k, vars) {
  let s = I18N.dict[k] ?? I18N.en[k] ?? k;
  if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
  return s;
}
function applyI18n(root = document) { $$('[data-i18n]', root).forEach(el => el.textContent = t(el.dataset.i18n)); }

// ===== save (localStorage com try/catch) =====
const Store = {
  key: 'megakpop.v1', _s: null,
  def() { return { lang: null, profile: null, group: 'bts', stars: 60, cards: {}, packsOpened: 0, plays: 0, wins: 0, best: {}, room: {}, ocean: 0, doramas: {}, lastDaily: '', streak: 0, sharedCard: false }; },
  get() { if (this._s) return this._s; let s = null; try { s = JSON.parse(localStorage.getItem(this.key)); } catch (e) { } this._s = Object.assign(this.def(), s || {}); return this._s; },
  save() { try { localStorage.setItem(this.key, JSON.stringify(this._s)); } catch (e) { } },
  set(k, v) { this.get()[k] = v; this.save(); }
};
function addStars(n) {
  const s = Store.get(); s.stars = Math.max(0, s.stars + n); Store.save();
  $$('.starcount').forEach(el => { el.textContent = s.stars; el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump'); });
}

// ===== som (WebAudio sintetizado, só após o 1º toque) =====
const Sfx = {
  ctx: null, muted: false,
  init() { if (this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } },
  tone(f, d = .12, type = 'sine', v = .12, slide = 0, delay = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const c = this.ctx, t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t0 + d);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + d + .02);
  },
  click() { this.tone(660, .07, 'triangle', .1, 300); },
  hover() { this.tone(1200, .04, 'sine', .03); },
  pop() { this.tone(500, .12, 'sine', .14, 700); },
  ok() { [660, 880, 1320].forEach((f, i) => this.tone(f, .14, 'triangle', .1, 0, i * .07)); },
  bad() { this.tone(240, .25, 'sawtooth', .06, -120); },
  sparkle() { for (let i = 0; i < 6; i++) this.tone(1400 + i * 220, .08, 'sine', .05, 0, i * .04); },
  whoosh() { this.tone(200, .35, 'triangle', .07, 900); },
  beat(acc) { this.tone(acc ? 110 : 90, .12, 'sine', .25, -50); this.tone(acc ? 2400 : 1800, .03, 'square', .02); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, .22, 'triangle', .1, 0, i * .11)); }
};
addEventListener('pointerdown', () => { Sfx.init(); if (Sfx.ctx && Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); }, { capture: true });

// ===== partículas (canvas global) =====
const FX = {
  cv: null, cx: null, ps: [], run: false,
  init() { this.cv = h('<canvas class="fx"></canvas>'); (document.getElementById('app') || document.body).appendChild(this.cv); this.cx = this.cv.getContext('2d'); this.resize(); addEventListener('resize', () => this.resize()); },
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.d = d; this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; },
  burst(x, y, n = 24, opt = {}) {
    if (RM) n = Math.min(n, 4); if (LITE) n = Math.ceil(n / 2);
    const cols = opt.colors || ['#FF007F', '#FFE500', '#FF85C5', '#8955F7', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(2, opt.speed || 9);
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 2), g: opt.g ?? .25, life: rnd(40, 80), t: 0, s: rnd(4, 10), c: pick(cols), k: opt.shape || pick(['star', 'heart', 'conf', 'dot']), r: rnd(0, 6), vr: rnd(-.2, .2) });
    }
    if (!this.run) { this.run = true; requestAnimationFrame(() => this.loop()); }
  },
  confetti(n = 80) { for (let i = 0; i < (LITE ? n / 3 : n); i++) this.ps.push({ x: rnd(0, innerWidth), y: rnd(-200, -10), vx: rnd(-1, 1), vy: rnd(2, 5), g: .03, life: 260, t: 0, s: rnd(6, 11), c: pick(['#FF007F', '#FFE500', '#FF85C5', '#8955F7', '#fff']), k: pick(['conf', 'star', 'heart']), r: rnd(0, 6), vr: rnd(-.15, .15) }); if (!this.run) { this.run = true; requestAnimationFrame(() => this.loop()); } },
  at(el, n, opt) { const r = el.getBoundingClientRect(); this.burst(r.left + r.width / 2, r.top + r.height / 2, n, opt); },
  shape(c, p) {
    const s = p.s; c.fillStyle = p.c;
    if (p.k === 'star') { c.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? s * .45 : s; const a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); }
    else if (p.k === 'heart') { c.beginPath(); c.moveTo(0, s * .35); c.bezierCurveTo(-s, -s * .4, -s * .4, -s * 1.1, 0, -s * .35); c.bezierCurveTo(s * .4, -s * 1.1, s, -s * .4, 0, s * .35); c.fill(); }
    else if (p.k === 'conf') c.fillRect(-s / 2, -s / 4, s, s / 2);
    else { c.beginPath(); c.arc(0, 0, s / 2.5, 0, 7); c.fill(); }
  },
  loop() {
    const c = this.cx, d = this.d; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
    this.ps = this.ps.filter(p => p.t < p.life);
    for (const p of this.ps) {
      p.t++; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.r += p.vr;
      c.setTransform(d, 0, 0, d, p.x * d, p.y * d); c.rotate(p.r); c.globalAlpha = Math.min(1, (p.life - p.t) / 25); this.shape(c, p);
    }
    c.globalAlpha = 1;
    if (this.ps.length) requestAnimationFrame(() => this.loop()); else { this.run = false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); }
  }
};

// botões vivos: estrelas no hover e partículas no clique
document.addEventListener('pointerover', e => {
  const b = e.target.closest('.btn,.tile,.iconbtn,.opt,.choice'); if (!b || b.contains(e.relatedTarget)) return;
  if (e.pointerType === 'mouse' && !LITE) { Sfx.hover(); const r = b.getBoundingClientRect(); FX.burst(r.right - 10, r.top + 6, 3, { speed: 3, up: 2, shape: 'star', g: .05 }); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('.btn,.tile,.iconbtn'); if (!b) return;
  Sfx.click(); FX.burst(e.clientX || 0, e.clientY || 0, 10, { speed: 5 });
}, true);

// ===== toasts =====
function toast(msg) { let box = $('#toasts'); const el = h(`<div class="toast">${msg}</div>`); box.appendChild(el); setTimeout(() => el.remove(), 3300); }

// ===== roteador com cortina =====
const Screens = {};
let current = null;
async function go(name, arg) {
  const cur = $('#curtain');
  if (current && !RM) { cur.classList.remove('go'); void cur.offsetWidth; cur.classList.add('go'); Sfx.whoosh(); await sleep(320); }
  if (current && Screens[current].leave) Screens[current].leave();
  $$('.screen').forEach(s => s.classList.remove('on'));
  const el = $('#s-' + name);
  current = name;
  await Screens[name].enter(el, arg);
  applyI18n(el);
  el.classList.add('on'); el.scrollTop = 0;
}
function topbar(title, back = 'hub') {
  const s = Store.get();
  return `<div class="topbar"><button class="iconbtn flipx" data-go="${back}" aria-label="${t('back')}">←</button><b class="sticker" style="font-size:20px">${title}</b><span class="pill">⭐ <span class="starcount">${s.stars}</span></span></div>`;
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go, g.dataset.arg); } });

// ===== membro favorito: arte (quando existir) ou silhueta =====
function memberOf(id) { return MEMBER_BY_NAME[String(id || '').toLowerCase()] || MEMBERS[0]; }
function exprSlug(e) { return String(e || 'feliz').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function silhouette(m, small) {
  return `<svg viewBox="0 0 120 160" aria-hidden="true"><defs><linearGradient id="g${m.id}${small ? 's' : ''}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.color2}"/><stop offset="1" stop-color="${m.color}"/></linearGradient></defs>
  <path d="M60 18c-19 0-31 13-31 31 0 11 4 20 10 26-17 6-29 21-31 45l-1 40h106l-1-40c-2-24-14-39-31-45 6-6 10-15 10-26 0-18-12-31-31-31z" fill="url(#g${m.id}${small ? 's' : ''})" stroke="#000" stroke-width="5" stroke-linejoin="round"/>
  <path d="M33 44c4-18 19-26 34-24 14 2 22 12 22 26-10-8-22-7-32-3-9 4-17 4-24 1z" fill="#000" opacity=".85"/>
  <circle cx="50" cy="54" r="3.5" fill="#000"/><circle cx="72" cy="54" r="3.5" fill="#000"/><path d="M52 66q9 7 18 0" stroke="#000" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <circle cx="44" cy="63" r="5" fill="#FF85C5" opacity=".6"/><circle cx="78" cy="63" r="5" fill="#FF85C5" opacity=".6"/></svg>`;
}
const ArtCache = {};
const ART = { membros: [], cenarios: [], particulas: 0, icones: [], molduras: {} };
async function loadArtManifest() { try { Object.assign(ART, await (await fetch('img/manifest.json')).json()); } catch (e) { } }
function memberEl(id, expr = 'feliz', sz = 200, showName = true) {
  const m = memberOf(id), e = exprSlug(expr);
  const el = h(`<div class="mbr" style="--sz:${typeof sz === 'number' ? sz + 'px' : sz};--mc:${m.color};--mc2:${m.color2}"><div class="halo"></div>${silhouette(m)}<span class="em">${EXPR_EMOJI[e] || '💜'}</span>${showName ? `<span class="nm">${esc(m.name)}</span>` : ''}</div>`);
  // carregamento preparado: img/membros/<membro>/<expressao>.webp (ou .png)
  const key = m.id + '/' + e;
  const tryLoad = (exts) => {
    if (!exts.length) { ArtCache[key] = false; return; }
    const img = new Image(); img.alt = m.name; img.decoding = 'async';
    img.onload = () => { ArtCache[key] = img.src; const svg = el.querySelector('svg'); if (svg) svg.replaceWith(img); const em = el.querySelector('.em'); if (em) em.remove(); };
    img.onerror = () => tryLoad(exts.slice(1));
    img.src = 'img/membros/' + m.id + '/' + e + exts[0];
  };
  if (ArtCache[key]) { const img = new Image(); img.src = ArtCache[key]; img.alt = m.name; el.querySelector('svg').replaceWith(img); el.querySelector('.em')?.remove(); }
  else if (ArtCache[key] !== false && ART.membros.includes(m.id)) tryLoad([e === 'corpo' ? '.webp' : '.webp']);
  return el;
}

// ===== fotocard visual =====
const RAR_COLOR = ['#ffffff', '#7fd3ff', '#c77dff', '#FFE500'];
function icoImg(name, fb) {
  if (!ART.icones.includes(name)) return fb;
  return `<img class="sk" src="img/icones/${name}.webp" alt="" draggable="false" onerror="this.replaceWith(document.createTextNode(this.dataset.fb))" data-fb="${fb}">`;
}
function cardHash(id) { let x = 7; for (const ch of id) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; }
const CARD_BG = [['#ffd1ec', '#ff4fa3'], ['#b9f0ff', '#5b8cff'], ['#ffe9a8', '#ff8a3d'], ['#d7c4ff', '#6a3ad6'], ['#b8ffd9', '#1fa37a']];
function cardEl(c, owned = true) {
  const m = c.m === 'ot7' ? { name: 'BTS', color: '#8955F7', color2: '#FF85C5', id: 'ot7' } : memberOf(c.m);
  const era = ERAS.find(e => e.id === c.era), hs = cardHash(c.id);
  const fr = ART.molduras && ART.molduras[RARITIES[c.r]];
  const sp = '<i class="sp s1">✦</i><i class="sp s2">✦</i><i class="sp s3">★</i><i class="sp s4">✦</i>';
  let art;
  const ok = id => ART.membros.includes(id);
  if (c.m === 'ot7') art = ['suga', 'jimin', 'v'].map((id, i) => { const mm = memberOf(id); return ok(mm.id) ? `<img class="mi ot${i}" src="img/membros/${mm.id}/${EXPRESSIONS[(hs >>> (i * 3)) % 12]}.webp" alt="">` : ''; }).join('') || '<div class="big">💜</div>';
  else if (ok(m.id)) art = `<img class="mi" src="img/membros/${m.id}/${EXPRESSIONS[hs % 12]}.webp" alt="" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'sil',innerHTML:this.dataset.s}))" data-s='${silhouette(m, true).replace(/'/g, '&#39;')}'>`;
  else art = `<div class="sil">${silhouette(m, true)}</div>`;
  const bg = CARD_BG[(hs >>> 4) % CARD_BG.length], bx = 20 + hs % 60;
  const el = h(`<div class="pc r${c.r} ${owned ? '' : 'missing'} ${fr ? 'fr' : ''}" style="--mc:${m.color};--mc2:${m.color2};--ec:${era.color};--b1:${bg[0]};--b2:${bg[1]};--bx:${bx}%${fr ? `;--ar:${fr.ar};--wx0:${fr.win[0]}%;--wy0:${fr.win[1]}%;--wx1:${100 - fr.win[2]}%;--wy1:${100 - fr.win[3]}%` : ''}"><div class="art"><div class="bgc"></div>${sp}${art}</div>${fr ? `<img class="frm" src="img/cards/${RARITIES[c.r]}.webp" alt="" draggable="false">` : ''}<span class="era">${esc(era.name)}</span><div class="lbl"><b>${esc(m.name)}</b><span class="ttl">${esc(era.name)} ${'★'.repeat(c.r + 1)}</span></div></div>`);
  return el;
}
function tilt3d(el, max = 14) {
  if (RM) return;
  const mv = e => { const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.transform = `perspective(700px) rotateY(${(x - .5) * max}deg) rotateX(${(.5 - y) * max}deg)`; el.style.setProperty('--hx', x * 100 + '%'); el.style.setProperty('--hy', y * 100 + '%'); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', () => el.style.transform = '');
}

// ===== compartilhamento: imagem com logo + link =====
let LOGO_IMG = null;
function logoImg() { if (LOGO_IMG) return Promise.resolve(LOGO_IMG); return new Promise(r => { const i = new Image(); i.onload = () => { LOGO_IMG = i; r(i); }; i.onerror = () => r(null); i.src = 'img/logo.webp'; }); }
function roundRect(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function stickerText(c, txt, x, y, size, fill = '#fff', align = 'center') {
  c.font = `900 ${size}px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size / 4; c.strokeStyle = '#000'; c.strokeText(txt, x, y); c.fillStyle = fill; c.fillText(txt, x, y);
}
function wrapText(c, txt, x, y, maxW, lh) { const words = String(txt).split(' '); let line = '', yy = y; for (const w of words) { const test = line ? line + ' ' + w : w; if (c.measureText(test).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = test; } c.fillText(line, x, yy); return yy; }
function drawFooter(c, W, H) {
  c.fillStyle = '#FF007F'; c.fillRect(0, H - 90, W, 90); c.fillStyle = '#000'; c.fillRect(0, H - 94, W, 6);
  stickerText(c, t('share_cta'), W / 2, H - 45, 34, '#FFE500');
}
// Cartão de resultado padrão (1080x1350)
async function resultCard({ title, big, lines = [], member, color }) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const m = memberOf(member || Store.get().profile?.member);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, color || m.color); g.addColorStop(.55, '#2b0d4a'); g.addColorStop(1, '#080808'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { c.fillStyle = pick(['#FFE500', '#FF85C5', '#fff', '#8955F7']); c.globalAlpha = rnd(.3, .9); c.beginPath(); c.arc(rnd(0, W), rnd(0, H - 100), rnd(2, 7), 0, 7); c.fill(); }
  c.globalAlpha = 1;
  const logo = await logoImg(); if (logo) { const lw = 520, lh = lw * logo.height / logo.width; c.drawImage(logo, (W - lw) / 2, 30, lw, lh); }
  stickerText(c, title, W / 2, 470, 64);
  if (big) stickerText(c, big, W / 2, 640, 150, '#FFE500');
  c.font = `800 42px ${getComputedStyle(document.body).fontFamily}`; c.fillStyle = '#fff'; c.textAlign = 'center';
  let y = 800; for (const l of lines) { y = wrapText(c, l, W / 2, y, W - 160, 54) + 66; }
  drawFooter(c, W, H);
  return cv;
}
async function shareCanvas(cv, name = 'megakpop') {
  const url = cv.toDataURL('image/png');
  const md = h(`<div class="modal"><div class="panel"><h3 class="sticker">${t('share_title')}</h3><img class="prev" alt="" src="${url}"><div class="row"><a class="btn" download="${name}.png" href="${url}">⬇ ${t('download')}</a><button class="btn purple" data-sh>📤 ${t('share')}</button><button class="btn dark small" data-x>✕</button></div><p class="muted" style="font-size:13px">${t('share_hint')}</p></div></div>`);
  document.body.appendChild(md);
  md.querySelector('[data-x]').onclick = () => md.remove();
  md.addEventListener('click', e => { if (e.target === md) md.remove(); });
  const shb = md.querySelector('[data-sh]');
  shb.onclick = async () => {
    try {
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      const file = new File([blob], name + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: t('share_text') + ' https://' + GAME_URL });
      else if (navigator.share) await navigator.share({ text: t('share_text') + ' https://' + GAME_URL });
      else { await navigator.clipboard?.writeText(t('share_text') + ' https://' + GAME_URL); toast(t('copied')); }
    } catch (e) { }
  };
  addStars(5);
}

// ===== YouTube IFrame API (player oficial, youtube-nocookie) =====
const YT_API = {
  p: null,
  load() {
    if (this.p) return this.p;
    this.p = new Promise((res, rej) => {
      if (window.YT && window.YT.Player) return res(window.YT);
      const to = setTimeout(() => rej(new Error('yt-timeout')), 12000);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { clearTimeout(to); prev && prev(); res(window.YT); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(to); rej(new Error('yt-net')); }; document.head.appendChild(s);
    });
    this.p.catch(() => { this.p = null; });
    return this.p;
  },
  async player(container, videoId, opts = {}) {
    const YT = await this.load();
    return new Promise((res, rej) => {
      const div = document.createElement('div'); div.className = 'ytp'; container.prepend(div);
      const to = setTimeout(() => rej(new Error('player-timeout')), 15000);
      const pl = new YT.Player(div, {
        host: 'https://www.youtube-nocookie.com', videoId, width: '100%', height: '100%',
        playerVars: Object.assign({ playsinline: 1, controls: 0, disablekb: 1, modestbranding: 1, rel: 0, fs: 0, iv_load_policy: 3, cc_load_policy: 0 }, opts.vars || {}),
        events: { onReady: () => { clearTimeout(to); res(pl); }, onError: e => { clearTimeout(to); rej(e); }, onStateChange: opts.onState }
      });
    });
  }
};
const ActivePlayers = new Set();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { ActivePlayers.forEach(p => { try { p.pauseVideo(); } catch (e) { } }); Sfx.ctx?.suspend(); window.dispatchEvent(new Event('mk-pause')); }
  else { Sfx.ctx?.resume(); window.dispatchEvent(new Event('mk-resume')); }
});

// ===== datas =====
function todayDM() { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function specialToday() {
  const dm = todayDM(), out = [], p = Store.get().profile;
  SPECIAL_DATES.forEach(s => { if (s.dm === dm) out.push(s); });
  if (p && p.bday === dm) out.push({ key: 'date_fan', fan: true });
  return out;
}
const Sess = { done: 0 };   // partidas concluídas nesta visita (minigames + dorama): vai ao Hub como n
function finishGame(win, stars, best) {
  const s = Store.get(); s.plays++; if (win) s.wins++; s.ocean += 1 + (win ? 1 : 0); Store.save();
  addStars(stars); Sess.done++; Hub.send(win ? 'venceu' : 'perdeu', Sess.done);
  if (win) { FX.confetti(90); Sfx.fanfare(); } else Sfx.bad();
}
