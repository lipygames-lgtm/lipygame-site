'use strict';
// ADAPTADOR "LIPY" DO MEDOTRICK (terror com truques de mágica, 17/12/2026): versão que roda no próprio site (Jogos grátis do Lipy Hub).
// O build (repo lipy-fabrica-jogos/jogos/medotrick -> npm run build -> dist/, ~5 MB em 106 arquivos, ~1 MB na 1ª carga) já fala
// com o Hub (parent.postMessage({lipy:'carregou'|'fase'|'venceu'|'perdeu'|'evento'})) e lê o ?lang= (pt, en, es, id, hi, ja, ar, zh).
// O som só começa depois do 1º toque (o próprio jogo cuida) e para quando a aba perde o foco.
// Aqui:
//   - idioma: o navigator passa a dizer o idioma da página (o jogo consulta o navigator se o ?lang= não servir);
//   - "venceu"/"perdeu": o jogo manda os PONTOS do show em `n`; o Hub lê `n` como número da fase ("Você venceu a fase N",
//     maior fase da sessão). Troco `n` pelo ato alcançado (1 a 4, o mesmo `n` do aviso "fase"), sem recompilar o jogo:
//     window.parent é "substituível" (HTML), como no site-jogos/hub-pai.js.
(function () {
  var q = {};
  try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) {}
  if (q.lang) {
    try { Object.defineProperty(navigator, 'language', { get: function () { return q.lang; }, configurable: true }); } catch (e) {}
    try { Object.defineProperty(navigator, 'languages', { get: function () { return [q.lang]; }, configurable: true }); } catch (e) {}
  }
  var real = window.parent;
  if (!real || real === window) return;
  try { window.__LIPY_HUB = 1; document.documentElement.classList.add('in-hub'); } catch (e) {}
  var ato = 0;
  try {
    window.parent = {
      postMessage: function (m, alvo) {
        try {
          if (m && m.lipy === 'fase' && typeof m.n === 'number') ato = m.n;
          if (m && (m.lipy === 'venceu' || m.lipy === 'perdeu')) m = Object.assign({}, m, { n: ato || 1 });
          real.postMessage(m, alvo || '*');
        } catch (e) {}
      }
    };
  } catch (e) {}
})();
