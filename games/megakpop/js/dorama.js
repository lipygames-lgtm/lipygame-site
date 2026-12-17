'use strict';
// ===== MINI DORAMAS: motor de história em grafo (JSON em data/doramas/<membro>-ep1.json) =====
// Estilo visual novel: cenário de fundo (img/cenarios/<nome>.webp quando existir) + sprites dos membros + balões.
const Dorama = {
  data: null, scene: null, vars: {}, ep: null,
  // Grafo/ids/regras vêm do arquivo pt; textos de data/doramas/<lang>/<id>-ep1.json por cima (falta algo → inglês → pt).
  full: {},
  async load(id) {
    const r = await fetch('data/doramas/' + id + '-ep1.json'); if (!r.ok) throw new Error('404'); const d = await r.json();
    const l = I18N.lang; if (l === 'pt') { this.full[id] = true; return d; }
    const get = async x => { try { const q = await fetch('data/doramas/' + x + '/' + id + '-ep1.json'); return q.ok ? await q.json() : null; } catch (e) { return null; } };
    const tr = await get(l), en = l === 'en' ? null : await get('en'); let full = !!tr;
    const val = (f, ...p) => { for (const s of [tr, en]) { let v = s; for (const k of p) v = v == null ? v : v[k]; if (typeof v === 'string' && v.trim()) { if (s !== tr) full = false; return v; } } full = false; return f; };
    d.titulo = val(d.titulo, 'titulo'); d.logline = val(d.logline, 'logline');
    for (const c of d.cenas) {
      const p = ['cenas', c.id]; c.cenario_pt = c.cenario;
      c.cenario = val(c.cenario, ...p, 'cenario'); c.narracao = val(c.narracao, ...p, 'narracao');
      (c.falas || []).forEach((f, i) => f.texto = val(f.texto, ...p, 'falas', i));
      (c.escolhas || []).forEach((e, i) => { e.texto = val(e.texto, ...p, 'escolhas', i, 'texto'); if (e.consequencia) e.consequencia = val(e.consequencia, ...p, 'escolhas', i, 'consequencia'); });
      if (c.final) { c.final.titulo = val(c.final.titulo, ...p, 'final', 'titulo'); c.final.resumo = val(c.final.resumo, ...p, 'final', 'resumo'); }
    }
    this.full[id] = full; return d;
  },
  async checkAll() { if (I18N.lang === 'pt') return true; const ids = MEMBERS.map(m => m.id); const ok = await Promise.all(ids.map(async id => { try { const r = await fetch('data/doramas/' + I18N.lang + '/' + id + '-ep1.json', { method: 'HEAD' }); return r.ok; } catch (e) { return false; } })); return ok.every(Boolean); },
  fill(str) { return String(str || '').replace(/\{(\w+)\}/g, (_, k) => this.vars[k] ?? ''); },
  sceneBg(cen) { const m = SCENE_MAP.find(x => x[0].test(cen || '')); return { file: m[1], color: m[2], ico: m[3] }; }
};
// A lista de episódios (Screens.dorama) é a vitrine de js/streaming.js.
// ===== Cena imersiva (visual novel): corpo inteiro como adesivo, retrato em balão, reações, ociosidade, partículas =====
// expressão -> animação de corpo (CSS .a-*); cada uma das 12 expressões atua diferente
const MAR = { rm: .362, jin: .395, suga: .38, 'j-hope': .447, jimin: .384, v: .399, 'jung-kook': .406 }; // largura/altura do corpo inteiro
const ACT = { feliz: 'a-hop', gargalhando: 'a-laugh', envergonhado: 'a-shy', surpreso: 'a-startle', pensativo: 'a-nod', confiante: 'a-proud', emocionado: 'a-bigjump', sonolento: 'a-sleepy', preocupado: 'a-worry', brincalhao: 'a-wiggle', tranquilo: 'a-sway', comemorando: 'a-cheer' };
const ACT_ALL = Object.values(ACT).concat(['a-look', 'a-yawn', 'a-bob']).join(' ');
// onde o membro pisa e de que lado fica, por cenário (x em % da cena no modo deitado; y = pés acima da base, em % da altura)
const STAGE = { camarim: { x: 36, y: 6 }, corredor: { x: 33, y: 5 }, estudio: { x: 64, y: 6 }, galeria: { x: 34, y: 6 }, palco: { x: 50, y: 5 }, refeitorio: { x: 67, y: 3 }, terraco: { x: 68, y: 5 }, van: { x: 50, y: 4 } };
// partículas por lugar: [tipo, quantidade, região (x0,x1,y0,y1 em %)]
const PARTS = { palco: ['dust', 18, [5, 95, 15, 85]], terraco: ['fly', 12, [5, 95, 30, 85]], refeitorio: ['steam', 9, [26, 74, 52, 62]], camarim: ['spark', 12, [5, 95, 8, 70]], corredor: ['dust', 10, [20, 80, 10, 80]], estudio: ['bit', 12, [8, 92, 12, 75]], galeria: ['dust', 12, [5, 95, 10, 80]], van: ['bokeh', 10, [8, 92, 6, 40]] };
Object.assign(Dorama, {
  rx: null, rxLang: null, lastIdle: {},
  async loadReacoes() {
    if (this.rx && this.rxLang === I18N.lang) return this.rx;
    const get = async x => { try { const q = await fetch('data/doramas/' + x + '/reacoes.json?v=1'); return q.ok ? await q.json() : null; } catch (e) { return null; } };
    const l = I18N.lang, [pt, en, tr] = await Promise.all([get('pt'), l === 'pt' ? null : get('en'), (l === 'pt' || l === 'en') ? null : get(l)]);
    const mg = (a, b) => { if (!b) return a; for (const k in b) { if (b[k] && typeof b[k] === 'object') a[k] = mg(a[k] || {}, b[k]); else if (typeof b[k] === 'string' && b[k].trim()) a[k] = b[k]; } return a; };
    this.rx = mg(mg(mg({}, pt), en), tr); this.rxLang = l; return this.rx;
  },
  // sorteia uma fala (id estável) do grupo sem repetir as 3 últimas do membro
  pickLine(m, grupo) {
    const g = (this.rx && this.rx[m] && this.rx[m][grupo]) || null; if (!g) return null;
    const ids = Object.keys(g), hist = this.lastIdle[m + grupo] = this.lastIdle[m + grupo] || [];
    let pool = ids.filter(i => !hist.includes(i)); if (!pool.length) pool = ids;
    const id = pick(pool); hist.push(id); if (hist.length > 3) hist.shift(); return this.fill(g[id]);
  },
  // expressão de uma fala: a da cena na primeira; depois varia pelo jeito do texto (independe de idioma)
  exprFor(txt, base, first) {
    const b = exprSlug(base); if (first) return b; const s = String(txt || '').trim();
    if (/(ha){2,}|hh|kk|www|哈哈|ههه|笑|ふふ|ははは/i.test(s)) return 'gargalhando';
    if (/[?？؟].*[!！]|[!！].*[?？؟]/.test(s)) return 'surpreso';
    if (/[?？؟]/.test(s) && b !== 'surpreso') return 'pensativo';
    if (/^(\.{3}|…)/.test(s) && !['envergonhado', 'sonolento', 'preocupado'].includes(b)) return 'pensativo';
    if (/[!！]\s*$/.test(s) && ['tranquilo', 'pensativo', 'preocupado'].includes(b)) return 'feliz';
    return b;
  }
});
Screens.play = {
  tok: 0, sk: false, idleT: [],
  async enter(el, id) {
    id = id || Store.get().profile.member;
    el.innerHTML = `<div class="stagebg"><div class="dots"></div></div>${topbar(t('doramas'), 'dorama')}<div class="wrap"><div class="scene" id="sc"><div class="sart"></div><div class="fxl"></div><div class="cast"></div><span class="place"></span><div class="wipe"></div></div><div class="story" id="st"></div></div>`;
    let d; try { d = await Dorama.load(id); } catch (e) { $('#st', el).innerHTML = `<p class="center">${t('dorama_missing')}</p>`; return; }
    Dorama.loadReacoes();
    const p = Store.get().profile;
    Dorama.data = d; Dorama.ep = id; Dorama.lastIdle = {};
    Dorama.vars = Object.assign({}, d.variaveis, { apelido: p.nick, membro_favorito: memberOf(p.member).name, era_favorita: (ERAS.find(e => e.id === p.era) || {}).name || d.variaveis.era_favorita, musica_favorita: p.song, aniversario_dia_mes: p.bday, amizade: 0 });
    this.byId = Object.fromEntries(d.cenas.map(c => [c.id, c])); this.order = d.cenas.map(c => c.id);
    const tap = () => { this.sk = true; }; $('#sc', el).addEventListener('pointerdown', tap); $('#st', el).addEventListener('pointerdown', tap);
    Hub.send('fase', Sess.done + 1);
    // "Continuar" na vitrine: volta para a cena onde a jogadora parou (com a amizade que ela tinha)
    const rs = Dorama.resumeNext === id ? ((Store.get().dprog || {})[id] || null) : null; Dorama.resumeNext = null; Dorama.startN = 0;
    if (rs && this.byId[rs.sid] && !this.byId[rs.sid].final) { Dorama.vars.amizade = rs.am || 0; Dorama.startN = rs.x || 1; this.show(el, rs.sid, true); return; }
    this.show(el, d.inicio, true);
  },
  wait(ms) { return new Promise(r => { const t0 = performance.now(); const k = () => { if (this.sk || performance.now() - t0 >= ms) r(); else setTimeout(k, 30); }; k(); }); },
  // portrait em balão: busto da expressão, com borda de adesivo
  portrait(who, expr) {
    const m = who && who !== 'Fã' ? memberOf(who) : null, e = exprSlug(expr);
    if (!m) return `<span class="pt fan"><b>💜</b></span>`;
    const ok = ART.membros.includes(m.id);
    return `<span class="pt" style="--mc:${m.color};--mc2:${m.color2}">${ok ? `<img alt="" src="img/membros/${m.id}/${e}.webp" onerror="this.remove()">` : ''}<b>${EXPR_EMOJI[e] || '💜'}</b></span>`;
  },
  bubble(quem, texto, expr, cls = '') {
    const fan = quem === 'Fã', m = fan ? null : memberOf(quem);
    const b = h(`<div class="bubble vn ${fan ? 'fan' : ''} ${cls}" style="--mc:${m ? m.color : '#FF007F'}">${this.portrait(quem, expr)}<span class="who">${esc(fan ? Dorama.vars.apelido : quem)}</span><span class="tx"></span></div>`);
    b._full = texto; return b;
  },
  async say(b, tok) {
    const n = $('.tx', b); await this.type(n, b._full, 1, tok);
  },
  // o corpo atua conforme a expressão (reinicia a animação)
  act(a, name) { if (!a || RM) return; a.classList.remove(...ACT_ALL.split(' ')); void a.offsetWidth; a.classList.add(name); },
  emo(a, expr) { if (!a) return; const e = $('.emo', a); e.textContent = EXPR_EMOJI[exprSlug(expr)] || '💜'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  perform(a, expr) { if (!a) return; const s = exprSlug(expr); this.act($('.act', a), ACT[s] || 'a-hop'); this.emo(a, s); },
  actors(c, ctx) {
    const cast = $('.cast', ctx), P = (c.personagens || []).filter(p => MEMBER_BY_NAME[String(p.nome).toLowerCase()]), n = P.length;
    cast.innerHTML = ''; cast.classList.remove('out'); const bg = Dorama.sceneBg(c.cenario_pt || c.cenario), st = STAGE[bg.file] || STAGE.corredor;
    const odd = this.order.indexOf(c.id) % 2 === 1; let xs;
    if (n === 1) xs = [odd ? 100 - st.x : st.x]; else if (n === 2) xs = [28, 72]; else if (n === 3) xs = [20, 50, 80]; else if (n === 4) xs = [14, 38, 62, 86]; else xs = P.map((_, i) => 8 + i * (84 / (n - 1)));
    const H = n === 1 ? 80 : n === 2 ? 74 : n === 3 ? 64 : n === 4 ? 56 : 46, Wd = n === 1 ? 46 : n === 2 ? 40 : n === 3 ? 32 : n === 4 ? 28 : 24;
    cast.style.setProperty('--ah', `min(${H}cqh, calc(${Wd}cqw / .45))`);
    P.forEach((pp, i) => {
      const m = memberOf(pp.nome), back = n >= 5 && i % 2 === 1, x = xs[i], xp = n === 1 ? 50 + (x - 50) * .4 : x;
      const dx = x < 50 ? -60 : 60;
      const a = h(`<div class="actor${back ? ' back' : ''}" data-m="${m.id}" data-e="${exprSlug(pp.expressao)}" style="--ar:${MAR[m.id] || .4};--x:${x}%;--xp:${xp}%;--fy:${st.y + (back ? 5 : 0)}%;--dx:${dx}px;--d:${(.25 + i * .1).toFixed(2)}s;--bd:${(-rnd(0, 3)).toFixed(2)}s;--mc:${m.color};--mc2:${m.color2}"><div class="sh"></div><div class="slide"><div class="act"><div class="brt"><div class="bd"></div><i class="sp s1">✦</i><i class="sp s2">✦</i></div></div><span class="emo"></span></div></div>`);
      const holder = $('.bd', a);
      const fb = () => { holder.replaceChildren(memberEl(m.id, pp.expressao, 'calc(var(--ah) * .75)', false)); holder.classList.add('bust'); };
      if (ART.membros.includes(m.id)) { const im = new Image(); im.alt = m.name; im.decoding = 'async'; im.draggable = false; im.onerror = fb; im.src = 'img/membros/' + m.id + '/corpo.webp'; holder.appendChild(im); } else fb();
      cast.appendChild(a);
    });
    cast.classList.toggle('many', n > 4);
    return cast;
  },
  actorOf(cast, who) { const m = MEMBER_BY_NAME[String(who).toLowerCase()]; return m ? cast.querySelector(`.actor[data-m="${m.id}"]`) : null; },
  talking(cast, a) { cast.classList.toggle('has-talk', !!a); cast.querySelectorAll('.actor').forEach(x => x.classList.toggle('talk', x === a)); },
  particles(sc, key) {
    const L = $('.fxl', sc); L.innerHTML = ''; const cfg = PARTS[key]; if (!cfg || RM) return;
    const n = LITE ? Math.ceil(cfg[1] / 2) : cfg[1], r = cfg[2];
    for (let i = 0; i < n; i++) L.appendChild(h(`<i class="pf ${cfg[0]}" style="left:${rnd(r[0], r[1]).toFixed(1)}%;top:${rnd(r[2], r[3]).toFixed(1)}%;--s:${rnd(.6, 1.5).toFixed(2)};--t:${rnd(5, 11).toFixed(1)}s;--w:${(-rnd(0, 10)).toFixed(1)}s;--dx:${rnd(-30, 30).toFixed(0)}px"></i>`));
  },
  async setBg(sc, bg, c) {
    sc.style.setProperty('--sbg', `radial-gradient(120% 90% at 50% 100%, ${bg.color}, #0b0414 75%)`);
    const old = $('.sart', sc), has = ART.cenarios.includes(bg.file);
    const nu = h(`<div class="sart nu"></div>`); if (has) nu.style.backgroundImage = `url(img/cenarios/${bg.file}.webp)`; else nu.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:min(22vw,160px);opacity:.18">${bg.ico}</div>`;
    sc.insertBefore(nu, old); old.classList.add('oldbg'); void nu.offsetWidth; nu.classList.remove('nu'); setTimeout(() => old.remove(), RM ? 10 : 700);
  },
  async show(el, sid, first) {
    const c = this.byId[sid]; if (!c) return; const tok = ++this.tok; this.clearIdle(); this.sk = false; el.scrollTop = 0;
    const sc = $('#sc', el), st = $('#st', el);
    if (!first && !RM) { const w = $('.wipe', sc); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); Sfx.whoosh(); $('.cast', sc).classList.add('out'); await sleep(400); if (tok !== this.tok) return; }
    const bg = Dorama.sceneBg(c.cenario_pt || c.cenario);
    this.setBg(sc, bg, c);
    const pl = $('.place', sc); pl.textContent = '📍 ' + c.cenario; pl.classList.remove('in'); void pl.offsetWidth; pl.classList.add('in');
    this.particles(sc, bg.file);
    const cast = this.actors(c, sc);
    if (c.final) return this.ending(el, c, cast);
    st.innerHTML = `<div class="narr typing" id="nar"></div><div id="falas" style="display:grid;gap:14px"></div><div class="choices" id="ch"></div>`;
    await this.type($('#nar', st), Dorama.fill(c.narracao), 2, tok); if (tok !== this.tok) return;
    if (c.musica) {
      const vid = c.musica.youtube_id || SONG_ID[Dorama.vars[c.musica.var]] || SONG_ID['Spring Day'];
      const mb = h(`<button class="btn small purple">🎵 ${t('play_scene_song')}</button>`); st.insertBefore(mb, $('#falas', st));
      mb.onclick = async () => { mb.disabled = true; const holder = h(`<div class="ytbox reveal" style="max-width:420px"></div>`); mb.replaceWith(holder); try { const pl = await YT_API.player(holder, vid, { vars: { controls: 1, autoplay: 1 } }); ActivePlayers.add(pl); this.pl = pl; } catch (e) { holder.innerHTML = `<p class="center">${t('player_error')}</p>`; } };
    }
    const seen = {}; const falas = $('#falas', st);
    for (const f of (c.falas || [])) {
      this.sk = false;
      const isFan = f.quem === 'Fã'; const base = ((c.personagens || []).find(x => x.nome === f.quem) || {}).expressao || 'feliz';
      const txt = Dorama.fill(f.texto), ex = isFan ? 'feliz' : Dorama.exprFor(txt, base, !seen[f.quem]); seen[f.quem] = 1;
      const a = isFan ? null : this.actorOf(cast, f.quem); this.talking(cast, a);
      const b = this.bubble(f.quem, txt, ex); falas.appendChild(b); Sfx.pop(); this.perform(a, ex);
      await this.say(b, tok); if (tok !== this.tok) return;
      await this.wait(RM ? 50 : 520); if (tok !== this.tok) return;
    }
    this.talking(cast, null);
    const ch = $('#ch', st);
    if (c.escolhas) {
      const mx = Math.max(...c.escolhas.map(e => e.amizade || 0));
      c.escolhas.forEach((e, i) => {
        const b = h(`<button class="choice" style="animation-delay:${i * .08}s">✦ ${esc(Dorama.fill(e.texto))}</button>`);
        b.onclick = async () => {
          if (ch.classList.contains('locked')) return; ch.classList.add('locked'); b.classList.add('picked'); this.clearIdle(); falas.querySelectorAll('.bubble.idle').forEach(x => x.remove());
          const v = e.amizade || 0; Dorama.vars.amizade += v; FX.at(b, 10 + v * 8, { shape: 'heart' });
          if (e.consequencia) toast('💜 ' + esc(Dorama.fill(e.consequencia)));
          const kind = v <= 0 ? (mx > 0 ? 'negativa' : 'neutra') : (v >= mx ? 'positiva' : 'neutra');
          await this.react(el, c, cast, kind, v, tok); if (tok !== this.tok) return;
          this.show(el, e.vai_para);
        }; ch.appendChild(b);
      });
      this.startIdle(el, c, cast, tok);
    } else if (c.roteador) {
      const dest = c.roteador.find(r => Dorama.vars.amizade >= r.se_amizade_minima) || c.roteador[c.roteador.length - 1];
      const b = h(`<button class="btn big">${t('continue')} →</button>`); b.onclick = () => { b.disabled = true; this.show(el, dest.vai_para); }; ch.appendChild(b);
    } else if (c.proximo) {
      const b = h(`<button class="btn">${t('continue')} →</button>`); b.onclick = () => { b.disabled = true; this.show(el, c.proximo); }; ch.appendChild(b);
    }
    ch.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
  },
  // quem fala por reação/ociosidade: o protagonista do episódio, se estiver na cena; senão o primeiro membro
  speaker(c) { const P = (c.personagens || []).map(p => p.nome); const prot = memberOf(Dorama.ep).name; return P.includes(prot) ? prot : (P[0] || prot); },
  async react(el, c, cast, kind, gain, tok) {
    const who = this.speaker(c), m = memberOf(who), a = this.actorOf(cast, who);
    await Dorama.loadReacoes();
    const line = Dorama.pickLine(m.id, kind); if (!line) return;
    const ex = pick(kind === 'positiva' ? (gain >= 2 ? ['comemorando', 'emocionado', 'feliz'] : ['feliz', 'gargalhando']) : kind === 'neutra' ? ['pensativo', 'surpreso', 'tranquilo'] : ['envergonhado', 'brincalhao', 'gargalhando']);
    this.sk = false; this.talking(cast, a);
    const b = this.bubble(who, line, ex, 'react ' + kind); $('#falas', el).appendChild(b); Sfx.pop(); this.perform(a, ex);
    if (a && !RM) {
      if (kind === 'positiva') for (let i = 0; i < (LITE ? 3 : 6); i++) { const hh = h(`<i class="hrt" style="--hx:${rnd(-45, 45).toFixed(0)}px;--hd:${(i * .12).toFixed(2)}s;--hs:${rnd(.8, 1.4).toFixed(2)}">${pick(['💜', '💗', '💖'])}</i>`); $('.slide', a).appendChild(hh); setTimeout(() => hh.remove(), 2200); }
      if (gain > 0) { const pl = h(`<b class="plus">+${gain} 💜</b>`); $('.slide', a).appendChild(pl); setTimeout(() => pl.remove(), 2000); }
    }
    b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
    await this.say(b, tok); if (tok !== this.tok) return;
    await this.wait(RM ? 100 : Math.min(2400, 800 + line.length * 22)); this.talking(cast, null);
  },
  clearIdle() { this.idleT.forEach(clearTimeout); this.idleT = []; },
  startIdle(el, c, cast, tok) {
    this.clearIdle();
    this.idleT = [12000, 25000].map((ms, i) => setTimeout(async () => {
      if (tok !== this.tok || $('#ch', el)?.classList.contains('locked')) return;
      const who = this.speaker(c), m = memberOf(who), a = this.actorOf(cast, who); await Dorama.loadReacoes();
      const line = Dorama.pickLine(m.id, i ? 'ociosa2' : 'ociosa1'); if (!line || tok !== this.tok) return;
      const ex = i ? 'sonolento' : 'pensativo'; const f = $('#falas', el); f.querySelectorAll('.bubble.idle').forEach(x => x.remove());
      const b = this.bubble(who, line, ex, 'idle'); f.appendChild(b); Sfx.pop(); this.talking(cast, a);
      if (a) { this.act($('.act', a), i ? 'a-yawn' : 'a-look'); this.emo(a, ex); setTimeout(() => this.act($('.act', a), 'a-bob'), i ? 2600 : 2200); }
      b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' });
      this.sk = false; await this.say(b, tok); setTimeout(() => this.talking(cast, null), 2500);
    }, ms));
  },
  // texto com digitação suave: reserva o espaço do texto todo (sem pular layout); toque acelera
  async type(node, txt, step = 1, tok) {
    const cur = tok === undefined ? this.tok : tok;
    if (RM || LITE) { node.textContent = txt; node.classList.remove('typing'); return; }
    node.innerHTML = '<span class="tv"></span><span class="tg"></span>'; const tv = node.firstChild, tg = node.lastChild; tg.textContent = txt;
    this.sk = false; const sp = step === 1 ? 20 : 15;
    for (let i = 0; i <= txt.length; i += step) { if (this.sk || cur !== this.tok) break; tv.textContent = txt.slice(0, i); tg.textContent = txt.slice(i); await sleep(sp + (/[.!?…]/.test(txt[i - 1] || '') ? 120 : 0)); }
    node.textContent = txt; node.classList.remove('typing');
  },
  ending(el, c, cast) {
    const s = Store.get(); const f = c.final; const list = s.doramas[Dorama.ep] || []; if (!list.includes(f.tipo)) list.push(f.tipo); s.doramas[Dorama.ep] = list; if (s.dprog) delete s.dprog[Dorama.ep]; Store.save();
    const medal = { melhor: '🏆', bom: '💜', neutro: '🌙', pior: '🌧️' }[f.tipo] || '💜';
    const st = $('#st', el);
    const ex = { melhor: 'comemorando', bom: 'feliz', neutro: 'tranquilo', pior: 'brincalhao' }[f.tipo] || 'feliz';
    st.innerHTML = `<div class="narr">${esc(Dorama.fill(c.narracao))}</div><div id="falas" style="display:grid;gap:14px"></div>
      <div class="panel ending"><div class="medal">${medal}</div><h2 class="sticker">${esc(Dorama.fill(f.titulo))}</h2><p>${esc(Dorama.fill(f.resumo))}</p><p class="muted">${t('ending_' + f.tipo)} · ${list.length}/4 ${t('endings')}</p>
      <div class="row mt"><button class="btn purple" id="eshare">📤 ${t('share')}</button><button class="btn yellow" id="replay">↻ ${t('replay_ep')}</button><button class="btn dark" data-go="dorama">${t('doramas')}</button></div></div>`;
    (c.falas || []).forEach(x => { const b = this.bubble(x.quem, Dorama.fill(x.texto), x.quem === 'Fã' ? 'feliz' : ((c.personagens || []).find(p => p.nome === x.quem) || {}).expressao || ex); $('.tx', b).textContent = b._full; $('#falas', st).appendChild(b); });
    cast.querySelectorAll('.actor').forEach((a, i) => setTimeout(() => this.perform(a, ex), 700 + i * 120));
    if (f.tipo === 'melhor' && !RM) this.endLoop = setInterval(() => cast.querySelectorAll('.actor').forEach(a => this.act($('.act', a), 'a-cheer')), 3200);
    finishGame(f.tipo !== 'pior', { melhor: 30, bom: 20, neutro: 12, pior: 8 }[f.tipo] || 10);
    $('#eshare', st).onclick = async () => shareCanvas(await resultCard({ title: Dorama.data.titulo.split('—')[0].trim(), big: medal, lines: [Dorama.fill(f.titulo), t('dorama_share_line')], member: Dorama.ep }), 'megakpop-dorama');
    $('#replay', st).onclick = () => go('play', Dorama.ep);
    setTimeout(() => $('.ending', st)?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }), 300);
  },
  leave() { this.tok++; this.clearIdle(); clearInterval(this.endLoop); try { this.pl && this.pl.destroy(); } catch (e) { } this.pl = null; }
};

// o quadro mudou de tamanho no meio da cena (tela cheia <-> quadro do Hub, celular girou): a cena se re-arruma por CSS;
// aqui só garantimos que o que a jogadora precisa tocar (escolhas / continuar / final) continua à vista na caixa de diálogo.
addEventListener('mk:resize', () => {
  if (current !== 'play') return; const el = document.getElementById('s-play'); if (!el) return;
  const alvo = el.querySelector('.taphint') || el.querySelector('#ch:not(:empty)') || el.querySelector('.ending') || el.querySelector('#falas > :last-child');
  if (alvo) alvo.scrollIntoView({ behavior: 'auto', block: 'nearest' });
});
