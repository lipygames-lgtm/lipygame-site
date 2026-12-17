'use strict';
// ===== CABE NA TELA (16/12): nenhuma tela do jogo rola; o conteúdo se ajusta ao quadro real (quadro do Hub, tela cheia,
// celular em pé/deitado) e é REFEITO sempre que o quadro muda de tamanho (ResizeObserver + fullscreenchange + giro),
// sem recarregar e sem perder o estado. Escala = CSS zoom no conteúdo da tela:
//  - conteúdo mais alto que o quadro: primeiro ALARGA (usa a largura toda do quadro, mais colunas), só depois encolhe;
//  - quadro grande (monitor largo, tela cheia): o conteúdo CRESCE (até MAX) como se o jogo fosse desenhado em REFW x REFH;
//  - celular em pé encolhe no máximo até 80% (alvos de toque >= ~36px); listas longas rolam por dentro.
// Telas SELF (dorama em cena, vitrine de doramas) se ajustam sozinhas por CSS e não recebem zoom.
const Fit = {
  LIST: ['album', 'trilha', 'dates'], MENU: ['hub', 'profile', 'room', 'packs', 'ocean'], SELF: ['play', 'dorama'],
  MIN: .4, MAX: 1.6, REFW: 1100, REFH: 640, CAPW: 1800, t: 0, t2: 0, last: {},
  kids(s) { return [...s.children].filter(c => !c.matches('.topbar,.stagebg,.layer,.spots,.bombs,.partsl,.fx,canvas') && getComputedStyle(c).position !== 'absolute' && getComputedStyle(c).position !== 'fixed'); },
  clear(ks) { ks.forEach(c => { c.style.zoom = ''; c.style.maxWidth = ''; }); },
  // aplica a escala z; o .wrap pode usar a largura inteira do quadro (em px visuais) quando z o deixaria estreito
  set(ks, z, W) { ks.forEach(c => { c.style.zoom = z === 1 ? '' : String(z); if (c._mw) c.style.maxWidth = Math.max(c._mw, Math.round(Math.min(W, this.CAPW) / z)) + 'px'; }); },
  fits(s) { return s.scrollHeight <= s.clientHeight + 1; },
  run() {
    const s = document.querySelector('.screen.on'); if (!s) return;
    const de = document.documentElement, W = innerWidth, H = innerHeight, name = s.id.slice(2), tall = H > W;
    const self = this.SELF.includes(name), list = !self && (this.LIST.includes(name) || (H > W * 1.15 && this.MENU.includes(name)));   // menus no celular em pé rolam como lista
    de.classList.toggle('fit-list', list); de.classList.toggle('fit-self', self);
    const ks = this.kids(s);
    if (list || self) { this.clear(ks); s.dataset.fit = '1.00'; this.last = {}; return; }
    const key = name + '|' + W + 'x' + H, prev = this.last.key === key ? this.last.z : 0;
    if (!prev) this.clear(ks);
    ks.forEach(c => { if (c._mw === undefined) { const z0 = c.style.zoom, m0 = c.style.maxWidth; c.style.zoom = ''; c.style.maxWidth = ''; const m = c.classList.contains('wrap') ? parseFloat(getComputedStyle(c).maxWidth) : NaN; c._mw = m > 0 ? m : 0; c.style.zoom = z0; c.style.maxWidth = m0; } });
    const lo0 = tall ? .8 : this.MIN, zmax = tall ? 1 : Math.max(1, Math.min(this.MAX, W / this.REFW, H / this.REFH));
    let z;
    // mesma tela e mesmo quadro: mantém a escala enquanto couber e não sobrar muito espaço (evita o conteúdo "pulsar" a cada mudança)
    if (prev) { this.set(ks, prev, W); if (this.fits(s)) { const up = Math.min(zmax, prev * 1.15); if (up <= prev + .005) z = prev; else { this.set(ks, up, W); if (!this.fits(s)) { z = prev; this.set(ks, prev, W); } } } }
    if (z === undefined) {
      this.set(ks, zmax, W);
      if (this.fits(s)) z = zmax;
      else {
        // "cabe?" não é monotônico (ao encolher, o conteúdo alarga e os blocos mudam de linha): desce em passos e pega a MAIOR escala
        // que cabe; depois afina entre ela e o passo anterior.
        let lo = lo0, hi = zmax, achou = false;
        for (let m = zmax - .04; m > lo0; m -= .04) { this.set(ks, m, W); if (this.fits(s)) { lo = m; achou = true; break; } hi = m; }
        if (achou) for (let i = 0; i < 3; i++) { const m = (lo + hi) / 2; this.set(ks, m, W); if (this.fits(s)) lo = m; else hi = m; }
        z = Math.max(lo0, Math.floor(lo * 200) / 200); this.set(ks, z, W);
      }
    }
    // celular em pé: se nem com 80% cabe (menu do quiz, ferramentas do photo booth, resultado longo), rola por dentro em vez de virar letra miúda
    if (tall && s.scrollHeight > s.clientHeight + 2) de.classList.add('fit-list');
    s.scrollTop = 0; s.dataset.fit = z.toFixed(2); this.last = { key, z };
  },
  soon(ms = 90) { clearTimeout(this.t); this.t = setTimeout(() => this.run(), ms); },
  // o quadro mudou de tamanho (resize, tela cheia, giro, iframe redimensionado pelo Hub): refaz tudo, com debounce
  resized(ms = 60) {
    clearTimeout(this.t); clearTimeout(this.t2);
    const go2 = () => {
      this.last = {}; this.run();
      try { if (typeof Music !== 'undefined' && Music.compactFor) Music.compactFor(typeof current === 'string' ? current : ''); } catch (e) { }
      try { dispatchEvent(new CustomEvent('mk:resize', { detail: { w: innerWidth, h: innerHeight } })); } catch (e) { }
    };
    this.t = setTimeout(go2, ms); this.t2 = setTimeout(go2, ms + 420);   // 2ª passada: depois da animação de tela cheia / barra do navegador
  },
  init() {
    const app = document.getElementById('app');
    addEventListener('resize', () => this.resized(60)); addEventListener('orientationchange', () => this.resized(300));
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.addEventListener(e, () => this.resized(80)));
    if (window.visualViewport) visualViewport.addEventListener('resize', () => this.resized(120));
    if (window.ResizeObserver) { let w = 0, hh = 0; new ResizeObserver(() => { if (innerWidth !== w || innerHeight !== hh) { const first = !w; w = innerWidth; hh = innerHeight; if (!first) this.resized(60); } }).observe(app); }
    const mo = new MutationObserver(ms => { if (ms.some(m => m.target.closest && m.target.closest('.screen.on'))) this.soon(); });
    mo.observe(app, { childList: true, subtree: true });
    const og = go; go = async function () { const r = await og.apply(this, arguments); Fit.last = {}; Fit.run(); setTimeout(() => Fit.run(), 400); return r; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.soon());
  }
};
Fit.init();
