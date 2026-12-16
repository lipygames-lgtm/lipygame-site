'use strict';
// ===== CABE NA TELA (16/12): nenhuma tela do jogo rola; se o conteúdo passar da altura real (quadro do Hub, tela cheia,
// celular deitado), o conteúdo encolhe (CSS zoom) até caber. Celular em pé encolhe no máximo até 80% (alvos de toque >= ~36px). Listas longas (álbum, doramas, trilha, datas; menus no celular em pé) rolam por dentro.
const Fit = {
  LIST: ['album', 'dorama', 'trilha', 'dates'], MENU: ['hub', 'profile', 'room', 'packs', 'ocean'], MIN: .4, t: 0,
  kids(s) { return [...s.children].filter(c => !c.matches('.topbar,.stagebg,.layer,.spots,.bombs,.partsl,.fx,canvas') && getComputedStyle(c).position !== 'absolute' && getComputedStyle(c).position !== 'fixed'); },
  run() {
    const s = document.querySelector('.screen.on'); if (!s) return;
    const name = s.id.slice(2), list = this.LIST.includes(name) || (innerHeight > innerWidth * 1.15 && this.MENU.includes(name));   // menus no celular em pé rolam como lista
    document.documentElement.classList.toggle('fit-list', list);
    const ks = this.kids(s); ks.forEach(c => c.style.zoom = '');
    if (list) return;
    let z = 1;
    for (let i = 0; i < 7; i++) {
      const H = s.scrollHeight, C = s.clientHeight; if (H <= C + 1) break;
      z = Math.max(innerHeight > innerWidth ? .8 : this.MIN, z * (C / H) * (i ? .985 : .97)); ks.forEach(c => c.style.zoom = String(z));
    }
    // celular em pé: se nem com 80% cabe (menu do quiz, ferramentas do photo booth, resultado longo), rola por dentro em vez de virar letra miúda
    if (innerHeight > innerWidth && s.scrollHeight > s.clientHeight + 2) document.documentElement.classList.add('fit-list');
    s.scrollTop = 0; s.dataset.fit = z.toFixed(2);
  },
  soon(ms = 90) { clearTimeout(this.t); this.t = setTimeout(() => this.run(), ms); },
  init() {
    addEventListener('resize', () => this.soon(60)); addEventListener('orientationchange', () => this.soon(300));
    const mo = new MutationObserver(ms => { if (ms.some(m => m.target.closest && m.target.closest('.screen.on'))) this.soon(); });
    mo.observe(document.getElementById('app'), { childList: true, subtree: true });
    const og = go; go = async function () { const r = await og.apply(this, arguments); Fit.run(); setTimeout(() => Fit.run(), 400); return r; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.soon());
  }
};
Fit.init();
