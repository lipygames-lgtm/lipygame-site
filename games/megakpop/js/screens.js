'use strict';
// ================= ABERTURA =================
Screens.open = {
  enter(el) {
    const bombs = [];
    const nb = LITE ? 16 : 34;
    for (let i = 0; i < nb; i++) bombs.push(`<i class="bomb" style="left:${rnd(2, 98)}%;top:${rnd(70, 97)}%;animation-delay:${-rnd(0, 1.6)}s;animation-duration:${rnd(1.2, 2.2)}s;transform:scale(${rnd(.6, 1.3)})"></i>`);
    const parts = [];
    const np = ART.particulas ? (LITE ? 6 : 12) : 0;
    for (let i = 0; i < np; i++) parts.push(`<img class="fpart" alt="" src="img/part/p${i % ART.particulas}.webp" style="left:${rnd(2, 92)}%;top:${rnd(5, 70)}%;width:${rnd(26, 60)}px;animation-delay:${-rnd(0, 8)}s;animation-duration:${rnd(6, 11)}s">`);
    const langs = LANGS.map(l => `<option value="${l}" ${l === I18N.lang ? 'selected' : ''}>${{ en: 'English', pt: 'Português', es: 'Español', ar: 'العربية', hi: 'हिन्दी', id: 'Indonesia', ja: '日本語', zh: '中文' }[l]}</option>`).join('');
    el.innerHTML = `<div class="layer l-palco" data-depth="6"></div><div class="spots"><i class="spot"></i><i class="spot"></i><i class="spot"></i></div>
      <div class="layer l-plateia" data-depth="16"></div><div class="bombs layer" data-depth="16">${bombs.join('')}</div>
      <div class="partsl">${parts.join('')}</div>
      <select class="langsel" aria-label="Language">${langs}</select>
      <div class="open-ui"><div class="logo-wrap"><span class="burst"></span><img src="img/logo.webp" alt="MEGAKPOP"></div>
        <button class="btn big" id="playbtn">▶ <span data-i18n="play"></span></button>
        <p class="sticker" style="margin:0;font-size:15px" data-i18n="tagline"></p></div>
      <div class="open-foot">${t('fan_game')} · ${t('fan_disclaimer')}</div>`;
    const layers = $$('[data-depth]', el);
    this.mv = e => { const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5); layers.forEach(l => l.style.transform = `translate(${-x * l.dataset.depth}px,${-y * l.dataset.depth}px)`); };
    if (!RM) addEventListener('pointermove', this.mv);
    $('.langsel', el).onchange = async e => { await loadLang(e.target.value); Store.set('lang', e.target.value); go('open'); };
    $('#playbtn', el).onclick = () => { FX.confetti(60); Sfx.fanfare(); const s = Store.get(); go(s.profile ? 'hub' : 'group'); };
    setTimeout(() => { if (current === 'open') { const r = $('.logo-wrap', el).getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 60, { speed: 14 }); FX.confetti(50); } }, 650);
  },
  leave() { removeEventListener('pointermove', this.mv); }
};

// ================= GRUPO =================
Screens.group = {
  enter(el) {
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div><div class="wrap">
      <h2 class="title sticker" data-i18n="choose_group"></h2><p class="sub" data-i18n="choose_group_sub"></p>
      <div class="groups"><button class="tile gcard bts" id="g-bts"><span class="ico">💜</span><span class="sticker" style="font-size:44px">BTS</span><small>ARMY</small></button>
      <div class="tile gcard soon"><span class="lock">🔒</span><span data-i18n="soon"></span></div>
      <div class="tile gcard soon"><span class="lock">🔒</span><span data-i18n="soon"></span></div></div></div>`;
    $('#g-bts', el).onclick = () => { Store.set('group', 'bts'); go(Store.get().profile ? 'hub' : 'profile'); };
  }
};

// ================= PERFIL + CARTEIRINHA =================
Screens.profile = {
  enter(el) {
    const p = Store.get().profile || {};
    const days = Array.from({ length: 31 }, (_, i) => `<option ${p.bday && +p.bday.slice(0, 2) === i + 1 ? 'selected' : ''}>${String(i + 1).padStart(2, '0')}</option>`).join('');
    const months = Array.from({ length: 12 }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}" ${p.bday && +p.bday.slice(3) === i + 1 ? 'selected' : ''}>${String(i + 1).padStart(2, '0')}</option>`).join('');
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${Store.get().profile ? topbar(t('my_card')) : ''}<div class="wrap">
      <h2 class="title sticker" data-i18n="profile_title"></h2><p class="sub" data-i18n="profile_sub"></p>
      <div class="form panel">
        <label><span data-i18n="nick"></span><input id="f-nick" maxlength="16" value="${esc(p.nick || '')}" placeholder="ARMY" autocomplete="off"></label>
        <label><span data-i18n="fav_member"></span><div class="mpick">${MEMBERS.map(m => `<button type="button" data-m="${m.id}" style="--c:${m.color}" class="${(p.member || 'jung-kook') === m.id ? 'on' : ''}">${esc(m.name)}</button>`).join('')}</div></label>
        <label><span data-i18n="fav_era"></span><select id="f-era">${ERAS.map(e => `<option value="${e.id}" ${p.era === e.id ? 'selected' : ''}>${esc(e.name)} (${e.year})</option>`).join('')}</select></label>
        <label><span data-i18n="fav_song"></span><select id="f-song">${FAV_SONGS.map(s => `<option ${p.song === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}<option value="__other">${t('mp_other')}</option></select></label>
        <label><span data-i18n="birthday"></span><div class="two"><select id="f-d" aria-label="dia">${days}</select><select id="f-m" aria-label="mes">${months}</select></div></label>
        <button class="btn big" id="f-save">💜 <span data-i18n="make_card"></span></button>
      </div>
      <div id="cardout" class="center"></div></div>`;
    let member = p.member || 'jung-kook';
    const setMc = () => { const m = memberOf(member); el.style.setProperty('--mc', m.color); };
    setMc();
    $$('.mpick button', el).forEach(b => b.onclick = () => { member = b.dataset.m; $$('.mpick button', el).forEach(x => x.classList.toggle('on', x === b)); setMc(); FX.at(b, 14); Sfx.pop(); });
    $('#f-save', el).onclick = async () => {
      const prof = { nick: ($('#f-nick', el).value.trim() || 'ARMY').slice(0, 16), member, era: $('#f-era', el).value, song: $('#f-song', el).value === '__other' ? FAV_SONGS[0] : $('#f-song', el).value, bday: $('#f-d', el).value + '/' + $('#f-m', el).value, since: Store.get().profile?.since || todayKey() };
      const first = !Store.get().profile;
      Store.set('profile', prof);
      if (typeof Music !== 'undefined') Music.onProfile(prof.song);
      document.documentElement.style.setProperty('--mc', memberOf(member).color);
      await this.showCard(el, first);
    };
    if (p.nick) this.showCard(el, false);
  },
  async showCard(el, first) {
    const out = $('#cardout', el);
    const cv = await idCard();
    out.innerHTML = '';
    const wrap = h(`<div class="idcard"><div class="holo"></div></div>`); wrap.prepend(cv); out.appendChild(wrap); tilt3d(wrap, 18);
    out.appendChild(h(`<div class="row mt"><button class="btn purple" id="c-share">📤 ${t('share_card')}</button>${first ? `<button class="btn yellow" id="c-go">${t('enter_game')} →</button>` : `<button class="btn yellow" data-go="hub">${t('to_hub')} →</button>`}</div>`));
    $('#c-share', out).onclick = async () => { Store.set('sharedCard', true); shareCanvas(await idCard(1080), 'carteirinha-army'); };
    const cg = $('#c-go', out); if (cg) cg.onclick = () => go('hub');
    out.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    FX.at(wrap, 50, { speed: 12 }); Sfx.sparkle();
  }
};
async function idCard(W = 840) {
  const p = Store.get().profile, m = memberOf(p.member), era = ERAS.find(e => e.id === p.era) || ERAS[0];
  const H = Math.round(W / 1.58), k = W / 840, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, m.color); g.addColorStop(.6, '#2b0d4a'); g.addColorStop(1, '#080808'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = .18; for (let i = 0; i < 40; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(rnd(0, W), rnd(0, H), rnd(1, 4) * k, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = '#FF007F'; c.fillRect(0, 0, W, 70 * k); c.fillStyle = '#000'; c.fillRect(0, 70 * k, W, 5 * k);
  const logo = await logoImg(); if (logo) { const lh = 62 * k, lw = lh * logo.width / logo.height; c.drawImage(logo, 14 * k, 4 * k, lw, lh); }
  stickerText(c, 'ARMY ID', W - 24 * k, 36 * k, 34 * k, '#FFE500', 'right');
  // foto: arte do membro se houver, senão círculo com inicial
  const px = 40 * k, py = 110 * k, ps = 230 * k;
  c.fillStyle = m.color2; roundRect(c, px, py, ps, ps * 1.2, 24 * k); c.fill(); c.lineWidth = 6 * k; c.strokeStyle = '#000'; c.stroke();
  const img = await new Promise(r => { if (!ART.membros.includes(m.id)) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'img/membros/' + m.id + '/feliz.webp'; });
  if (img) { const s = Math.min(ps / img.width, ps * 1.2 / img.height) * .95; c.drawImage(img, px + (ps - img.width * s) / 2, py + ps * 1.2 - img.height * s - 4 * k, img.width * s, img.height * s); }
  else { stickerText(c, m.name.slice(0, 2).toUpperCase(), px + ps / 2, py + ps * .6, 90 * k, '#fff'); }
  stickerText(c, '💜 ' + m.name, px + ps / 2, py + ps * 1.2 + 26 * k, 26 * k, '#fff');
  const x = 310 * k; let y = 130 * k;
  const row = (lab, val) => { c.font = `800 ${18 * k}px ${getComputedStyle(document.body).fontFamily}`; c.fillStyle = '#FF85C5'; c.textAlign = 'left'; c.fillText(lab.toUpperCase(), x, y); stickerText(c, val, x, y + 32 * k, 30 * k, '#fff', 'left'); y += 82 * k; };
  stickerText(c, p.nick, x, y + 6 * k, 52 * k, '#FFE500', 'left'); y += 70 * k;
  row(t('fav_era'), era.name); row(t('fav_song'), p.song); row(t('birthday'), p.bday);
  c.fillStyle = '#000a'; c.fillRect(0, H - 40 * k, W, 40 * k); c.font = `800 ${18 * k}px ${getComputedStyle(document.body).fontFamily}`; c.fillStyle = '#FFE500'; c.textAlign = 'center'; c.fillText(t('share_cta'), W / 2, H - 14 * k);
  return cv;
}

// ================= HUB =================
const GAMES = [
  { id: 'guess', ico: '🎧', k: 'fones', c1: '#FF007F', c2: '#6a0035' }, { id: 'quiz', ico: '📚', k: 'livros', c1: '#8955F7', c2: '#2e1260' },
  { id: 'who', ico: '🕵️', k: 'lupa', c1: '#2EC4B6', c2: '#0b4a44' }, { id: 'chant', ico: '💡', k: 'bomb', c1: '#FFB800', c2: '#6b3e00' },
  { id: 'setlist', ico: '🎼', k: 'setlist', c1: '#FF5A36', c2: '#5e1a0b' }, { id: 'memory', ico: '🃏', k: 'memoria', c1: '#FF85C5', c2: '#6b1d48' },
  { id: 'booth', ico: '📸', k: 'camera', c1: '#6B7FD7', c2: '#1e2660' },
  { id: 'megamatch', ico: '💞', k: 'g2-match', c1: '#FF007F', c2: '#4a0a6e' }, { id: 'adivinhe', ico: '🕵️‍♀️', k: 'g2-guess', c1: '#FFE500', c2: '#7a3b00' },
  { id: 'puzzle', ico: '🧩', k: 'quebra', c1: '#8955F7', c2: '#3a0d5e' }
];
Screens.hub = {
  enter(el) {
    const s = Store.get(), p = s.profile, m = memberOf(p.member);
    document.documentElement.style.setProperty('--mc', m.color);
    let daily = '';
    if (s.lastDaily !== todayKey()) {
      const y = new Date(Date.now() - 864e5); const yk = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      s.streak = s.lastDaily === yk ? s.streak + 1 : 1; s.lastDaily = todayKey(); s.freePack = true; Store.save(); addStars(20);
      daily = t('daily_gift', { n: s.streak });
    }
    const sp = specialToday();
    const banners = sp.map(d => `<div class="banner"><span>🎉 ${d.fan ? t('date_fan', { nick: esc(p.nick) }) : t(d.key, { name: d.member ? memberOf(d.member).name : '' })}</span><button class="btn small" data-share-date="${d.member || d.key}">📤 ${t('share')}</button></div>`).join('');
    const owned = Object.keys(s.cards).length;
    const tiles = GAMES.map((g, i) => `<button class="tile" style="--c1:${g.c1};--c2:${g.c2};animation-delay:${i * .05}s" data-go="${g.id}"><span class="ico">${icoImg(g.k, g.ico)}</span><span>${t('g_' + g.id)}</span><small>${t('g_' + g.id + '_d')}</small>${s.best[g.id] ? `<span class="badge">🏆 ${s.best[g.id]}</span>` : ''}</button>`).join('');
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>
      <div class="topbar"><button class="iconbtn" data-go="open" aria-label="home">🏠</button><img src="img/logo.webp" alt="MEGAKPOP" style="height:42px"><span class="pill">⭐ <span class="starcount">${s.stars}</span></span></div>
      <div class="wrap">${banners}<div class="hubgrid"><div class="hubtop"><div id="comp"></div><div class="bubble" id="cbub"></div></div>
      <div><h3 class="sticker">🎮 ${t('minigames')}</h3><div class="grid">${tiles}</div>
      <h3 class="sticker mt">💜 ${t('your_world')}</h3><div class="grid">
        <button class="tile" style="--c1:#FFE500;--c2:#a36b00;color:#000" data-go="packs"><span class="ico">${icoImg('pacotes', '🎁')}</span><span>${t('packs')}</span><small>${s.freePack ? t('free_pack') : t('pack_cost')}</small>${s.freePack ? '<span class="badge">♥ 1</span>' : ''}</button>
        <button class="tile" style="--c1:#c77dff;--c2:#3b0f6e" data-go="album"><span class="ico">${icoImg('memoria', '📒')}</span><span>${t('album')}</span><small>${owned}/${CARDS.length}</small></button>
        <button class="tile" style="--c1:#FF85C5;--c2:#8a2a5c" data-go="dorama"><span class="ico">${icoImg('claquete', '🎬')}</span><span>${t('doramas')}</span><small>${t('doramas_d')}</small><span class="badge">${t('badge_new')}</span></button>
        <button class="tile" style="--c1:#ff9ec7;--c2:#6b2a4a" data-go="room"><span class="ico">${icoImg('quarto', '🛏️')}</span><span>${t('room')}</span><small>${t('room_d')}</small></button>
        <button class="tile" style="--c1:#5b2bd6;--c2:#14063a" data-go="ocean"><span class="ico">${icoImg('oceano', '🌊')}</span><span>${t('ocean')}</span><small>${t('ocean_d')}</small></button>
        <button class="tile" style="--c1:#333;--c2:#000" data-go="profile"><span class="ico">🪪</span><span>${t('my_card')}</span><small>${esc(p.nick)}</small></button>
        <button class="tile" style="--c1:#2EC4B6;--c2:#0b4a44" data-go="dates"><span class="ico">${icoImg('datas', '📅')}</span><span>${t('dates')}</span><small>${t('dates_d')}</small></button>
      </div></div></div></div>`;
    const comp = memberEl(m.id, 'feliz', 'min(42vw,230px)');
    $('#comp', el).appendChild(comp);
    const lines = sp.length ? [sp[0].fan ? 'comp_bday' : 'comp_special'] : ['comp_1', 'comp_2', 'comp_3', 'comp_4', 'comp_5', 'comp_6', 'comp_7', 'comp_8'];
    const exprs = ['feliz', 'brincalhao', 'confiante', 'comemorando', 'tranquilo', 'surpreso', 'gargalhando', 'emocionado'];
    let li = Math.floor(Math.random() * lines.length), firstSay = true;
    const wide = matchMedia('(min-width:900px) and (orientation:landscape)').matches && ART.membros.includes(m.id);
    const say = () => {
      const key = lines[li % lines.length]; let ex = sp.length ? 'comemorando' : exprs[li % exprs.length]; li++;
      if (firstSay && wide) ex = 'corpo'; firstSay = false;
      const nc = memberEl(m.id, ex, ex === 'corpo' ? 'min(42vw,280px)' : 'min(42vw,230px)'); nc.classList.add('jump'); $('#comp', el).replaceChildren(nc);
      nc.onclick = say; nc.style.cursor = 'pointer';
      $('#cbub', el).outerHTML = `<div class="bubble" id="cbub"><span class="who">${esc(m.name)}</span>${t(key, { nick: esc(p.nick), name: m.name, song: esc(p.song), stars: s.stars })}<span class="tag">✦ ${t('fan_scene')}</span></div>`;
      Sfx.pop();
    };
    say();
    if (daily) setTimeout(() => { toast('🎁 ' + daily); FX.confetti(40); }, 500);
    $$('[data-share-date]', el).forEach(b => b.onclick = async () => {
      const k = b.dataset.shareDate, mm = MEMBER_BY_NAME[k];
      const title = mm ? t('date_bday', { name: mm.name }) : k === 'date_fan' ? t('date_fan', { nick: p.nick }) : t(k);
      shareCanvas(await resultCard({ title: '🎉', big: mm ? mm.name : '💜', lines: [title, t('borahae_line')], member: mm?.id }), 'megakpop-data');
    });
  }
};

// ================= DATAS ESPECIAIS =================
Screens.dates = {
  enter(el) {
    const p = Store.get().profile;
    const all = SPECIAL_DATES.map(d => ({ dm: d.dm, label: d.member ? t('date_bday', { name: memberOf(d.member).name }) : t(d.key), m: d.member })).concat([{ dm: p.bday, label: t('date_fan', { nick: p.nick }), fan: true }]);
    const now = new Date(); const val = dm => { const [d, mo] = dm.split('/').map(Number); let dt = new Date(now.getFullYear(), mo - 1, d); if (dt < new Date(now.getFullYear(), now.getMonth(), now.getDate())) dt = new Date(now.getFullYear() + 1, mo - 1, d); return dt; };
    all.sort((a, b) => val(a.dm) - val(b.dm));
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('dates'))}<div class="wrap"><h2 class="title sticker">📅 ${t('dates')}</h2><p class="sub">${t('dates_sub')}</p>
      <div class="grid">${all.map((d, i) => { const days = Math.round((val(d.dm) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); const m = d.m ? memberOf(d.m) : null; return `<div class="tile" style="--c1:${m ? m.color : d.fan ? '#FF007F' : '#8955F7'};--c2:#14063a;animation-delay:${i * .04}s"><span class="ico">${icoImg('datas', d.fan ? '🎂' : m ? '🎈' : '💜')}</span><b>${esc(d.label)}</b><small>${d.dm} · ${days === 0 ? t('today') : t('in_days', { n: days })}</small></div>`; }).join('')}</div></div>`;
  }
};

// ================= PACOTES =================
const PACK_COST = 50;
function rollCard() {
  const r = Math.random(); const rar = r < .02 ? 3 : r < .12 ? 2 : r < .4 ? 1 : 0;
  const pool = CARDS.filter(c => c.r === rar); return pick(pool.length ? pool : CARDS);
}
Screens.packs = {
  enter(el) {
    const s = Store.get();
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('packs'))}<div class="wrap center"><h2 class="title sticker">🎁 ${t('packs')}</h2><p class="sub">${t('packs_sub')}</p>
      <div class="packstage" id="stage"><button class="pack" id="pk"><span>MEGA<br>KPOP<br><span class="ico">${icoImg('pacotes', '💜')}</span><br><small style="font-size:13px">${t('pack_label')}</small></span></button></div>
      <div class="row mt" id="pkbtns"></div><p class="muted" style="font-size:12px">${t('odds')}</p></div>`;
    const btns = $('#pkbtns', el);
    const refresh = () => { const st = Store.get(); btns.innerHTML = st.freePack ? `<button class="btn yellow big" id="open">🎁 ${t('open_free')}</button>` : `<button class="btn big ${st.stars < PACK_COST ? 'locked' : ''}" id="open">${st.stars < PACK_COST ? '<span class="lock">🔒</span>' : '🎁'} ${t('open_for', { n: PACK_COST })}</button>`; $('#open', el).onclick = open; };
    const open = async () => {
      const st = Store.get();
      if (!st.freePack && st.stars < PACK_COST) { toast(t('need_stars')); return; }
      if (st.freePack) st.freePack = false; else addStars(-PACK_COST);
      st.packsOpened++; Store.save(); btns.innerHTML = '';
      const pk = $('#pk', el); if (pk) { pk.classList.add('rip'); Sfx.whoosh(); FX.at(pk, 60, { speed: 14 }); await sleep(650); }
      const stage = $('#stage', el); stage.innerHTML = '';
      const got = Array.from({ length: 5 }, rollCard).sort((a, b) => a.r - b.r);
      got.forEach((c, i) => {
        const isNew = !st.cards[c.id]; st.cards[c.id] = (st.cards[c.id] || 0) + 1;
        const f = h(`<div class="flip" style="animation:tilein .4s ${i * .08}s backwards"><div class="back">💜</div><div class="face"></div></div>`);
        const ce = cardEl(c); f.querySelector('.face').appendChild(ce); ce.style.height = '100%';
        f.querySelector('.face').appendChild(h(`<span class="rlabel" style="--rc:${RAR_COLOR[c.r]}">${t('r_' + RARITIES[c.r])}${isNew ? ' · ' + t('badge_new') : ''}</span>`));
        f.onclick = () => { if (f.classList.contains('open')) return; f.classList.add('open'); setTimeout(() => { FX.at(f, 10 + c.r * 25, { speed: 6 + c.r * 3, colors: c.r === 3 ? ['#FFE500', '#fff', '#FFB800'] : undefined }); c.r >= 2 ? Sfx.sparkle() : Sfx.pop(); if (c.r === 3) { FX.confetti(70); toast('👑 ' + t('legendary_got')); } }, 350); tilt3d(ce, 20); };
        stage.appendChild(f);
      });
      Store.save();
      btns.innerHTML = `<button class="btn purple" id="all">✨ ${t('reveal_all')}</button>`;
      $('#all', el).onclick = async () => { for (const f of $$('.flip', stage)) { f.click(); await sleep(RM ? 0 : 260); } btns.innerHTML = ''; setTimeout(() => { btns.innerHTML = `<button class="btn" data-go="album">📒 ${t('album')}</button>`; refresh2(); }, 600); };
    };
    const refresh2 = () => { const b = document.createElement('span'); btns.appendChild(b); const st = Store.get(); b.outerHTML = `<button class="btn yellow" id="again">🎁 ${t('open_for', { n: PACK_COST })}</button>`; $('#again', el).onclick = () => go('packs'); };
    refresh();
  }
};

// ================= ÁLBUM =================
Screens.album = {
  enter(el) {
    const s = Store.get(); let f = 'all';
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('album'))}<div class="wrap"><h2 class="title sticker">📒 ${t('album')}</h2><p class="sub">${Object.keys(s.cards).length}/${CARDS.length} · ${t('album_sub')}</p>
      <div class="chips" id="flt"><button class="chip on" data-f="all">${t('all')}</button>${MEMBERS.map(m => `<button class="chip" data-f="${m.id}">${esc(m.name)}</button>`).join('')}<button class="chip" data-f="ot7">OT7</button></div>
      <div class="album" id="alb"></div><div class="row mt"><button class="btn purple" id="shareAlb">📤 ${t('share_album')}</button></div></div>`;
    const draw = () => { const a = $('#alb', el); a.innerHTML = ''; CARDS.filter(c => f === 'all' || c.m === f).forEach((c, i) => { const ce = cardEl(c, !!s.cards[c.id]); ce.style.animation = `tilein .4s ${Math.min(i, 30) * .02}s both`; if (s.cards[c.id]) { tilt3d(ce); if (s.cards[c.id] > 1) ce.appendChild(h(`<span class="rlabel" style="top:4px;left:auto;right:-6px;transform:none">x${s.cards[c.id]}</span>`)); } a.appendChild(ce); }); };
    $$('#flt .chip', el).forEach(b => b.onclick = () => { f = b.dataset.f; $$('#flt .chip', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
    $('#shareAlb', el).onclick = async () => { const n = Object.keys(s.cards).length; const leg = CARDS.filter(c => c.r === 3 && s.cards[c.id]).length; shareCanvas(await resultCard({ title: t('album'), big: n + '/' + CARDS.length, lines: [t('album_share_line', { n: leg })] }), 'megakpop-album'); };
  }
};

// ================= QUARTO =================
const SLOTS = [[38, 8], [60, 10], [80, 30], [40, 34], [8, 50], [27, 52], [86, 52], [60, 40], [10, 78], [44, 70], [62, 66], [80, 72]];
Screens.room = {
  enter(el) {
    const s = Store.get(); let sel = null;
    const lvl = s.wins + s.packsOpened;
    const fav = CARDS.filter(c => s.cards[c.id]).sort((a, b) => b.r - a.r);
    const items = ROOM_ITEMS.map(it => ({ ...it, ok: lvl >= it.unlock })).concat(fav.slice(0, 6).map(c => ({ id: 'card:' + c.id, ok: true, card: c })));
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('room'))}<div class="wrap"><h2 class="title sticker">🛏️ ${t('room_title', { nick: esc(s.profile.nick) })}</h2><p class="sub">${t('room_sub')}</p>
      <div class="room" id="room"><div class="wall"></div><div class="win"></div><div class="rug"></div><div class="bed"></div>${SLOTS.map((p, i) => `<button class="slot" data-i="${i}" style="left:${p[0]}%;top:${p[1]}%" aria-label="slot ${i + 1}"></button>`).join('')}</div>
      <h3 class="sticker mt">${t('your_items')}</h3><div class="tray" id="tray">${items.map(it => `<button data-id="${it.id}" class="${it.ok ? '' : 'locked'}" title="${it.ok ? '' : t('unlock_at', { n: it.unlock })}">${it.card ? '🖼️' : it.ok ? it.ico : '🔒'}</button>`).join('')}<button data-id="" title="clear">🧽</button></div>
      <div class="row mt"><button class="btn purple" id="shareRoom">📤 ${t('share')}</button></div></div>`;
    const room = $('#room', el);
    const paint = () => $$('.slot', room).forEach(sl => { const v = s.room[sl.dataset.i]; sl.className = 'slot' + (v ? ' full' : '') + (v && v.startsWith('card:') ? ' poster' : ''); sl.innerHTML = ''; if (!v) return; if (v.startsWith('card:')) { const c = CARDS.find(x => x.id === v.slice(5)); if (c) sl.appendChild(cardEl(c)); } else sl.textContent = (ROOM_ITEMS.find(x => x.id === v) || {}).ico || ''; });
    paint();
    $$('#tray button', el).forEach(b => b.onclick = () => { if (b.classList.contains('locked')) { toast('🔒 ' + b.title); return; } sel = b.dataset.id; $$('#tray button', el).forEach(x => x.classList.toggle('on', x === b)); room.classList.add('placing'); Sfx.pop(); });
    $$('.slot', room).forEach(sl => sl.onclick = () => { if (sel === null) { toast(t('pick_item')); return; } if (sel) s.room[sl.dataset.i] = sel; else delete s.room[sl.dataset.i]; Store.save(); paint(); FX.at(sl, 14); Sfx.sparkle(); });
    $('#shareRoom', el).onclick = async () => {
      const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.fillStyle = '#ffd6ea'; c.fillRect(0, 0, W, H * .62); c.fillStyle = '#c78bd6'; c.fillRect(0, H * .62, W, H);
      const logo = await logoImg(); if (logo) c.drawImage(logo, 280, 20, 520, 520 * logo.height / logo.width);
      stickerText(c, t('room_title', { nick: s.profile.nick }), W / 2, 330, 54);
      c.font = `120px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      SLOTS.forEach((p, i) => { const v = s.room[i]; if (!v) return; const x = 80 + p[0] / 100 * 920, y = 420 + p[1] / 100 * 700; c.fillText(v.startsWith('card:') ? '🖼️' : (ROOM_ITEMS.find(z => z.id === v) || {}).ico || '', x, y); });
      drawFooter(c, W, H); shareCanvas(cv, 'meu-quarto-army');
    };
  }
};

// ================= OCEANO ROXO (meta coletiva) =================
// Estrutura pronta para servidor: troque OceanAPI.get/add por fetch a um endpoint.
const OceanAPI = {
  GOAL: 1000,
  async get() { return { total: Store.get().ocean, goal: this.GOAL, mine: Store.get().ocean }; },
  async add(n) { Store.get().ocean += n; Store.save(); return this.get(); }
};
Screens.ocean = {
  async enter(el) {
    const d = await OceanAPI.get();
    el.innerHTML = `<div class="stagebg" style="--mc:#8955F7"><div class="dots"></div></div>${topbar(t('ocean'))}<div class="wrap center"><h2 class="title sticker">🌊 ${t('ocean')}</h2><p class="sub">${t('ocean_sub')}</p>
      <div class="ocean"><canvas id="ocv"></canvas><div class="count"><b class="sticker" id="otot">${d.total}</b><span>${t('ocean_lit')}</span></div></div>
      <div class="progress" style="max-width:900px;margin:14px auto"><i style="width:${Math.min(100, d.total / d.goal * 100)}%"></i></div><p>${t('ocean_goal', { n: d.goal })}</p>
      <div class="row"><button class="btn purple big" id="light">💜 ${t('ocean_light')}</button><button class="btn" id="oshare">📤 ${t('share')}</button></div><p class="muted" style="font-size:12px">${t('ocean_note')}</p></div>`;
    const cv = $('#ocv', el), c = cv.getContext('2d'); let tt = 0, run = true, lit = Math.min(d.total, 600);
    const pts = Array.from({ length: LITE ? 260 : 600 }, (_, i) => ({ x: Math.random(), y: Math.random(), ph: Math.random() * 6 }));
    const fit = () => { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); cv.width = r.width * k; cv.height = r.height * k; }; fit(); this._rs = () => { if (current === 'ocean') fit(); }; addEventListener('mk:resize', this._rs);
    const loop = () => { if (!run) return; tt += .03; const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++) { const p = pts[i]; const y = H * (.35 + p.y * .65) + Math.sin(tt * 2 + p.x * 12 + p.ph) * 8 * (1 - p.y * .5); const x = W * p.x; const on = i < lit; const a = on ? .5 + .5 * Math.sin(tt * 3 + p.ph) : .12; const r = (1.5 + p.y * 4) * (W / 900);
        c.fillStyle = on ? `rgba(${170 + 60 * Math.sin(p.ph)},120,255,${a})` : `rgba(255,255,255,${a})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (on && !LITE) { c.fillStyle = `rgba(137,85,247,${a * .25})`; c.beginPath(); c.arc(x, y, r * 3, 0, 7); c.fill(); } }
      if (!RM) requestAnimationFrame(loop); };
    loop(); this.stop = () => run = false;
    $('#light', el).onclick = async e => { const s = Store.get(); if (s.lastLight === todayKey()) { toast(t('ocean_once')); return; } s.lastLight = todayKey(); const r = await OceanAPI.add(5); lit = Math.min(r.total, 600); $('#otot', el).textContent = r.total; FX.burst(e.clientX, e.clientY, 40, { colors: ['#8955F7', '#C4A8FF', '#fff'], shape: 'heart' }); Sfx.sparkle(); addStars(5); if (RM) loop(); };
    $('#oshare', el).onclick = async () => shareCanvas(await resultCard({ title: t('ocean'), big: String(Store.get().ocean), lines: [t('ocean_share_line')], color: '#8955F7' }), 'oceano-roxo');
  },
  leave() { this.stop && this.stop(); if (this._rs) removeEventListener('mk:resize', this._rs); }
};
