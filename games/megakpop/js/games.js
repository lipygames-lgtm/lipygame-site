'use strict';
// dificuldade do minijogo pelo nível de mestria (js/trilha.js; desafio do dia e duelo usam a base)
function TD(g) { try { return (typeof Trilha !== 'undefined' && Trilha.diff(g)) || {}; } catch (e) { return {}; } }
// ===== tela de resultado comum =====
function showResult(el, { game, score, max, win, extra = '' }) {
  const s = Store.get(); const stars = Math.max(1, Math.round(score / Math.max(1, max) * 3));
  if (!s.best[game] || score > s.best[game]) { s.best[game] = score; Store.save(); }
  const earned = 5 + score * 2; finishGame(win, earned);
  const m = memberOf(s.profile.member);
  const box = $('.gbody', el);
  box.innerHTML = `<div class="result panel"><div class="stars">${[0, 1, 2].map(i => `<i>${i < stars ? '⭐' : '☆'}</i>`).join('')}</div><div class="big sticker">${score}/${max}</div><p>${t(win ? 'res_win' : 'res_lose')} · +${earned} ⭐</p>${extra}<div id="rcomp" class="row"></div>
    <div class="row mt"><button class="btn purple" id="rshare">📤 ${t('share_result')}</button><button class="btn yellow" id="again">↻ ${t('again')}</button><button class="btn dark" data-go="hub">${t('to_hub')}</button></div></div>`;
  const comp = memberEl(m.id, win ? 'comemorando' : 'preocupado', 130); $('#rcomp', box).appendChild(comp);
  $('#rcomp', box).appendChild(h(`<div class="bubble"><span class="who">${esc(m.name)}</span>${t(win ? 'comp_win' : 'comp_lose', { nick: esc(s.profile.nick) })}<span class="tag">✦ ${t('fan_scene')}</span></div>`));
  $('#again', box).onclick = () => go(game);
  $('#rshare', box).onclick = async () => shareCanvas(await resultCard({ title: t('g_' + game), big: score + '/' + max, lines: [t('share_beat')] }), 'megakpop-' + game);
}
function gameShell(el, id, extraBg = '') {
  el.innerHTML = `<div class="stagebg" ${extraBg}><div class="dots"></div></div>${topbar(t('g_' + id))}<div class="wrap"><div class="gbody"></div></div>`;
  Hub.send('fase', Sess.done + 1); return $('.gbody', el);
}
function quizRound(box, { qs, onDone, render }) {
  let i = 0, score = 0;
  const next = () => {
    if (i >= qs.length) return onDone(score);
    const q = qs[i], lim = TD(current).qtime || 0;
    box.innerHTML = `<div class="qbox"><div class="progress"><i style="width:${i / qs.length * 100}%"></i></div>${lim ? '<div class="progress trtime"><i></i></div>' : ''}${render ? render(q, i) : ''}<div class="qtext">${esc(q.q)}</div><div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="center muted" style="font-size:12px">${q.src ? t('source') + ': ' + esc(q.src) : ''}</p></div>`;
    const stopT = lim ? Trilha.timer(box, lim, () => { if (box.dataset.lock) return; box.dataset.lock = 1; $$('.opt', box)[q.a].classList.add('ok'); Sfx.bad(); setTimeout(() => { delete box.dataset.lock; i++; next(); }, 1000); }) : () => { };
    $$('.opt', box).forEach(b => b.onclick = () => {
      if (box.dataset.lock) return; box.dataset.lock = 1; stopT();
      const ok = +b.dataset.k === q.a; b.classList.add(ok ? 'ok' : 'bad'); $$('.opt', box)[q.a].classList.add('ok');
      if (ok) { score++; Sfx.ok(); FX.at(b, 26); } else Sfx.bad();
      setTimeout(() => { delete box.dataset.lock; i++; next(); }, 1000);
    });
  };
  next();
}

// ===== 1. ADIVINHE A MÚSICA (player oficial do YouTube, vídeo borrado) =====
Screens.guess = {
  async enter(el) {
    const box = gameShell(el, 'guess');
    const rounds = shuffle(TRACKS).slice(0, 5); let i = 0, score = 0, player = null;
    box.innerHTML = `<div class="qbox center"><div class="ytbox" id="yt"><div class="curtain"><div><div class="eq stop"><i></i><i></i><i></i><i></i><i></i></div><p class="sticker" id="ytmsg">${t('loading_player')}</p></div></div></div><div id="gq"></div></div>`;
    const yt = $('#yt', box);
    try { player = await YT_API.player(yt, rounds[0].id, { onState: e => { $('.eq', yt)?.classList.toggle('stop', e.data !== 1); } }); ActivePlayers.add(player); this.player = player; }
    catch (e) { $('#ytmsg', box).textContent = t('player_error'); }
    if (current !== 'guess') { try { player && player.destroy(); } catch (e) { } return; }
    const round = () => {
      if (i >= rounds.length) { try { player && player.stopVideo(); } catch (e) { } return showResult(el, { game: 'guess', score, max: rounds.length, win: score >= 3 }); }
      const r = rounds[i]; MK.cq('guess', r.id, i + 1, rounds.length); yt.classList.remove('reveal');
      const dg = TD('guess'), opts = shuffle([r].concat(shuffle(TRACKS.filter(x => x.t !== r.t)).slice(0, (dg.opts || 4) - 1)));
      $('#gq', box).innerHTML = `<div class="progress"><i style="width:${i / rounds.length * 100}%"></i></div><div class="qtext">${t('guess_q')}</div><div class="opts">${opts.map(o => `<button class="opt" data-t="${esc(o.t)}">${esc(o.t)}</button>`).join('')}</div>${dg.replay === 0 ? '' : `<div class="row mt"><button class="btn small purple" id="replay">🔁 ${t('replay')}</button></div>`}`;
      const start = 45 + Math.floor(Math.random() * 30);
      const play = () => { if (!player) return; try { player.loadVideoById({ videoId: r.id, startSeconds: start, endSeconds: start + (dg.clip || 12) }); } catch (e) { } $('#ytmsg', box).textContent = '🎧 ' + t('listen'); };
      play(); if ($('#replay', box)) $('#replay', box).onclick = play;
      $$('#gq .opt', box).forEach(b => b.onclick = () => {
        if (box.dataset.lock) return; box.dataset.lock = 1;
        const ok = b.dataset.t === r.t; b.classList.add(ok ? 'ok' : 'bad'); $$('#gq .opt', box).find(x => x.dataset.t === r.t).classList.add('ok');
        if (ok) { score++; Sfx.ok(); FX.at(b, 30); } else Sfx.bad();
        yt.classList.add('reveal'); $('#ytmsg', box).textContent = r.t + ' · ' + r.y;
        setTimeout(() => { delete box.dataset.lock; i++; round(); }, 2600);
      });
    };
    round();
  },
  leave() { try { this.player && (this.player.stopVideo(), ActivePlayers.delete(this.player), this.player.destroy()); } catch (e) { } this.player = null; }
};

// ===== 2. QUIZ POR ERA (só perguntas com fonte) =====
let QUIZ = null;
// Base pt (respostas 'a' e fontes) + textos do idioma em data/quiz/quiz-<lang>.json; o que faltar cai pro inglês e depois pro pt.
let QUIZ_LANG = null, QUIZ_FULL = true;
const getJSON = async u => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch (e) { return null; } };
async function quizData() {
  if (QUIZ && QUIZ_LANG === I18N.lang) return QUIZ;
  const base = (await getJSON('data/quiz-pt.json')) || {}; const l = I18N.lang;
  const tr = l === 'pt' ? null : await getJSON('data/quiz/quiz-' + l + '.json');
  const en = l === 'pt' || l === 'en' ? null : await getJSON('data/quiz/quiz-en.json');
  QUIZ_FULL = true; QUIZ = {};
  for (const k in base) QUIZ[k] = base[k].map((x, i) => {
    const pick = s => s && s[k] && s[k][i] && s[k][i].q && Array.isArray(s[k][i].o) && s[k][i].o.length === x.o.length ? s[k][i] : null;
    const y = l === 'pt' ? null : pick(tr) || pick(en); if (l !== 'pt' && !pick(tr)) QUIZ_FULL = false;
    const src = x.src === '(título do MV)' ? '(' + t('src_mv_title') + ')' : x.src === '(título do vídeo)' ? '(' + t('src_video_title') + ')' : x.src;
    return y ? { ...x, qid: 'c:' + k.replace(/\s+/g, '_') + ':' + i, q: y.q, o: y.o, src } : { ...x, qid: 'c:' + k.replace(/\s+/g, '_') + ':' + i, src };
  });
  QUIZ_LANG = l; return QUIZ;
}
function eraQuestions(era) {
  // geradas da tabela de eras (Wikipedia, discografia) — fonte [1]
  const out = []; const others = ERAS.filter(e => e.id !== era.id);
  era.singles.forEach(sn => out.push({ q: t('q_era_single', { s: sn }), o: shuffle([era.name].concat(shuffle(others).slice(0, 3).map(e => e.name))), src: 'Wikipedia [1]', ans: era.name }));
  TRACKS.filter(x => x.era === era.id).forEach(tr => { const ys = shuffle([...new Set(TRACKS.map(z => z.y))].filter(y => y !== tr.y)).slice(0, 3); out.push({ q: t('q_year', { s: tr.t }), o: shuffle([String(tr.y)].concat(ys.map(String))), src: 'HYBE LABELS (YouTube)', ans: String(tr.y) }); });
  return out.map((q, i) => ({ ...q, a: q.o.indexOf(q.ans), qid: 'e:' + era.id + ':' + i }));
}
Screens.quiz = {
  async enter(el) {
    const box = gameShell(el, 'quiz'); const data = await quizData();
    const cats = [{ k: 'BTS', n: 'BTS & ARMY' }].concat(MEMBERS.map(m => ({ k: m.name, n: m.name })));
    box.innerHTML = `<h2 class="title sticker">📚 ${t('g_quiz')}</h2><p class="sub">${t('quiz_pick')}</p><h3 class="sticker">${t('by_era')}</h3><div class="grid" id="eras">${ERAS.map((e, i) => `<button class="tile" style="--c1:${e.color};--c2:#14063a;animation-delay:${i * .04}s" data-e="${e.id}"><span class="ico">${icoImg('livros', '💿')}</span><b>${esc(e.name)}</b><small>${e.year}</small></button>`).join('')}</div>
      <h3 class="sticker mt">${t('by_member')}</h3><div class="grid">${cats.map((c, i) => { const m = MEMBER_BY_NAME[c.k.toLowerCase()]; return `<button class="tile" style="--c1:${m ? m.color : '#8955F7'};--c2:#14063a;animation-delay:${i * .04}s" data-c="${esc(c.k)}"><span class="ico">${icoImg('lupa', m ? '⭐' : '💜')}</span><b>${esc(c.n)}</b><small>${(data[c.k] || []).length} ${t('questions')}</small></button>`; }).join('')}</div>
      ${!QUIZ_FULL ? `<p class="muted center mt" style="font-size:12px">${t('quiz_lang_note')}</p>` : ''}`;
    const run = (qs) => quizRound(box, { qs, onDone: sc => showResult(el, { game: 'quiz', score: sc, max: qs.length, win: sc >= Math.ceil(qs.length * .6) }) });
    $$('[data-e]', box).forEach(b => b.onclick = () => run(shuffle(eraQuestions(ERAS.find(e => e.id === b.dataset.e))).slice(0, 6)));
    $$('[data-c]', box).forEach(b => b.onclick = () => run(shuffle(data[b.dataset.c] || []).slice(0, 8)));
  }
};

// ===== 3. QUEM É QUEM =====
Screens.who = {
  enter(el) {
    const box = gameShell(el, 'who');
    const clues = []; MEMBERS.forEach(m => { clues.push({ m, k: 'bt21', c: t('clue_bt21', { x: m.bt21 }) }); clues.push({ m, k: 'bday', c: t('clue_bday', { x: m.bday }) }); clues.push({ m, k: 'real', c: t('clue_real', { x: m.real }) }); });
    const qs = shuffle(clues).slice(0, 8); let i = 0, score = 0;
    const next = () => {
      if (i >= qs.length) return showResult(el, { game: 'who', score, max: qs.length, win: score >= 5 });
      const q = qs[i]; MK.cq('who', q.m.id + ':' + q.k, i + 1, qs.length, q.m.id);
      box.innerHTML = `<div class="qbox"><div class="progress"><i style="width:${i / qs.length * 100}%"></i></div><div class="qtext">🕵️ ${esc(q.c)}</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(96px,1fr))" id="mm"></div></div>`;
      MEMBERS.forEach(m => { const b = h(`<button class="tile" style="--c1:${m.color};--c2:#14063a;min-height:0;padding:6px" data-m="${m.id}"></button>`); b.appendChild(memberEl(m.id, 'pensativo', 80)); $('#mm', box).appendChild(b); });
      const lim = TD('who').qtime || 0; if (lim) $('.progress', box).insertAdjacentHTML('afterend', '<div class="progress trtime"><i></i></div>');
      const stopT = lim ? Trilha.timer(box, lim, () => { if (box.dataset.lock) return; box.dataset.lock = 1; Sfx.bad(); const r = $(`#mm [data-m="${q.m.id}"]`, box); r.style.outline = '4px solid #3ee08a'; setTimeout(() => { delete box.dataset.lock; i++; next(); }, 1000); }) : () => { };
      $$('#mm .tile', box).forEach(b => b.onclick = () => {
        if (box.dataset.lock) return; box.dataset.lock = 1; stopT(); const ok = b.dataset.m === q.m.id;
        b.querySelector('.mbr').replaceWith(memberEl(b.dataset.m, ok ? 'comemorando' : 'surpreso', 80));
        if (ok) { score++; Sfx.ok(); FX.at(b, 30); } else { Sfx.bad(); b.style.animation = 'shake .4s'; const r = $(`#mm [data-m="${q.m.id}"]`, box); r.style.outline = '4px solid #3ee08a'; }
        setTimeout(() => { delete box.dataset.lock; i++; next(); }, 1000);
      });
    };
    next();
  }
};

// ===== 4. FANCHANT / LIGHTSTICK NO RITMO =====
// Chamada de nomes dos guias oficiais (BTS-grupo-e-ARMY.md §8). Batida própria (sintetizada).
const CHANT = ['Kim Namjoon!', 'Kim Seokjin!', 'Min Yoongi!', 'Jung Hoseok!', 'Park Jimin!', 'Kim Taehyung!', 'Jeon Jungkook!', 'BTS!'];
Screens.chant = {
  enter(el) {
    const box = gameShell(el, 'chant');
    box.innerHTML = `<p class="sub">${t('chant_help')}</p><div class="lane" id="lane"><div class="flash"></div><div class="chant" id="chtx"></div><div class="hit"></div><div class="judge" id="jg"></div></div><div class="row mt"><button class="btn big" id="tap">💜 ${t('tap')}</button></div>`;
    const lane = $('#lane', box), dc = TD('chant'), BPM = dc.bpm || 104, WIN = dc.win || .28, beat = 60 / BPM; const notes = [];
    const total = 24; for (let k = 0; k < total; k++) notes.push({ tb: 4 + k * 2, name: CHANT[k % 8], m: MEMBERS[k % 8] || null, el: null, done: false });
    let t0 = performance.now() / 1000 + .3, score = 0, combo = 0, run = true, lastBeat = -1;
    const travel = 2.2; // segundos de queda
    const loop = () => {
      if (!run) return; const now = performance.now() / 1000 - t0, H = lane.clientHeight, hitY = H - 70;
      const b = Math.floor(now / beat); if (b !== lastBeat && b >= 0) { lastBeat = b; Sfx.beat(b % 4 === 0); }
      for (const n of notes) {
        const tt = n.tb * beat; const dt = tt - now;
        if (!n.el && dt < travel && !n.done) { const c = n.m ? n.m.color : '#FFE500'; n.el = h(`<div class="note" style="background:${c};color:${c}"><span style="color:#000">${esc(n.name.replace('!', ''))}</span></div>`); lane.appendChild(n.el); }
        if (n.el) { const y = hitY - dt / travel * hitY - 32; n.el.style.transform = `translateY(${y}px)`; if (dt < -.25 && !n.done) { n.done = true; n.el.remove(); n.el = null; combo = 0; judge('miss'); } }
      }
      if (notes.every(n => n.done)) { run = false; return showResult(el, { game: 'chant', score, max: total, win: score >= total * .6 }); }
      requestAnimationFrame(loop);
    };
    const judge = (k, name) => { const j = $('#jg', box); j.textContent = t('j_' + k) + (combo > 2 ? ' x' + combo : ''); j.style.color = k === 'perfect' ? '#FFE500' : k === 'good' ? '#3ee08a' : '#ff5a7a'; j.style.animation = 'none'; void j.offsetWidth; j.style.animation = 'chantpop .4s'; if (name) $('#chtx', box).innerHTML = `<span class="sticker">${esc(name)}</span>`; };
    const tap = () => {
      if (!run) return; const now = performance.now() / 1000 - t0;
      let best = null; for (const n of notes) { if (n.done) continue; const d = Math.abs(n.tb * beat - now); if (!best || d < best.d) best = { n, d }; }
      lane.classList.add('hitfx'); setTimeout(() => lane.classList.remove('hitfx'), 80);
      if (best && best.d < WIN) { const n = best.n; n.done = true; const r = n.el?.getBoundingClientRect(); n.el?.remove(); n.el = null; combo++; score++; const pf = best.d < .1; judge(pf ? 'perfect' : 'good', n.name); Sfx.tone(pf ? 1320 : 990, .1, 'triangle', .1); if (r) FX.burst(r.left + 32, r.top + 32, pf ? 18 : 8, { colors: ['#8955F7', '#C4A8FF', '#fff', '#FFE500'] }); }
      else { combo = 0; }
    };
    $('#tap', box).addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
    lane.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
    this.key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); tap(); } }; addEventListener('keydown', this.key);
    let pausedAt = 0;
    this.pause = () => { if (!run) return; run = false; pausedAt = performance.now() / 1000; };
    this.resume = () => { if (!pausedAt || current !== 'chant') return; t0 += performance.now() / 1000 - pausedAt; pausedAt = 0; run = true; requestAnimationFrame(loop); };
    addEventListener('mk-pause', this.pause); addEventListener('mk-resume', this.resume);
    this.stop = () => { run = false; pausedAt = 0; };
    requestAnimationFrame(loop);
  },
  leave() { this.stop && this.stop(); removeEventListener('keydown', this.key); removeEventListener('mk-pause', this.pause); removeEventListener('mk-resume', this.resume); }
};

// ===== 5. MONTE O SETLIST (ordem de lançamento) =====
Screens.setlist = {
  enter(el) {
    const box = gameShell(el, 'setlist'); let round = 0, score = 0; const N = TD('setlist').n || 5;
    const next = () => {
      if (round >= 3) return showResult(el, { game: 'setlist', score, max: 3 * N, win: score >= Math.ceil(3 * N * .67) });
      MK.et('setlist', round + 1, 3); const ys = new Set(); const pickd = shuffle(TRACKS).filter(x => !ys.has(x.y) && ys.add(x.y)).slice(0, N);
      const correct = pickd.slice().sort((a, b) => a.y - b.y); const chosen = [];
      box.innerHTML = `<div class="qbox"><div class="progress"><i style="width:${round / 3 * 100}%"></i></div><div class="qtext">🎼 ${t('setlist_q')}</div><div class="setl">${shuffle(pickd).map(x => `<button class="song" data-t="${esc(x.t)}"><span class="n"></span><span>${esc(x.t)}</span></button>`).join('')}</div><div class="row mt"><button class="btn small dark" id="undo">↶ ${t('undo')}</button></div></div>`;
      const paint = () => $$('.song', box).forEach(b => { const k = chosen.indexOf(b.dataset.t); b.classList.toggle('picked', k >= 0); b.querySelector('.n').textContent = k >= 0 ? k + 1 : ''; });
      $('#undo', box).onclick = () => { chosen.pop(); paint(); };
      $$('.song', box).forEach(b => b.onclick = () => {
        if (chosen.includes(b.dataset.t) || box.dataset.lock) return; chosen.push(b.dataset.t); paint(); Sfx.pop(); FX.at(b, 6);
        if (chosen.length === N) {
          box.dataset.lock = 1; let pts = 0;
          $$('.song', box).forEach(s => { const k = chosen.indexOf(s.dataset.t); const ok = correct[k].t === s.dataset.t || correct[k].y === TRACKS.find(z => z.t === s.dataset.t).y; if (ok) pts++; s.classList.add(ok ? 'ok' : 'bad'); s.querySelector('span:last-child').textContent += ' · ' + TRACKS.find(z => z.t === s.dataset.t).y; });
          score += pts; MK.q('setlist', { a: 'r' + (round + 1), n1: pts >= 3 ? 1 : 0, n2: pts }); pts === 5 ? (Sfx.fanfare(), FX.confetti(40)) : pts >= 3 ? Sfx.ok() : Sfx.bad();
          setTimeout(() => { delete box.dataset.lock; round++; next(); }, 2200);
        }
      });
    };
    next();
  }
};

// ===== 6. MEMÓRIA DE FOTOCARDS =====
Screens.memory = {
  enter(el) {
    const box = gameShell(el, 'memory');
    const dm = TD('memory'), P = dm.pairs || 6, pool = P > MEMBERS.length ? MEMBERS.concat([{ id: 'ot7' }]) : MEMBERS;
    const ms = shuffle(pool).slice(0, P); const deck = shuffle(ms.concat(ms));
    let open = [], found = 0, moves = 0; const t0 = Date.now();
    box.innerHTML = `<p class="sub" id="mv">${t('moves')}: 0</p><div class="mem">${deck.map((m, i) => `<div class="flip" data-m="${m.id}" data-i="${i}" style="animation:tilein .4s ${i * .03}s backwards"><div class="back">💜</div><div class="face"></div></div>`).join('')}</div>`;
    $$('.mem .flip', box).forEach(f => {
      const c = { id: 'mem', m: f.dataset.m, era: pick(ERAS).id, r: Math.floor(Math.random() * 3) }; const ce = cardEl(c); ce.style.height = '100%'; f.querySelector('.face').appendChild(ce);
      f.onclick = () => {
        if (f.classList.contains('open') || open.length >= 2) return; f.classList.add('open'); Sfx.pop(); open.push(f);
        if (open.length === 2) {
          moves++; $('#mv', box).textContent = t('moves') + ': ' + moves;
          const [a, b] = open;
          if (a.dataset.m === b.dataset.m) { found++; MK.et('memory', found + 1, P); setTimeout(() => { a.classList.add('done'); b.classList.add('done'); FX.at(b, 24); Sfx.ok(); open = []; if (found === P) { const sc = Math.max(1, 2 * P - Math.max(0, moves - P)), secs = Math.round((Date.now() - t0) / 1000); showResult(el, { game: 'memory', score: sc, max: 2 * P, win: true, moves, secs, err: moves - P, extra: `<p>${t('moves')}: ${moves} · ${secs}s</p>` }); } }, 400); }
          else setTimeout(() => { a.classList.remove('open'); b.classList.remove('open'); open = []; }, dm.flip || 900);
        }
      };
    });
  }
};

// ===== 7. PHOTO BOOTH =====
Screens.booth = {
  enter(el) {
    const box = gameShell(el, 'booth'); const s = Store.get(); let member = s.profile.member, bg = 0, stk = [], selTool = null, drag = null, expr = 'feliz';
    const BG = [['#FF007F', '#2b0d4a'], ['#8955F7', '#000'], ['#FFE500', '#FF007F'], ['#2EC4B6', '#14063a'], ['palco']];
    const ST = ART.particulas ? Array.from({ length: ART.particulas }, (_, i) => 'img/part/p' + i + '.webp') : [];
    const EMO = ['💜', '⭐', '✨', '🎤', '🌸', '🎀', '👑', '💌', '🫶', '🐰'];
    box.innerHTML = `<div class="booth"><canvas id="bc" width="1080" height="1350"></canvas><div class="panel"><h3 class="sticker">📸 ${t('g_booth')}</h3>
      <p>${t('booth_help')}</p><b>${t('fav_member')}</b><div class="mpick" style="margin:6px 0 10px">${MEMBERS.map(m => `<button data-m="${m.id}" style="--c:${m.color}" class="${member === m.id ? 'on' : ''}">${esc(m.name)}</button>`).join('')}</div>
      <b>${t('expression')}</b><div class="tray" id="exs" style="margin:6px 0 10px">${EXPRESSIONS.map(e => `<button data-e="${e}" class="${e === expr ? 'on' : ''}" title="${e}">${EXPR_EMOJI[e]}</button>`).join('')}</div>
      <b>${t('background')}</b><div class="tray" id="bgs" style="margin:6px 0 10px">${BG.map((b, i) => `<button data-b="${i}" style="background:${b[0] === 'palco' ? 'url(img/palco.webp) center/cover' : `linear-gradient(${b[0]},${b[1]})`}"></button>`).join('')}</div>
      <b>${t('stickers')}</b><div class="tray" id="sts" style="margin:6px 0 10px">${ST.map((u, i) => `<button data-s="${u}"><img src="${u}" alt="" style="width:36px;height:36px;object-fit:contain"></button>`).join('')}${EMO.map(e => `<button data-s="${e}">${e}</button>`).join('')}</div>
      <label><b>${t('caption')}</b><input id="cap" maxlength="28" value="${esc(s.profile.nick)} 💜 ${esc(memberOf(member).name)}"></label>
      <div class="row mt"><button class="btn dark small" id="clr">🧽 ${t('clear')}</button><button class="btn big" id="save">⬇ ${t('save_photo')}</button></div></div></div>`;
    const cv = $('#bc', box), c = cv.getContext('2d'); const imgs = {};
    const load = src => imgs[src] || (imgs[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
    let logo = null; logoImg().then(l => { logo = l; draw(); });
    const draw = async () => {
      const W = 1080, H = 1350, b = BG[bg];
      if (b[0] === 'palco') { const p = await load('img/palco.webp'); if (p) { const sc = H / p.height; c.drawImage(p, (W - p.width * sc) / 2, 0, p.width * sc, H); } }
      else { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, b[0]); g.addColorStop(1, b[1]); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc((i * 137) % W, (i * 251) % (H - 200), 40 + (i % 5) * 12, 0, 7); c.fill(); }
      const m = memberOf(member);
      const art = ART.membros.includes(m.id) ? await load('img/membros/' + m.id + '/' + expr + '.webp') : null;
      if (art) { const sc = Math.min(760 / art.width, 760 / art.height); c.drawImage(art, (W - art.width * sc) / 2, H - 120 - art.height * sc, art.width * sc, art.height * sc); }
      else { const g = c.createRadialGradient(W / 2, 700, 50, W / 2, 700, 420); g.addColorStop(0, m.color2); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 200, W, 1000); c.fillStyle = m.color; c.strokeStyle = '#000'; c.lineWidth = 14; c.beginPath(); c.arc(W / 2, 600, 170, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(W / 2 - 330, H - 110); c.quadraticCurveTo(W / 2 - 300, 800, W / 2, 790); c.quadraticCurveTo(W / 2 + 300, 800, W / 2 + 330, H - 110); c.fill(); c.stroke(); stickerText(c, m.name, W / 2, 610, 90); c.font = '110px sans-serif'; c.textAlign = 'center'; c.fillText(EXPR_EMOJI[expr], W / 2 + 190, 440); }
      for (const st of stk) { if (st.s.startsWith('img/')) { const im = await load(st.s); if (im) { const sz = st.z, sc = sz / Math.max(im.width, im.height); c.drawImage(im, st.x - im.width * sc / 2, st.y - im.height * sc / 2, im.width * sc, im.height * sc); } } else { c.font = st.z + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(st.s, st.x, st.y); } }
      if (logo) { const lw = 380; c.drawImage(logo, 20, 10, lw, lw * logo.height / logo.width); }
      stickerText(c, $('#cap', box).value, W / 2, H - 170, 64, '#FFE500');
      drawFooter(c, W, H);
    };
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 1080, y: (e.clientY - r.top) / r.height * 1350 }; };
    cv.addEventListener('pointerdown', e => { const p = pos(e); const hit = [...stk].reverse().find(s => Math.hypot(s.x - p.x, s.y - p.y) < s.z / 1.6); if (hit) { drag = hit; cv.setPointerCapture(e.pointerId); return; } if (selTool) { stk.push({ s: selTool, x: p.x, y: p.y, z: 150 }); Sfx.pop(); FX.burst(e.clientX, e.clientY, 10); draw(); } else toast(t('pick_sticker')); });
    cv.addEventListener('pointermove', e => { if (!drag) return; const p = pos(e); drag.x = p.x; drag.y = p.y; draw(); });
    cv.addEventListener('pointerup', () => drag = null);
    $$('.mpick button', box).forEach(b => b.onclick = () => { member = b.dataset.m; $$('.mpick button', box).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $$('#exs button', box).forEach(b => b.onclick = () => { expr = b.dataset.e; $$('#exs button', box).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $$('#bgs button', box).forEach(b => b.onclick = () => { bg = +b.dataset.b; draw(); });
    $$('#sts button', box).forEach(b => b.onclick = () => { selTool = b.dataset.s; $$('#sts button', box).forEach(x => x.classList.toggle('on', x === b)); });
    $('#cap', box).oninput = draw; $('#clr', box).onclick = () => { stk = []; draw(); };
    $('#save', box).onclick = async () => { await draw(); finishGame(true, 10); try { Trilha.booth(stk.map(x => x.s), box); } catch (e) { } shareCanvas(cv, 'megakpop-photobooth'); };
    draw();
  }
};
