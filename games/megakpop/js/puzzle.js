'use strict';
// ===== QUEBRA-CABEÇA (10º minigame, 16/12): artes MEGAKPOP dos 7, 3x3 → 6x6, tocar OU arrastar, coleção, Trilha da Fã =====
// Imagens: img/puzzle/<id>.webp (1080) e <id>-s.webp (540), carregadas só ao abrir. Estado: Store.puzzle = { done:{id:[grades]}, best:{grade:segs} }.
// Analytics: j_ini/j_fim/j_aband (MK.gStart/gEnd) + puzzle_nivel (a=imagem, n1=grade). Testes: tests/puzzle.js.
const PZ_IMGS = [
  // artes MEGAKPOP intercaladas com as fotos do grupo enviadas pelo dono (ids f*), 17/12
  { id: '01-estudio' }, { id: 'f3-ternos' }, { id: '02-estadio' }, { id: 'f1-estudio' }, { id: '07-praia' }, { id: 'f4-azul' },
  { id: '03-ternos' }, { id: 'f6-claro' }, { id: '04-futurista' }, { id: 'f2-show' }, { id: '05-retro' }, { id: 'f5-pb' },
  { id: '06-gala' }, { id: '08-natal' }, { id: '09-lightsticks' }, { id: '10-festa-fa', diamond: 1 }
];
const PZ_GRIDS = [3, 4, 5, 6];
const PZ_START = 3;                       // imagens livres no começo; cada imagem montada pela 1ª vez libera a próxima
const PZ_PAR = { 3: 60, 4: 150, 5: 300, 6: 540 };   // segundos para 3 estrelas
const PZ = {
  st() { const s = Store.get(); s.puzzle = s.puzzle || { done: {}, best: {} }; s.puzzle.done = s.puzzle.done || {}; s.puzzle.best = s.puzzle.best || {}; return s.puzzle; },
  T(k, v) { const x = t(k, v); return x === k ? k : x; },
  src(id, small) { return 'img/puzzle/' + id + (small ? '-s' : '') + '.webp?v=1'; },
  big() { return Math.min(innerWidth, innerHeight * 1.5) > 560 && !LITE; },
  doneCount() { return Object.keys(this.st().done).length; },
  diamond() { try { return typeof Trilha !== 'undefined' && Trilha.D && Trilha.D.games.puzzle && Trilha.lv('puzzle') >= 4; } catch (e) { return false; } },
  unlocked(im) {
    if (this.st().done[im.id]) return true;
    if (im.diamond) return this.diamond();
    const free = PZ_IMGS.filter(x => !x.diamond); return free.indexOf(im) < PZ_START + this.doneCount();
  },
  gridOk(n) { const d = this.st().done; if (n === 3) return true; return Object.values(d).some(a => a.includes(n - 1)); },  // 4x4 depois de montar um 3x3, e assim por diante
  daily() { return typeof Trilha !== 'undefined' && Trilha.isDaily && Trilha.isDaily('puzzle'); },
  trDiff() { try { return typeof Trilha !== 'undefined' && Trilha.diff ? Trilha.diff('puzzle') : {}; } catch (e) { return {}; } },
  rngFor(seed) { return typeof Seed !== 'undefined' ? Seed.rng(seed, 'pz') : Math.random; },
  // embaralha garantindo que nenhuma peça comece no lugar certo (derangement simples com a semente)
  shuffle(n, seed) {
    const r = this.rngFor(seed), N = n * n, a = [...Array(N).keys()];
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    for (let i = 0; i < N; i++) if (a[i] === i) { const k = (i + 1) % N; [a[i], a[k]] = [a[k], a[i]]; }
    return a;
  },
  stars(n, secs, moves, peeks) {
    const N = n * n; let s = 3;
    if (secs > PZ_PAR[n]) s--; if (moves > N * 1.4) s--; if (peeks > 0) s--; if (secs > PZ_PAR[n] * 2.5) s--;
    return Math.max(1, s);
  },
  preload(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); },
  cur: null
};

Screens.puzzle = {
  enter(el, arg) {
    const box = gameShell(el, 'puzzle', 'data-pz="1"');
    $('.stagebg', el).insertAdjacentHTML('beforeend', '<div class="pz-bg" aria-hidden="true">' + Array.from({ length: LITE ? 6 : 14 }, (_, i) => `<i style="--i:${i};left:${(i * 37) % 96}%;animation-delay:${-i * 1.3}s"></i>`).join('') + '</div>');
    const daily = PZ.daily(), duel = typeof Share !== 'undefined' && Share.run && Share.run.jogo === 'puzzle' && Share.run.duel;
    if (daily || duel) { // desafio do dia / duelo: imagem e embaralhamento pela semente, grade da base (3x3 do dia; duelo 4x4 se a amiga tiver)
      const seed = daily ? Trilha.dailySeed('puzzle') : Share.run.seed, r = PZ.rngFor(seed + 'img');
      const pool = PZ_IMGS.filter(x => !x.diamond), im = pool[Math.floor(r() * pool.length)];
      return this.play(el, box, im, PZ.trDiff().n || 3, seed, daily ? 'dia' : 'duelo');
    }
    this.menu(el, box);
  },
  menu(el, box) {
    const st = PZ.st(), td = PZ.trDiff();
    const sel = this.selN = this.selN && PZ.gridOk(this.selN) ? this.selN : Math.max(...PZ_GRIDS.filter(n => PZ.gridOk(n)).filter(n => !td.n || n <= Math.max(td.n, 3)));
    const grids = PZ_GRIDS.map(n => { const ok = PZ.gridOk(n); return `<button type="button" class="pz-lv ${n === sel ? 'on' : ''} ${ok ? '' : 'locked'}" data-n="${n}" ${ok ? '' : 'aria-disabled="true"'}><b>${n}×${n}</b><small>${esc(PZ.T('pz_lv_' + n))}</small>${ok ? (st.best[n] ? `<i>⏱ ${st.best[n]}s</i>` : '') : '<i>🔒</i>'}</button>`; }).join('');
    const tiles = PZ_IMGS.map((im, i) => {
      const ok = PZ.unlocked(im), d = st.done[im.id] || [];
      return `<button type="button" class="pz-pic ${ok ? '' : 'locked'} ${d.length ? 'done' : ''}" data-i="${i}" style="animation-delay:${i * .05}s" aria-label="${esc(PZ.T('pz_pic', { n: i + 1 }))}">${ok ? `<img src="${PZ.src(im.id, true)}" alt="" loading="lazy" decoding="async">` : `<span class="pz-lock">🔒</span><small>${esc(im.diamond ? PZ.T('pz_lock_diamond') : PZ.T('pz_lock_next'))}</small>`}${d.length ? `<span class="pz-done">${d.sort().map(n => n + '×' + n).join(' · ')} ✓</span>` : ''}${im.diamond ? '<span class="pz-gem">💎</span>' : ''}</button>`;
    }).join('');
    box.innerHTML = `<div class="pz-menu"><h2 class="sticker pz-title">🧩 ${esc(PZ.T('g_puzzle'))}</h2><p class="sub">${esc(PZ.T('pz_intro'))}</p>
      <div class="pz-lvs" role="group" aria-label="${esc(PZ.T('pz_level'))}">${grids}</div>
      <h3 class="sticker">🖼️ ${esc(PZ.T('pz_gallery'))} <small class="muted">${PZ.doneCount()}/${PZ_IMGS.length}</small></h3><div class="pz-gal">${tiles}</div></div>`;
    $$('.pz-lv', box).forEach(b => b.onclick = () => { const n = +b.dataset.n; if (!PZ.gridOk(n)) { Sfx.bad(); toast('🔒 ' + esc(PZ.T('pz_lock_grid', { n: n - 1 }))); return; } this.selN = n; Sfx.click(); $$('.pz-lv', box).forEach(x => x.classList.toggle('on', x === b)); });
    $$('.pz-pic', box).forEach(b => b.onclick = () => {
      const im = PZ_IMGS[+b.dataset.i];
      if (!PZ.unlocked(im)) { Sfx.bad(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); toast('🔒 ' + esc(im.diamond ? PZ.T('pz_lock_diamond') : PZ.T('pz_lock_next'))); return; }
      Sfx.pop(); FX.at(b, 14); this.play(el, box, im, this.selN, (typeof Seed !== 'undefined' ? Seed.make() : String(Date.now())), 'normal');
    });
  },
  async play(el, box, im, n, seed, modo) {
    box.innerHTML = `<div class="pz-load center"><div class="pz-spin">🧩</div></div>`;
    const src = PZ.src(im.id, !PZ.big()), img = await PZ.preload(src);
    if (!img) { box.innerHTML = `<div class="qbox panel center"><p>⚠️ ${esc(t('error') === 'error' ? 'Error' : t('error'))}</p><button class="btn" data-go="hub">←</button></div>`; return; }
    if (current !== 'puzzle') return;
    const N = n * n, perm = PZ.shuffle(n, seed); // perm[pos] = peça que está na posição
    const S = PZ.cur = { im: im.id, n, seed, modo, perm, moves: 0, peeks: 0, t0: 0, secs: 0, sel: -1, done: false, locked: new Set() };
    try { MK.gStart('puzzle', { b: n + 'x' + n, modo: modo === 'duelo' ? 'duelo' : 'normal' }); MK.ev('puzzle_nivel', { a: im.id, n1: n, b: modo }); } catch (e) { }
    const ratio = img.naturalWidth / img.naturalHeight;
    box.innerHTML = `<div class="pz-play"><div class="pz-hud"><span class="pill">⏱ <b class="pz-time">0</b>s</span><span class="pill">🔀 <b class="pz-moves">0</b></span><span class="pill pz-left">🧩 <b>0</b>/${N}</span><button type="button" class="btn small dark pz-peek">👁️ ${esc(PZ.T('pz_peek'))}</button></div>
      <div class="pz-board" style="--n:${n};--ar:${ratio}" role="grid" aria-label="${esc(PZ.T('g_puzzle'))}"></div>
      <p class="muted center pz-tip">${esc(PZ.T('pz_tip'))}</p>
      <div class="pz-preview"><img src="${src}" alt=""><div class="pz-count"><b>3</b></div></div></div>`;
    const board = $('.pz-board', box), prev = $('.pz-preview', box);
    const W = () => board.clientWidth, H = () => board.clientHeight;
    for (let p = 0; p < N; p++) {
      const pc = h(`<div class="pz-pc" role="gridcell" tabindex="0" data-pos="${p}"></div>`);
      pc.style.backgroundImage = `url("${src}")`; board.appendChild(pc);
    }
    const pcs = $$('.pz-pc', board);
    const paint = () => {
      const lock = S.locked; let ok = 0;
      pcs.forEach((pc, pos) => {
        const k = S.perm[pos], x = k % n, y = (k / n) | 0;
        pc.style.backgroundSize = `${n * 100}% ${n * 100}%`;
        pc.style.backgroundPosition = `${n > 1 ? x / (n - 1) * 100 : 0}% ${n > 1 ? y / (n - 1) * 100 : 0}%`;
        const right = k === pos; pc.classList.toggle('ok', right); pc.classList.toggle('sel', pos === S.sel);
        pc.dataset.k = k; if (right) ok++;
        if (right && !lock.has(pos)) { lock.add(pos); if (S.t0) { pc.classList.remove('snap'); void pc.offsetWidth; pc.classList.add('snap'); } }
      });
      $('.pz-left b', box).textContent = ok; S.ok = ok;
      return ok;
    };
    paint();
    // prévia de 3 s
    const cnt = $('.pz-count b', prev); let c = 3;
    await new Promise(res => { const iv = setInterval(() => { c--; if (c <= 0 || current !== 'puzzle') { clearInterval(iv); res(); } else { cnt.textContent = c; Sfx.tone && Sfx.tone(880, .05, 'sine', .05); } }, PZ.fast ? 10 : 1000); });
    if (current !== 'puzzle') return;
    prev.classList.add('gone'); S.t0 = performance.now(); Sfx.whoosh();
    const tick = setInterval(() => { if (S.done || current !== 'puzzle' || !board.isConnected) return clearInterval(tick); if (document.hidden || prev.classList.contains('show')) { S.t0 += 500; return; } S.secs = Math.floor((performance.now() - S.t0) / 1000) + S.peeks * 10; $('.pz-time', box).textContent = S.secs; }, 500);
    const swap = (a, b) => {
      if (S.done || a === b || a < 0 || b < 0 || S.locked.has(a) || S.locked.has(b)) return false;
      [S.perm[a], S.perm[b]] = [S.perm[b], S.perm[a]]; S.moves++; S.sel = -1;
      $('.pz-moves', box).textContent = S.moves;
      const before = S.locked.size, ok = paint();
      if (S.locked.size > before) { Sfx.ok(); if (!RM) { const pc = pcs[S.locked.has(a) && S.perm[a] === a ? a : b]; FX.at(pc, 10, { speed: 5 }); } } else Sfx.pop();
      try { MK.et('puzzle', ok, N); } catch (e) { }
      if (ok === N) this.win(el, box, S, src, ratio);
      return true;
    };
    S.swap = swap; // usado pelos testes
    // ---- tocar: seleciona e troca
    const tap = pos => { if (S.done || S.locked.has(pos)) { if (S.locked.has(pos)) { pcs[pos].classList.remove('nope'); void pcs[pos].offsetWidth; pcs[pos].classList.add('nope'); } return; } if (S.sel < 0) { S.sel = pos; Sfx.click(); paint(); } else if (S.sel === pos) { S.sel = -1; paint(); } else swap(S.sel, pos); };
    // ---- arrastar (pointer events: mouse e toque)
    let drag = null;
    const posAt = (x, y) => { const r = board.getBoundingClientRect(); if (x < r.left || y < r.top || x >= r.right || y >= r.bottom) return -1; return Math.floor((y - r.top) / r.height * n) * n + Math.floor((x - r.left) / r.width * n); };
    board.addEventListener('pointerdown', e => {
      const pc = e.target.closest('.pz-pc'); if (!pc || S.done) return; const pos = +pc.dataset.pos;
      drag = { pos, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, ghost: null };
      try { board.setPointerCapture(e.pointerId); } catch (x) { }
    });
    board.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 8 && !S.locked.has(drag.pos)) {
        drag.moved = true; const pc = pcs[drag.pos], r = pc.getBoundingClientRect();
        const g = pc.cloneNode(); g.className = 'pz-pc pz-ghost'; g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
        document.body.appendChild(g); drag.ghost = g; drag.r = r; pc.classList.add('lift'); S.sel = -1; paint();
      }
      if (drag.moved) { e.preventDefault(); drag.ghost.style.transform = `translate(${dx}px,${dy}px) scale(1.08) rotate(${Math.max(-8, Math.min(8, dx / 20))}deg)`; const over = posAt(e.clientX, e.clientY); pcs.forEach((p, i) => p.classList.toggle('over', i === over && i !== drag.pos)); }
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
      pcs.forEach(p => p.classList.remove('over', 'lift'));
      if (d.ghost) { d.ghost.remove(); const to = posAt(e.clientX, e.clientY); if (to >= 0 && to !== d.pos && !swap(d.pos, to)) Sfx.bad(); }
      else if (e.type === 'pointerup') tap(d.pos);
    };
    board.addEventListener('pointerup', end); board.addEventListener('pointercancel', end);
    board.addEventListener('keydown', e => { const pc = e.target.closest('.pz-pc'); if (pc && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(+pc.dataset.pos); } });
    // ---- ver imagem: +10 s e perde 1 estrela
    $('.pz-peek', box).onclick = () => {
      if (S.done || prev.classList.contains('show')) return; S.peeks++; Sfx.whoosh(); toast('👁️ ' + esc(PZ.T('pz_peek_cost')));
      $('.pz-count', prev).style.display = 'none'; prev.classList.remove('gone'); prev.classList.add('show');
      setTimeout(() => { prev.classList.remove('show'); prev.classList.add('gone'); }, PZ.fast ? 10 : 2000);
    };
  },
  win(el, box, S, src, ratio) {
    S.done = true; S.secs = Math.max(1, Math.floor((performance.now() - S.t0) / 1000) + S.peeks * 10);
    const before = PZ_IMGS.filter(x => PZ.unlocked(x)).map(x => x.id);
    const st = PZ.st(), n = S.n, first = !st.done[S.im], newGrid = !(st.done[S.im] || []).includes(n);
    st.done[S.im] = [...new Set([...(st.done[S.im] || []), n])];
    const prevBest = st.best[n]; if (!prevBest || S.secs < prevBest) st.best[n] = S.secs;
    const s = Store.get(); const score = Math.max(1, Math.round(n * n * 100 / Math.max(1, S.secs / 10 + S.moves / (n * n)) ));
    if (!s.best.puzzle || score > s.best.puzzle) s.best.puzzle = score; Store.save();
    const stars = PZ.stars(n, S.secs, S.moves, S.peeks), earned = 4 + stars * 3 + (n - 3) * 4;
    try { MK.gEnd({ score, max: undefined, win: true, acertos: n * n, dicas: S.peeks, result: 'win' }); } catch (e) { }
    finishGame(true, earned);
    const freed = PZ_IMGS.some(x => PZ.unlocked(x) && !before.includes(x.id));
    const nextGrid = newGrid && n < 6 && Object.values(st.done).filter(a => a.includes(n)).length === 1 ? n + 1 : 0;
    const board = $('.pz-board', box); board.classList.add('solved');
    setTimeout(() => {
      if (current !== 'puzzle') return;
      box.innerHTML = `<div class="result pz-win"><h2 class="sticker">🧩 ${esc(PZ.T('pz_win'))}</h2>
        <p class="pz-stars" aria-label="${stars}/3">${[1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="animation-delay:${.2 + i * .25}s">★</span>`).join('')}</p>
        <div class="pz-full" style="--ar:${ratio}"><img src="${src}" alt=""><i class="pz-shine"></i></div>
        <p class="pz-stats"><span class="pill">${n}×${n}</span><span class="pill">⏱ ${S.secs}s</span><span class="pill">🔀 ${S.moves}</span>${S.peeks ? `<span class="pill">👁️ ${S.peeks}</span>` : ''}<span class="pill">⭐ +${earned}</span></p>
        ${prevBest && S.secs < prevBest ? `<p class="sticker pz-rec">🏆 ${esc(PZ.T('pz_record'))}</p>` : ''}
        ${freed ? `<p class="pz-unl">🔓 ${esc(PZ.T('pz_unlocked_pic'))}</p>` : ''}${nextGrid ? `<p class="pz-unl">🔓 ${esc(PZ.T('pz_unlocked_grid', { n: nextGrid }))}</p>` : ''}
        <div class="row center"><button type="button" class="btn yellow pz-share">📤 ${esc(t('share'))}</button><button type="button" class="btn pz-again">🔁 ${esc(PZ.T('pz_again'))}</button><button type="button" class="btn dark pz-gal-b">🖼️ ${esc(PZ.T('pz_gallery'))}</button></div></div>`;
      FX.confetti(120); Sfx.fanfare();
      $('.pz-share', box).onclick = () => { const o = { jogo: 'puzzle', titulo: PZ.T('g_puzzle') + ' ' + n + '×' + n, pontos: S.secs, big: S.secs + 's', membro: (Store.get().profile || {}).member, extra: { linha: '⏱ ' + S.secs + 's · 🔀 ' + S.moves } }; if (typeof Share !== 'undefined' && Share.result) Share.result(o); else G2.share(o); };
      $('.pz-again', box).onclick = () => { Sfx.click(); this.selN = n; this.play(el, box, PZ_IMGS.find(x => x.id === S.im), n, typeof Seed !== 'undefined' ? Seed.make() : String(Date.now()), 'normal'); };
      $('.pz-gal-b', box).onclick = () => { Sfx.click(); this.menu(el, box); };
      try { if (typeof Trilha !== 'undefined' && Trilha.done) Trilha.done('puzzle', { score: n, max: 6, secs: S.secs, err: S.peeks, perfect: S.peeks === 0 && stars === 3 }, $('.result', box)); } catch (e) { console.warn('trilha pz', e); }
    }, PZ.fast ? 30 : 1100);
  },
  leave() { $$('.pz-ghost').forEach(g => g.remove()); }  // abandono: o roteador do analytics já marca j_aband(menu)
};
