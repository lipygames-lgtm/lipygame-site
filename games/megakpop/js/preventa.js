'use strict';
// ===== DORAMA+ BY MEGAKPOP: card de PRÉ-VENDA (marketing). Nada do produto existe ainda; só vende o acesso antecipado. =====
// >>> CONSTANTES EDITÁVEIS <<<
const PRODUTO_NOME = 'Dorama+ by MEGAKPOP';
const PREVENDA_URL = 'https://buy.stripe.com/6oU6oI0ylgyE2dw1Ek1ck0a';            // link de pagamento do Stripe (Payment Link). Vazio = botão "Em breve" desativado.
const PRECO_PROMO = 9.99;             // preço promocional de pré-venda (USD/mês)
const PRECO_CHEIO = 14.99;            // preço riscado (USD/mês)
const LANCAMENTO_TEXTO = { pt: 'em breve', en: 'coming soon' }; // texto do lançamento por idioma (queda: texto do idioma/en)
const LOGIN_LIPY = { pt: 'https://lipygame.com/pt/hub/entrar/', es: 'https://lipygame.com/es/hub/entrar/', def: 'https://lipygame.com/hub/' };
const STRIPE_LOCALE = { en: 'en', pt: 'pt-BR', es: 'es', id: 'id', ja: 'ja', zh: 'zh' }; // ar/hi: o Stripe escolhe sozinho
const PV_STORE = 'mk_preventa', PV_ID = 'mk_fan_id';

const Preventa = {
  txt: {}, lang: null, art: { banner: false, selo: false },
  ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; },
  fanId() { let i = this.ls(PV_ID); if (!i) { i = 'mk_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); this.ls(PV_ID, i); } return i; },
  isFounder() { try { return !!JSON.parse(this.ls(PV_STORE) || '{}').ok; } catch (e) { return false; } },
  track(nome) { try { if (parent && parent !== window) parent.postMessage({ lipy: 'evento', nome, jogo: 'megakpop' }, '*'); } catch (e) { } },
  money(n) { const s = n.toFixed(2); return ['pt', 'es', 'id'].includes(I18N.lang) ? s.replace('.', ',') : s; },
  async load() {
    const l = I18N.lang; if (this.lang === l && this.txt.badge) return;
    const get = async x => { try { const r = await fetch('data/preventa/' + x + '.json?v=1'); return r.ok ? await r.json() : null; } catch (e) { return null; } };
    const [en, pt, tr] = await Promise.all([get('en'), get('pt'), (l === 'en' || l === 'pt') ? null : get(l)]);
    this.txt = l === 'pt' ? Object.assign({}, en, pt) : Object.assign({}, pt, en, tr); this.lang = l;
    // arte exclusiva do GPT (opcional): img/preventa/banner.webp e selo.webp
    const probe = u => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = u; });
    // só sonda o que está declarado (evita 404 no console); ao adicionar selo.webp, ponha 'selo' na lista
    const have = ['banner'];
    [this.art.banner, this.art.selo] = await Promise.all([have.includes('banner') && probe('img/preventa/banner.webp'), have.includes('selo') && probe('img/preventa/selo.webp')]);
  },
  T(k) {
    let s = this.txt[k]; if (s == null) s = k;
    const v = { promo: this.money(PRECO_PROMO), full: this.money(PRECO_CHEIO), launch: LANCAMENTO_TEXTO[I18N.lang] || LANCAMENTO_TEXTO.en };
    return s.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  },
  buyUrl() {
    if (!PREVENDA_URL) return '';
    try {
      const u = new URL(PREVENDA_URL);
      u.searchParams.set('client_reference_id', this.fanId());
      if (STRIPE_LOCALE[I18N.lang]) u.searchParams.set('locale', STRIPE_LOCALE[I18N.lang]);
      u.searchParams.set('utm_source', 'megakpop'); u.searchParams.set('utm_medium', 'dorama_plus');
      return u.toString();
    } catch (e) { return ''; }
  },
  loginUrl() { const u = new URL(LOGIN_LIPY[I18N.lang] || LOGIN_LIPY.def); u.searchParams.set('utm_source', 'megakpop'); u.searchParams.set('utm_medium', 'dorama_plus'); return u.toString(); },
  // pôster: cenário + 7 membros em corpo inteiro com parallax e brilho (ou a arte exclusiva, se existir)
  poster() {
    if (this.art.banner) return `<div class="pv-poster art"><img class="pv-bn" alt="" src="img/preventa/banner.webp"><i class="pv-shine"></i></div>`;
    const ms = MEMBERS, n = ms.length, mid = (n - 1) / 2;
    const cast = ms.map((m, i) => { const d = Math.abs(i - mid), sc = 1 - d * .06; return `<img class="pv-m" alt="" src="img/membros/${m.id}/corpo.webp" style="--i:${i - mid};--x:${(10 + i * (80 / Math.max(1, n - 1))).toFixed(1)}%;--s:${sc.toFixed(2)};--z:${10 - Math.round(d)};--dl:${(i * .07).toFixed(2)}s">`; }).join('');
    return `<div class="pv-poster"><div class="pv-bg" style="background-image:url(img/cenarios/palco.webp)"></div><div class="pv-spot"></div><div class="pv-cast">${cast}</div><i class="pv-shine"></i><i class="pv-sp a">✦</i><i class="pv-sp b">✦</i><i class="pv-sp c">✦</i></div>`;
  },
  selo() { return this.art.selo ? `<img class="pv-selo-img" alt="" src="img/preventa/selo.webp">` : ''; },
  cardHTML() {
    const f = this.isFounder();
    return `<button class="pv-card" id="pv-card" type="button" aria-label="${esc(PRODUTO_NOME)}">${this.poster()}
      <span class="pv-badge">${this.selo()}<b>${esc(this.T('badge'))}</b></span><span class="pv-crown" aria-hidden="true">👑</span>
      <span class="pv-info"><span class="pv-name">${esc(PRODUTO_NOME)}<i class="pv-star">★</i></span><span class="pv-tag">${esc(this.T('card_tag'))}</span>
      <span class="pv-sub">${esc(this.T('card_sub'))}</span>
      <span class="pv-ribbon">${esc(this.T('weekly'))}</span><span class="pv-price">${esc(this.T('card_price'))}</span>
      <span class="pv-cta">${esc(f ? '💜 ' + this.T('card_founder') : this.T('card_cta'))} <i>›</i></span></span></button>`;
  },
  frames() {
    const sc = ['palco', 'camarim', 'terraco', 'estudio', 'galeria', 'van'], ms = MEMBERS;
    return sc.map((c, i) => { const a = ms[(i * 2) % ms.length], b = ms[(i * 2 + 3) % ms.length]; return `<div class="pv-fr" style="background-image:url(img/cenarios/${c}.webp)"><img class="l" alt="" loading="lazy" src="img/membros/${a.id}/corpo.webp"><img class="r" alt="" loading="lazy" src="img/membros/${b.id}/corpo.webp"><span class="pv-ep">EP. ${i + 1}</span></div>`; }).join('');
  },
  modalHTML() {
    const T = k => esc(this.T(k)), inc = [1, 2, 3, 4, 5, 6], ic = ['📖', '✨', '🗓️', '🔀', '🎞️', '🚪'];
    return `<div class="pv-sheet" role="dialog" aria-modal="true" aria-label="${esc(PRODUTO_NOME)}"><button class="pv-x" type="button" aria-label="${T('close')}">✕</button>
      <div class="pv-scroll">${this.poster()}
      <div class="pv-body"><span class="pv-badge sm"><b>${T('badge')}</b></span><h2 class="pv-h">${esc(PRODUTO_NOME)}</h2><p class="pv-lead">${T('modal_lead')}</p>
      <p class="pv-ribbon">${T('weekly')}</p>
      <div class="pv-honest"><b>⚠️ ${T('honest_title')}</b><p>${T('honest_body')}</p></div>
      <h3>${T('trailer_title')}</h3><div class="pv-car" id="pv-car">${this.frames()}</div><p class="pv-note">${T('trailer_note')}</p>
      <h3>${T('inc_title')}</h3><ul class="pv-inc">${inc.map((n, i) => `<li><span class="ic">${ic[i]}</span><span><b>${T('inc_' + n + '_t')}</b><small>${T('inc_' + n + '_d')}</small></span></li>`).join('')}</ul>
      <h3>${T('bonus_title')}</h3><div class="pv-bonus"><div class="pv-fcard"><b>${T('ty_card')}</b><small>${esc(PRODUTO_NOME)}</small></div><ul><li>🎴 ${T('bonus_1')}</li><li>🏅 ${T('bonus_2')}</li></ul></div>
      <h3>${T('price_title')}</h3><div class="pv-pricebox"><s>${T('price_full')}</s><b>${T('price_now')}</b><small>${T('price_note')}</small></div>
      <h3>${T('how_title')}</h3><ol class="pv-how">${[1, 2, 3].map(n => `<li><i>${n}</i><span><b>${T('how_' + n + '_t')}</b><small>${T('how_' + n + '_d')}</small></span></li>`).join('')}</ol>
      <h3>${T('faq_title')}</h3><div class="pv-faq">${[1, 2, 3, 4].map(n => `<details><summary>${T('faq_' + n + '_q')}</summary><p>${T('faq_' + n + '_a')}</p></details>`).join('')}</div>
      <label class="pv-consent"><input type="checkbox" id="pv-ok"><span>${T('consent')}</span></label>
      <button class="btn pv-buy" id="pv-buy" type="button" disabled>${PREVENDA_URL ? T('buy') : T('buy_soon')}</button>
      <p class="pv-fine" id="pv-fine">${PREVENDA_URL ? T('consent_need') : ''}</p><p class="pv-fine">${T('buy_fine')}</p></div></div></div>`;
  },
  async open() {
    if (document.getElementById('pv-modal')) return;
    await this.load(); this.track('preventa_abriu');
    const m = h(`<div class="pv-modal" id="pv-modal">${this.modalHTML()}</div>`); document.body.appendChild(m);
    document.documentElement.classList.add('pv-lock');
    let iv = 0;
    const key = e => { if (e.key === 'Escape') close(); };
    const close = () => { clearInterval(iv); document.removeEventListener('keydown', key); m.remove(); document.documentElement.classList.remove('pv-lock'); };
    document.addEventListener('keydown', key);
    m.addEventListener('click', e => { if (e.target === m) close(); }); $('.pv-x', m).onclick = close;
    const ok = $('#pv-ok', m), buy = $('#pv-buy', m), fine = $('#pv-fine', m);
    const sync = () => { buy.disabled = !(PREVENDA_URL && ok.checked); if (PREVENDA_URL) fine.hidden = ok.checked; };
    ok.onchange = sync; sync();
    buy.onclick = () => { if (buy.disabled) return; const u = this.buyUrl(); if (!u) return; this.track('preventa_clique'); window.open(u, '_blank', 'noopener'); };
    const car = $('#pv-car', m); let k = 0;
    if (!RM && !LITE) iv = setInterval(() => { if (!car.isConnected) return; k = (k + 1) % car.children.length; car.scrollTo({ left: car.children[k].offsetLeft - car.offsetLeft, behavior: 'smooth' }); }, 3200);
    $('.pv-x', m).focus();
  },
  thanks() {
    this.ls(PV_STORE, JSON.stringify({ ok: true, t: Date.now() })); this.track('preventa_ok');
    try { const u = new URL(location.href); u.searchParams.delete('preventa'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { }
    const T = k => esc(this.T(k)), p = (Store.get().profile || {}), nick = esc(p.nick || '');
    const m = h(`<div class="pv-modal pv-thanks" id="pv-thanks"><div class="pv-sheet"><div class="pv-scroll"><div class="pv-body center">
      <div class="pv-heart">💜</div><h2 class="pv-h">${T('ty_title')}</h2><p class="pv-lead">${T('ty_sub')}</p>
      <div class="pv-fcard big"><i class="pv-shine"></i><b>${T('ty_card')}</b><span class="nick">${nick}</span><small>${esc(PRODUTO_NOME)}</small></div>
      <div class="pv-honest step"><b>${T('ty_step')}</b><p>${T('ty_step_d')}</p></div>
      <a class="btn pv-buy" href="${esc(this.loginUrl())}" target="_blank" rel="noopener">${T('ty_btn')}</a>
      <button class="btn pv-later" type="button" style="--c:#8955F7">${T('ty_later')}</button><p class="pv-fine">${T('ty_note')}</p></div></div></div></div>`);
    document.body.appendChild(m); document.documentElement.classList.add('pv-lock');
    $('.pv-later', m).onclick = () => { m.remove(); document.documentElement.classList.remove('pv-lock'); };
    try { FX.confetti(90); } catch (e) { }
  },
  async boot() {
    let q = ''; try { q = new URLSearchParams(location.search).get('preventa'); } catch (e) { }
    if (q !== 'ok') return;
    for (let i = 0; i < 100 && !(Object.keys(I18N.en).length && document.querySelector('.screen.on')); i++) await sleep(150);
    await this.load(); this.thanks();
  }
};
// liga à tela de lista de doramas SEM mexer em dorama.js: depois de montar a lista, põe o card no topo
(function () {
  const S = Screens.dorama, orig = S.enter;
  S.enter = function (el) {
    const r = orig.apply(this, arguments);
    Promise.resolve(r).then(() => Preventa.load()).then(() => {   // a vitrine monta de forma assíncrona: espera a tela existir
      const w = el.querySelector('.dst-pvslot') || el.querySelector('.wrap'), sub = w && w.querySelector('.sub'); if (!w || w.querySelector('#pv-card')) return;
      const c = h(Preventa.cardHTML()); if (sub) sub.insertAdjacentElement('afterend', c); else w.prepend(c);
      c.onclick = () => Preventa.open();
      if (!RM && !LITE) { const po = c.querySelector('.pv-poster'); c.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(); po.style.setProperty('--px', ((e.clientX - b.left) / b.width - .5).toFixed(3)); }); c.addEventListener('pointerleave', () => po.style.setProperty('--px', 0)); }
    });
    return r;
  };
  Preventa.boot();
})();
