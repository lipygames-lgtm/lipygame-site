'use strict';
// ===== ENGAJAMENTO (16/12, a partir dos dados reais de 14–16/12) =====
// 1) seletor de idioma visível na abertura (bandeira, troca em 1 toque, lembrado) + aviso quando o idioma foi trocado sozinho
// 2) dorama em destaque depois do 1º minigame (cartão no hub e no fim do minigame), episódio favorito destacado na lista,
//    barra "cena X de Y", dica animada quando fica parado >20 s e convite ao próximo episódio no final
// 3) pacote de fotocards de presente (grátis) depois do 2º minigame
// 4) "Amanhã tem fotocard novo te esperando 💜" no fim de partida/dorama e ao sair do hub
// Carregado depois de share.js e antes de analytics.js (as capas do analytics envolvem estas). Eventos: MK.ev (ANALYTICS.md).
const Eng = {
  ev(n, f) { try { MK.ev(n, f); } catch (e) { } },
  fav() { const p = Store.get().profile; return p ? p.member : null; },
  epDone(id) { return (Store.get().doramas[id] || []).length > 0; },
  // próximo episódio sugerido: o favorito se ainda não terminou; senão o próximo membro sem final, a partir do atual
  nextEp(from) {
    const ids = MEMBERS.map(m => m.id), fav = this.fav();
    if (fav && !this.epDone(fav) && fav !== from) return fav;
    const i0 = Math.max(0, ids.indexOf(from || fav));
    for (let k = 1; k <= ids.length; k++) { const id = ids[(i0 + k) % ids.length]; if (!this.epDone(id)) return id; }
    return ids[(i0 + 1) % ids.length];
  },
  tomorrow() { return h(`<p class="tmrw">${esc(t('tomorrow_card'))}</p>`); },
  // cartão grande "🎬 Viva uma história com {membro}"
  doramaCard(where) {
    const fav = this.fav(); if (!fav) return null;
    const id = this.epDone(fav) ? this.nextEp(fav) : fav, m = memberOf(id);
    const el = h(`<button class="dcard" type="button" data-dcard="${where}" style="--mc:${m.color};--mc2:${m.color2}"><span class="dc-art"></span><span class="dc-tx"><b class="sticker">🎬 ${esc(t('dcard_title', { name: m.name }))}</b><small>${esc(t('dcard_sub'))}</small></span><span class="dc-go" aria-hidden="true">▶</span></button>`);
    $('.dc-art', el).appendChild(memberEl(m.id, 'feliz', 84, false));
    el.onclick = () => { this.ev('dorama_cartao_clic', { a: where, b: id }); go('play', id); };
    this.ev('dorama_cartao_visto', { a: where, b: id });
    return el;
  },
  // presente: pacote grátis depois do 2º minigame (uma vez por aparelho)
  // só na tela de resultado onde nasceu ou no hub; se a pessoa já foi para outro jogo, espera a próxima volta ao hub
  gift(scr) {
    const s = Store.get(); if (s.gift2 || (s.mgDone || 0) < 2) return;
    if (current !== scr && current !== 'hub') return;
    if (document.querySelector('.modal,.lvup')) { setTimeout(() => this.gift(scr), 1500); return; }
    s.gift2 = 1; s.freePack = true; Store.save();
    this.ev('pacote_presente', { a: 'visto' });
    const md = h(`<div class="modal gift"><div class="panel"><div class="giftpk" aria-hidden="true"><span>MEGA<br>KPOP<br>💜</span></div><h3 class="sticker">${esc(t('gift_title'))}</h3><p>${esc(t('gift_sub'))}</p>
      <div class="row mt"><button class="btn yellow big" id="gift-open">🎁 ${esc(t('gift_open'))}</button><button class="btn dark small" id="gift-later">${esc(t('gift_later'))}</button></div></div></div>`);
    document.body.appendChild(md); FX.confetti(70); Sfx.fanfare();
    $('#gift-open', md).onclick = () => { this.ev('pacote_presente', { a: 'abriu' }); md.remove(); go('packs'); };
    $('#gift-later', md).onclick = () => { this.ev('pacote_presente', { a: 'depois' }); md.remove(); };
  },
  // depois de qualquer minigame concluído (fora do dorama)
  afterGame() {
    const scr = current, root = $('#s-' + scr); if (!root || scr === 'play') return;
    const box = $('.result', root) || $('.gbody', root);
    if (box && !$('.dcard', box)) {
      const fav = this.fav(), card = fav && !this.epDone(fav) ? this.doramaCard('fim_minigame') : null;
      if (card) { const sc = $(':scope > p', box); sc ? sc.after(card) : box.appendChild(card); }   // logo abaixo da pontuação, antes do bloco de compartilhar
      if (!$('.tmrw', box)) box.appendChild(this.tomorrow());
    }
    setTimeout(() => this.gift(scr), 1600);
  },
  // menor nº de cenas até um final, a partir da cena (grafo do episódio)
  remaining(byId, sid) {
    const seen = new Set([sid]); let q = [[sid, 0]];
    while (q.length) {
      const nx = [];
      for (const [id, d] of q) {
        const c = byId[id]; if (!c) continue; if (c.final) return d;
        const outs = [].concat((c.escolhas || []).map(e => e.vai_para), (c.roteador || []).map(r => r.vai_para), c.proximo ? [c.proximo] : []);
        outs.forEach(o => { if (o && !seen.has(o)) { seen.add(o); nx.push([o, d + 1]); } });
      }
      q = nx;
    }
    return 0;
  },
  dn: 0,
  prog(el, sid, first) {
    const P = Screens.play; if (!P.byId || !P.byId[sid]) return;
    this.dn = first ? 1 : this.dn + 1;
    const x = this.dn, y = x + this.remaining(P.byId, sid);
    let bar = $('.dprog', el);
    if (!bar) { bar = h(`<div class="dprog" role="progressbar" aria-valuemin="1"><i></i><span></span></div>`); const sc = $('#sc', el); sc.parentElement.insertBefore(bar, sc); }
    bar.setAttribute('aria-valuenow', x); bar.setAttribute('aria-valuemax', y);
    $('i', bar).style.width = Math.round(x / y * 100) + '%'; $('span', bar).textContent = t('dprog', { x, y });
  },
  // dica animada quando fica parado > 20 s esperando o toque (continuar ou escolher)
  idle: { t: 0, iv: null },
  idleStart(el) {
    this.idleStop(); this.idle.t = Date.now();
    const poke = () => { this.idle.t = Date.now(); const hnt = $('.taphint', el); if (hnt) hnt.remove(); };
    this.idle.poke = poke; el.addEventListener('pointerdown', poke, true); el.addEventListener('keydown', poke, true);
    this.idle.el = el;
    this.idle.iv = setInterval(() => {
      if (current !== 'play' || Date.now() - this.idle.t < 20000 || $('.taphint', el) || $('.ending', el)) return;
      const ch = $('#ch', el); if (!ch || ch.classList.contains('locked')) return;
      const choice = $('.choice', ch), btn = $('.btn:not([disabled])', ch); if (!choice && !btn) return;
      const hint = h(`<button type="button" class="taphint">👆 ${esc(t(choice ? 'hint_choose' : 'hint_tap'))}</button>`);
      hint.onclick = () => { hint.remove(); if (!choice && btn) btn.click(); else ch.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); };
      ch.parentElement.insertBefore(hint, ch); ch.classList.add('nudge'); setTimeout(() => ch.classList.remove('nudge'), 1600);
      hint.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
      this.ev('dor_dica', { a: Dorama.ep, b: choice ? 'escolha' : 'continuar' });
    }, 1000);
  },
  idleStop() { clearInterval(this.idle.iv); this.idle.iv = null; if (this.idle.el && this.idle.poke) { this.idle.el.removeEventListener('pointerdown', this.idle.poke, true); this.idle.el.removeEventListener('keydown', this.idle.poke, true); } }
};

// ----- contagem de minigames concluídos (para o cartão do dorama e o presente) -----
{
  const ofg = finishGame;
  finishGame = function (win, stars, best) {
    const r = ofg.apply(this, arguments);
    try { if (current !== 'play') { const s = Store.get(); s.mgDone = (s.mgDone || 0) + 1; Store.save(); setTimeout(() => Eng.afterGame(), 900); } } catch (e) { }
    return r;
  };
}

// ----- abertura: seletor de idioma com bandeira -----
{
  const oe = Screens.open.enter;
  Screens.open.enter = function (el) {
    oe.apply(this, arguments);
    try {
      const old = $('.langsel', el); if (old) old.remove();
      const L = I18N.lang;
      const box = h(`<div class="langbox"><button type="button" class="langbtn" aria-haspopup="true" aria-expanded="false" aria-label="Language / Idioma"><span class="flag">${LANG_FLAG[L]}</span><span>${esc(LANG_NAME[L])}</span><span aria-hidden="true">▾</span></button>
        <div class="langpop" hidden>${LANGS.map(l => `<button type="button" data-lang="${l}" class="${l === L ? 'on' : ''}"><span class="flag">${LANG_FLAG[l]}</span>${esc(LANG_NAME[l])}</button>`).join('')}</div></div>`);
      el.appendChild(box);
      const btn = $('.langbtn', box), pop = $('.langpop', box);
      btn.onclick = () => { pop.hidden = !pop.hidden; btn.setAttribute('aria-expanded', String(!pop.hidden)); Sfx.click(); };
      $$('[data-lang]', pop).forEach(b => b.onclick = () => { const l = b.dataset.lang; pop.hidden = true; if (l !== I18N.lang) setLang(l, 1); });
      // o idioma veio do aparelho (não da página): mostra a troca de volta em 1 toque
      if (I18N.auto) {
        const a = I18N.auto;
        if (!Eng._autoEv) { Eng._autoEv = 1; Eng.ev('idioma_trocado', { a: a.de, b: a.para, n1: 0 }); }
        const alt = h(`<button type="button" class="langalt"><span class="flag">${LANG_FLAG[a.de]}</span>${esc(LANG_NAME[a.de])}?</button>`);
        alt.onclick = () => setLang(a.de, 2); box.appendChild(alt);
      }
    } catch (e) { console.warn('lang', e); }
  };
}

// ----- hub: cartão do dorama + aviso de amanhã -----
{
  const oh = Screens.hub.enter;
  Screens.hub.enter = function (el) {
    const r = oh.apply(this, arguments);
    try {
      const s = Store.get(), wrap = $('.wrap', el);
      if ((s.mgDone || 0) >= 1 && wrap) { const c = Eng.doramaCard('hub'); if (c) wrap.insertBefore(c, $('.hubgrid', wrap)); }
      if (wrap) wrap.appendChild(Eng.tomorrow());
      setTimeout(() => Eng.gift('hub'), 1200);
      const home = $('.topbar [data-go="open"]', el);
      if (home) home.addEventListener('click', () => { if ((s.plays || 0) > 0) setTimeout(() => toast(esc(t('tomorrow_card'))), 500); });
    } catch (e) { console.warn('hub eng', e); }
    return r;
  };
}

// ----- lista de doramas: episódio do favorito em destaque -----
{
  const od = Screens.dorama.enter;
  Screens.dorama.enter = function (el) {
    const r = od.apply(this, arguments);
    try {
      const fav = Eng.fav(), tile = fav && $(`.epgrid [data-arg="${fav}"]`, el);
      if (tile) { tile.classList.add('favep'); $('b', tile)?.insertAdjacentHTML('beforebegin', `<span class="favtag">💜 ${esc(t('your_fav'))}</span>`); }
    } catch (e) { }
    return r;
  };
}

// ----- dentro do dorama: progresso, 1ª cena mais rápida, dica de ociosidade, convite ao próximo episódio -----
{
  const P = Screens.play, os = P.show, ot = P.type, oen = P.enter, ol = P.leave, oend = P.ending;
  P.enter = async function (el, id) { Eng.dn = 0; const r = await oen.apply(this, arguments); Eng.idleStart(el); return r; };
  P.show = function (el, sid, first) { try { Eng.prog(el, sid, first); } catch (e) { } Eng.idle.t = Date.now(); return os.apply(this, arguments); };
  // a introdução (1ª cena) digita no dobro da velocidade: a 1ª escolha chega mais cedo sem mudar a história
  P.type = function (node, txt, step, tok) { return ot.call(this, node, txt, Eng.dn <= 1 ? (step || 1) * 2 : step, tok); };
  P.leave = function () { Eng.idleStop(); return ol.apply(this, arguments); };
  P.ending = function (el, c, cast) {
    const r = oend.apply(this, arguments);
    try {
      const panel = $('.ending', el); if (!panel) return r;
      const id = Eng.nextEp(Dorama.ep), m = memberOf(id);
      const nx = h(`<div class="nextep" style="--mc:${m.color};--mc2:${m.color2}"><p class="sticker">${esc(t('next_ep_title'))}</p><button type="button" class="btn big" id="nextep">▶ ${esc(m.name)} · Ep.1</button></div>`);
      $('#nextep', nx).onclick = () => { Eng.ev('dorama_cartao_clic', { a: 'fim_dorama', b: id }); go('play', id); };
      Eng.ev('dorama_cartao_visto', { a: 'fim_dorama', b: id });
      const row = $(':scope > .row.mt', panel); panel.insertBefore(nx, row || null); panel.appendChild(Eng.tomorrow());
    } catch (e) { console.warn('ending eng', e); }
    return r;
  };
}
