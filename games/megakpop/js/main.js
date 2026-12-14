'use strict';
(async function boot() {
  const fill = $('#lfill'); let pct = 0; const step = n => { pct = Math.min(100, pct + n); fill.style.height = pct + '%'; };
  step(15);
  const pre = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => { step(20); r(); }; i.src = src; });
  await Promise.all([loadLang(detectLang()).then(() => step(20)), loadArtManifest(), pre('img/palco.webp'), pre('img/logo.webp'), pre('img/plateia.webp')]);
  FX.init();
  const p = Store.get().profile; if (p) document.documentElement.style.setProperty('--mc', memberOf(p.member).color);
  step(100); await sleep(200); $('#loader').classList.add('hide');
  await go('open');
  Hub.send('carregou');
  window.addEventListener('error', e => console.warn('erro', e.message));
})();
