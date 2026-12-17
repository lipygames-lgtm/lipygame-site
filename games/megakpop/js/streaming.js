'use strict';
// ===== VITRINE DE DORAMAS (16/12): a seção de mini doramas no formato de vitrine de séries jogáveis =====
// Destaque no topo (capa grande + Jogar / Mais informações) e fileiras horizontais de capas 16:9 (Continuar jogando, Seu favorito,
// Todos os episódios, Finais que você ainda não viu, Em breve e o cartão da pré-venda). Cartão expande ao passar o mouse / focar /
// tocar; "Mais informações" abre os detalhes (sinopse + os 4 finais). Identidade MEGAKPOP (rosa, amarelo, preto, roxo).
// A tela não rola: o destaque encolhe em quadro baixo e só a área das fileiras rola (js/fit.js trata 'dorama' como SELF).
// Dados: data/doramas/cat/<idioma>.json (gerado por tools/build_catalogo.js). Capas: img/dorama/capas/<id>-480|960.webp,
// pedidas só quando esta tela abre. Progresso no meio do episódio: Store.dprog[<id>] (gravado em Eng.prog, apagado no final).
// Carregar logo depois de dorama.js (antes de preventa.js e engaja.js, que embrulham Screens.dorama.enter).
const CAT_V = 1, CAPA_V = 1;
const DST = {
  cat: null, catLang: null, FINAIS: ['melhor', 'bom', 'neutro', 'pior'], MEDAL: { melhor: '🏆', bom: '💜', neutro: '🌙', pior: '🌧️' },
  el: null, pop: null, popFor: null, tIn: 0, tOut: 0, lastPT: 'mouse', vistos: {}, rolou: {}, io: null,
  ev(n, f) { try { MK.ev(n, f); } catch (e) { } },
  async load() {
    const l = I18N.lang; if (this.cat && this.catLang === l) return this.cat;
    const get = async x => { try { const r = await fetch('data/doramas/cat/' + x + '.json?v=' + CAT_V); return r.ok ? await r.json() : null; } catch (e) { return null; } };
    this.cat = (await get(l)) || (l !== 'en' && await get('en')) || (await get('pt')) || {}; this.catLang = l; return this.cat;
  },
  fill(s) { const p = Store.get().profile || {}; return String(s || '').replace(/\{apelido\}/g, p.nick || 'ARMY').replace(/\{membro_favorito\}/g, p.member ? memberOf(p.member).name : '').replace(/\{\w+\}/g, '').trim(); },
  capa(id, w) { return 'img/dorama/capas/' + id + '-' + w + '.webp?v=' + CAPA_V; },
  seen(id) { return Store.get().doramas[id] || []; },
  prog(id) { const p = (Store.get().dprog || {})[id]; return p && p.sid ? p : null; },
  fav() { const p = Store.get().profile; return p ? p.member : null; },
  info(id) { const c = (this.cat || {})[id] || {}, m = memberOf(id); return { id, m, nome: m.name + ' · Ep.1', t: this.fill(c.t || ''), l: this.fill(c.l || ''), era: String(c.era || '').split('—')[0].trim(), min: c.min || 4, f: c.f || {}, seen: this.seen(id), prog: this.prog(id) }; },
  // episódio do destaque: o que ficou pela metade (o mais recente); senão o do favorito; senão o próximo sem final
  destaque() {
    const ids = MEMBERS.map(m => m.id), andando = ids.filter(i => this.prog(i)).sort((a, b) => (this.prog(b).t || 0) - (this.prog(a).t || 0));
    if (andando.length) return { id: andando[0], k: 'dst_row_continue' };
    const fav = this.fav(); if (fav && this.seen(fav).length < 4) return { id: fav, k: 'dst_row_fav' };
    const nx = ids.find(i => !this.seen(i).length) || ids.find(i => this.seen(i).length < 4) || fav || ids[0];
    return { id: nx, k: nx === fav ? 'dst_row_fav' : 'dst_featured' };
  },
  meta(e) { return [e.era, t('dst_min', { n: e.min }), e.seen.length >= 4 ? t('dst_done') : t('dst_seen', { x: e.seen.length })].filter(Boolean).map(esc).join(' · '); },
  play(id, resume, onde) {
    this.hidePop(true); this.closeModal(true);
    try { Dorama.resumeNext = resume && this.prog(id) ? id : null; } catch (e) { }
    go('play', id);
  },
  playLabel(e) { return e.prog ? t('dst_continue') : e.seen.length ? t('replay_ep') : t('dst_play'); },
  cardHTML(id, row, lock) {
    const e = this.info(id), fav = id === this.fav();
    if (lock) return `<div role="listitem"><button type="button" class="dst-card lock" data-lock="1" data-ep="${id}" data-row="${row}" aria-label="${esc(e.m.name + ' · Ep.2. ' + t('dst_soon'))}" style="--mc:${e.m.color};--mc2:${e.m.color2}">
      <span class="dst-cv"><img alt="" loading="lazy" decoding="async" width="480" height="270" src="${this.capa(id, 480)}"><span class="dst-lock" aria-hidden="true">🔒</span><span class="dst-badge soon">${esc(t('dst_soon'))}</span></span>
      <span class="dst-nm"><b>${esc(e.m.name)} · Ep.2</b><small>${esc(t('dst_soon'))}</small></span></button></div>`;
    const pg = e.prog, pct = pg ? Math.max(6, Math.min(96, Math.round(pg.x / Math.max(pg.y, 1) * 100))) : 0;
    const badge = row === 'unseen' ? `<span class="dst-badge">${esc(t('dst_left', { n: 4 - e.seen.length }))}</span>` : fav && row !== 'fav' ? `<span class="dst-badge fav">💜 ${esc(t('dst_row_fav'))}</span>` : e.seen.length ? `<span class="dst-badge med">🏅 ${e.seen.length}/4</span>` : pg ? '' : `<span class="dst-badge new">${esc(t('new_ep'))}</span>`;
    const lab = e.nome + ' — ' + e.t + '. ' + (pg ? t('dprog', { x: pg.x, y: pg.y }) + '. ' : '') + (e.seen.length >= 4 ? t('dst_done') : t('dst_seen', { x: e.seen.length }));
    return `<div role="listitem"><button type="button" class="dst-card" data-ep="${id}" data-row="${row}" aria-haspopup="dialog" aria-label="${esc(lab)}" style="--mc:${e.m.color};--mc2:${e.m.color2}">
      <span class="dst-cv"><img alt="" loading="lazy" decoding="async" width="480" height="270" src="${this.capa(id, 480)}">${badge}${pg ? `<span class="dst-pbar"><i style="width:${pct}%"></i></span>` : ''}</span>
      <span class="dst-nm"><b>${esc(e.nome)}</b><small>${esc(pg && row === 'continue' ? t('dprog', { x: pg.x, y: pg.y }) : e.t)}</small></span></button></div>`;
  },
  rowHTML(key, title, cards, extra = '') {
    return `<section class="dst-row${extra}" data-row="${key}" aria-label="${esc(title)}"><h3 class="sticker">${esc(title)}</h3>
      <div class="dst-tw"><button type="button" class="dst-arr prev" tabindex="-1" aria-label="${esc(t('dst_prev'))}" disabled>‹</button><div class="dst-track" role="list">${cards}</div><button type="button" class="dst-arr next" tabindex="-1" aria-label="${esc(t('dst_next'))}">›</button></div></section>`;
  },
  html() {
    const ids = MEMBERS.map(m => m.id), fav = this.fav(), d = this.destaque(), e = this.info(d.id), pg = e.prog;
    const andando = ids.filter(i => this.prog(i)).sort((a, b) => (this.prog(b).t || 0) - (this.prog(a).t || 0));
    const todos = fav ? [fav].concat(ids.filter(i => i !== fav)) : ids, falta = ids.filter(i => this.seen(i).length > 0 && this.seen(i).length < 4);
    let rows = '';
    if (andando.length) rows += this.rowHTML('continue', t('dst_row_continue'), andando.map(i => this.cardHTML(i, 'continue')).join(''));
    if (fav) rows += this.rowHTML('fav', t('dst_row_fav') + ' · ' + memberOf(fav).name, this.cardHTML(fav, 'fav') + this.cardHTML(fav, 'fav', true));
    rows += this.rowHTML('all', t('dst_row_all'), todos.map(i => this.cardHTML(i, 'all')).join(''));
    if (falta.length) rows += this.rowHTML('unseen', t('dst_row_unseen'), falta.map(i => this.cardHTML(i, 'unseen')).join(''));
    rows += this.rowHTML('soon', t('dst_row_soon'), ids.map(i => this.cardHTML(i, 'soon', true)).join(''));
    rows += `<section class="dst-row dst-plus" data-row="plus" aria-label="${esc(t('dst_row_plus'))}"><h3 class="sticker">${esc(t('dst_row_plus'))}</h3><div class="dst-pvslot"></div></section>`;
    rows += `<p class="muted center" id="dlnote" style="font-size:12px" hidden>${t('dorama_lang_note')}</p>`;
    return `<div class="stagebg"><div class="dots"></div></div>${topbar(t('doramas'))}<div class="dst" style="--mc:${e.m.color};--mc2:${e.m.color2}">
      <section class="dst-bill" data-ep="${e.id}" aria-label="${esc(t('dst_featured'))}"><div class="dst-bill-art"><img alt="" decoding="async" fetchpriority="high" src="${this.capa(e.id, 960)}" srcset="${this.capa(e.id, 480)} 480w, ${this.capa(e.id, 960)} 960w" sizes="100vw"></div>
        <div class="dst-bill-tx"><p class="dst-tags"><span class="dst-tag">🎬 ${esc(t('dst_tag'))}</span><span class="dst-kick">${esc(t(d.k))}</span></p>
          <h2 class="sticker">${esc(e.nome)}</h2><p class="dst-bt">${esc(e.t)}</p><p class="dst-bl">${esc(e.l)}</p>
          ${pg ? `<p class="dst-bp"><span class="dst-pbar"><i style="width:${Math.round(pg.x / Math.max(pg.y, 1) * 100)}%"></i></span><small>${esc(t('dprog', { x: pg.x, y: pg.y }))}</small></p>` : ''}
          <div class="dst-bbtn"><button type="button" class="btn yellow dst-b-play">▶ ${esc(this.playLabel(e))}</button><button type="button" class="btn dark dst-b-info" aria-haspopup="dialog">ℹ ${esc(t('dst_more'))}</button></div></div></section>
      <div class="dst-rows" tabindex="-1">${rows}</div>
      <div class="dst-pop" hidden aria-hidden="true"></div></div>`;
  },
  // ----- cartão expandido (mouse parado em cima, foco do teclado ou toque) -----
  showPop(card, kb) {
    const root = this.el && this.el.querySelector('.dst'), pop = this.pop; if (!root || !pop || !card.isConnected) return;
    const e = this.info(card.dataset.ep); this.popFor = card;
    pop.innerHTML = `<button type="button" class="dst-pop-cv" tabindex="-1"><img alt="" src="${this.capa(e.id, 480)}"><span class="dst-pop-go" aria-hidden="true">▶</span>${e.prog ? `<span class="dst-pbar"><i style="width:${Math.round(e.prog.x / Math.max(e.prog.y, 1) * 100)}%"></i></span>` : ''}</button>
      <div class="dst-pop-b"><b>${esc(e.nome)}</b><span class="dst-pop-t">${esc(e.t)}</span><p class="dst-meta">${this.meta(e)}</p><p class="dst-log">${esc(e.l)}</p>
      <div class="dst-pop-a"><button type="button" class="btn yellow small dst-pop-play" tabindex="-1">▶ ${esc(this.playLabel(e))}</button><button type="button" class="btn dark small dst-pop-info" tabindex="-1" aria-label="${esc(t('dst_more'))}">ℹ</button></div></div>`;
    pop.hidden = false; pop.classList.toggle('kb', !!kb); pop.style.setProperty('--mc', e.m.color);
    const R = root.getBoundingClientRect(), c = card.querySelector('.dst-cv').getBoundingClientRect();
    const lado = R.height < 400; pop.classList.toggle('lado', lado);   // quadro baixo: capa à esquerda e texto à direita, para caber na altura
    const w = Math.min(R.width - 16, lado ? Math.max(c.width * 2.2, 430) : Math.max(c.width * 1.28, 236)); pop.style.width = w + 'px';
    const h0 = pop.offsetHeight, x = Math.max(8, Math.min(R.width - w - 8, c.left - R.left + c.width / 2 - w / 2)), y = Math.max(6, Math.min(R.height - h0 - 6, c.top - R.top - (h0 - c.height) * .32));
    pop.style.left = x + 'px'; pop.style.top = y + 'px'; pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
    pop.querySelector('.dst-pop-cv').onclick = pop.querySelector('.dst-pop-play').onclick = () => this.play(e.id, true, 'cartao');
    pop.querySelector('.dst-pop-info').onclick = () => this.openModal(e.id, 'cartao', card);
  },
  hidePop(now) { clearTimeout(this.tIn); clearTimeout(this.tOut); const f = () => { if (this.pop) { this.pop.hidden = true; this.pop.innerHTML = ''; } this.popFor = null; }; if (now) f(); else this.tOut = setTimeout(f, 140); },
  // a fileira/área rolou: some o cartão expandido que já estava aberto (sem cancelar o que está para abrir sob o mouse)
  rolando() { if (this.pop && !this.pop.hidden && !this.pop.classList.contains('kb')) { this.pop.hidden = true; this.pop.innerHTML = ''; this.popFor = null; } },
  // ----- detalhes do episódio -----
  openModal(id, origem, opener) {
    this.hidePop(true); this.closeModal(true);
    const e = this.info(id), n = e.seen.length;
    const fin = this.FINAIS.map(k => e.seen.includes(k) ? `<li class="ok"><span aria-hidden="true">${this.MEDAL[k]}</span><span><b>${esc(this.fill(e.f[k]) || t('ending_' + k))}</b><small>${esc(t('ending_' + k))}</small></span></li>` : `<li class="no"><span aria-hidden="true">🔒</span><span><b aria-hidden="true">???</b><small>${esc(t('dst_hidden'))}</small></span></li>`).join('');
    const md = h(`<div class="dst-modal" data-ep="${id}" role="dialog" aria-modal="true" aria-labelledby="dst-m-t" style="--mc:${e.m.color};--mc2:${e.m.color2}"><div class="dst-sheet">
      <button type="button" class="dst-m-x" aria-label="${esc(t('dst_close'))}">✕</button>
      <div class="dst-m-cv"><img alt="" src="${this.capa(id, 960)}" srcset="${this.capa(id, 480)} 480w, ${this.capa(id, 960)} 960w" sizes="(max-width:700px) 100vw, 860px"><span class="dst-tag">🎬 ${esc(t('dst_tag'))}</span>${e.prog ? `<span class="dst-pbar"><i style="width:${Math.round(e.prog.x / Math.max(e.prog.y, 1) * 100)}%"></i></span>` : ''}</div>
      <div class="dst-m-b"><h2 class="sticker" id="dst-m-t">${esc(e.nome)}</h2><p class="dst-bt">${esc(e.t)}</p><p class="dst-meta">${this.meta(e)}${e.prog ? ' · ' + esc(t('dprog', { x: e.prog.x, y: e.prog.y })) : ''}</p>
        <div class="dst-m-act"><button type="button" class="btn yellow big dst-m-play">▶ ${esc(this.playLabel(e))}</button>${e.prog ? `<button type="button" class="btn dark dst-m-re">↻ ${esc(t('dst_restart'))}</button>` : ''}</div>
        <h3>${esc(t('dst_synopsis'))}</h3><p class="dst-m-syn">${esc(e.l)}</p><p class="dst-m-how">✦ ${esc(t('dst_choices'))}</p>
        <h3>${esc(t('dst_endings'))} <small>· ${esc(n >= 4 ? t('dst_done') : t('dst_seen', { x: n }))}</small></h3><ul class="dst-fin">${fin}</ul></div></div></div>`);
    document.body.appendChild(md); this.modal = md; this.opener = opener || document.activeElement;
    this.ev('dor_detalhe', { a: id, b: origem || 'cartao' });
    const close = () => this.closeModal();
    md.addEventListener('click', ev => { if (ev.target === md) close(); }); md.querySelector('.dst-m-x').onclick = close;
    md.querySelector('.dst-m-play').onclick = () => this.play(id, true, 'detalhe');
    const re = md.querySelector('.dst-m-re'); if (re) re.onclick = () => this.play(id, false, 'detalhe');
    this._key = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
      if (ev.key !== 'Tab') return; const f = [...md.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent); if (!f.length) return;
      const i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && (i < 0 || i === f.length - 1)) { ev.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', this._key, true);
    setTimeout(() => { try { md.querySelector('.dst-m-play').focus({ preventScroll: true }); } catch (e) { } }, 60);
  },
  closeModal(silent) {
    const md = this.modal; if (!md) return; this.modal = null; document.removeEventListener('keydown', this._key, true); md.remove();
    if (!silent && this.opener && this.opener.isConnected) { try { this.opener.focus({ preventScroll: true }); } catch (e) { } } this.opener = null;
  },
  // ----- fileiras: setas, teclado, eventos -----
  dir() { return document.documentElement.dir === 'rtl' ? -1 : 1; },
  arrows(tw) { const tr = tw.querySelector('.dst-track'), x = Math.abs(tr.scrollLeft), max = tr.scrollWidth - tr.clientWidth; tw.querySelector('.prev').disabled = x < 4; tw.querySelector('.next').disabled = x > max - 4; tw.classList.toggle('noscroll', max < 4); },
  fileira(row, como) { if (this.rolou[row]) return; this.rolou[row] = 1; this.ev('dor_fileira', { a: row, b: como }); },
  wire(el) {
    this.el = el; this.pop = el.querySelector('.dst-pop'); this.vistos = {}; this.rolou = {}; this.popFor = null;
    const root = el.querySelector('.dst'), rows = el.querySelector('.dst-rows'), bill = el.querySelector('.dst-bill'), bid = bill.dataset.ep;
    bill.querySelector('.dst-b-play').onclick = () => this.play(bid, true, 'destaque');
    bill.querySelector('.dst-b-info').onclick = ev => this.openModal(bid, 'destaque', ev.currentTarget);
    if (!RM && !LITE) { bill.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; const b = bill.getBoundingClientRect(); bill.style.setProperty('--px', ((ev.clientX - b.left) / b.width - .5).toFixed(3)); bill.style.setProperty('--py', ((ev.clientY - b.top) / b.height - .5).toFixed(3)); }); bill.addEventListener('pointerleave', () => { bill.style.setProperty('--px', 0); bill.style.setProperty('--py', 0); }); }
    el.querySelectorAll('.dst-tw').forEach(tw => {
      const tr = tw.querySelector('.dst-track'), row = tw.parentElement.dataset.row; let porSeta = 0;
      const mv = s => { porSeta = Date.now(); tr.scrollBy({ left: s * this.dir() * tr.clientWidth * .82, behavior: RM ? 'auto' : 'smooth' }); this.fileira(row, 'seta'); };
      tw.querySelector('.prev').onclick = () => mv(-1); tw.querySelector('.next').onclick = () => mv(1);
      tr.addEventListener('scroll', () => { this.arrows(tw); this.rolando(); if (Date.now() - porSeta > 900 && Math.abs(tr.scrollLeft) > 24) this.fileira(row, this.kbAt && Date.now() - this.kbAt < 900 ? 'teclado' : 'arrasto'); }, { passive: true });
      this.arrows(tw);
    });
    rows.addEventListener('scroll', () => this.rolando(), { passive: true });
    el.querySelectorAll('.dst-card').forEach(card => {
      const lock = card.dataset.lock;
      card.addEventListener('pointerdown', ev => { this.lastPT = ev.pointerType || 'mouse'; });
      card.addEventListener('click', () => {
        if (lock) { toast(esc(t('dst_soon_toast'))); return; }
        if (this.lastPT === 'touch' || this.lastPT === 'pen') { if (this.popFor === card && !this.pop.hidden) this.hidePop(true); else { clearTimeout(this.tOut); this.showPop(card); } }
        else this.openModal(card.dataset.ep, 'cartao', card);
        this.lastPT = 'mouse';
      });
      if (lock) return;
      card.addEventListener('pointerenter', ev => { if (ev.pointerType !== 'mouse') return; clearTimeout(this.tOut); clearTimeout(this.tIn); this.tIn = setTimeout(() => this.showPop(card), 320); });
      card.addEventListener('pointerleave', ev => { if (ev.pointerType !== 'mouse') return; clearTimeout(this.tIn); if (this.popFor === card) this.hidePop(); });
      card.addEventListener('focus', () => { if (card.matches(':focus-visible')) { clearTimeout(this.tOut); this.showPop(card, true); } });
      card.addEventListener('blur', () => { if (this.popFor === card && this.pop.classList.contains('kb')) this.hidePop(true); });
    });
    this.pop.addEventListener('pointerenter', () => clearTimeout(this.tOut)); this.pop.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') this.hidePop(); });
    this._out = ev => { if (this.pop && !this.pop.hidden && !ev.target.closest('.dst-pop,.dst-card')) this.hidePop(true); };
    document.addEventListener('pointerdown', this._out, true);
    // teclado: setas andam pelos cartões (esq/dir na fileira, cima/baixo entre fileiras e o destaque); Enter abre os detalhes
    root.addEventListener('keydown', ev => {
      const k = ev.key, card = ev.target.closest && ev.target.closest('.dst-card'), inBill = ev.target.closest && ev.target.closest('.dst-bill');
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k) || (!card && !inBill)) return;
      const tracks = [...el.querySelectorAll('.dst-track')].filter(x => x.querySelector('.dst-card')); let alvo = null;
      if (inBill) { if (k === 'ArrowDown') alvo = tracks[0] && tracks[0].querySelector('.dst-card'); else if (k === 'ArrowLeft' || k === 'ArrowRight') { const bs = [...bill.querySelectorAll('button')]; alvo = bs[(bs.indexOf(ev.target) + 1) % bs.length]; } }
      else {
        const tr = card.closest('.dst-track'), cs = [...tr.querySelectorAll('.dst-card')], i = cs.indexOf(card), ti = tracks.indexOf(tr), d = this.dir();
        if (k === 'ArrowRight') alvo = cs[i + d]; else if (k === 'ArrowLeft') alvo = cs[i - d]; else if (k === 'Home') alvo = cs[0]; else if (k === 'End') alvo = cs[cs.length - 1];
        else if (k === 'ArrowDown') { const nt = tracks[ti + 1]; if (nt) { const n = [...nt.querySelectorAll('.dst-card')]; alvo = n[Math.min(i, n.length - 1)]; } else alvo = el.querySelector('#pv-card'); }
        else if (k === 'ArrowUp') { const pt = tracks[ti - 1]; if (pt) { const n = [...pt.querySelectorAll('.dst-card')]; alvo = n[Math.min(i, n.length - 1)]; } else alvo = bill.querySelector('.dst-b-play'); }
      }
      if (alvo) { ev.preventDefault(); this.kbAt = Date.now(); alvo.focus({ preventScroll: true }); alvo.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest', inline: 'nearest' }); clearTimeout(this.tKb); this.tKb = setTimeout(() => { if (document.activeElement === alvo && alvo.matches('.dst-card:not(.lock)')) this.showPop(alvo, true); }, RM ? 40 : 420); }
    });
    // capas vistas (1 evento por episódio por visita; o destaque conta como fileira "destaque")
    const visto = (id, row) => { if (this.vistos[id]) return; this.vistos[id] = 1; this.ev('dor_capa_vista', { a: id, b: row }); };
    visto(bid, 'destaque');
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && current === 'dorama') { visto(x.target.dataset.ep, x.target.dataset.row); this.io.unobserve(x.target); } }), { root, threshold: .6 });
      el.querySelectorAll('.dst-card:not(.lock)').forEach(c => this.io.observe(c));
    }
    this._rs = () => { if (current !== 'dorama') return; this.hidePop(true); el.querySelectorAll('.dst-tw').forEach(tw => this.arrows(tw)); };
    addEventListener('mk:resize', this._rs);
  },
  unwire() { this.hidePop(true); this.closeModal(true); document.removeEventListener('pointerdown', this._out, true); removeEventListener('mk:resize', this._rs); if (this.io) { this.io.disconnect(); this.io = null; } }
};
Screens.dorama = {
  async enter(el) {
    await DST.load();
    el.innerHTML = DST.html(); DST.wire(el);
    Dorama.checkAll().then(ok => { const n = el.querySelector('#dlnote'); if (n) n.hidden = ok; });
  },
  leave() { DST.unwire(); }
};
