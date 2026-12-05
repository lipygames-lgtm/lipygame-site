'use strict';
// ADAPTADOR "LIPY" DO THINKWIGGLE — a versão que roda no próprio site (lipygame.com/hub/jogos-gratis/thinkwiggle/).
// O build do jogo (npm run build no repo ~/lipy-fabrica-jogos/jogos/thinkwiggle → dist/) já fala com o Hub sozinho:
// avisa carregou, fase, venceu e perdeu e lê o idioma do ?lang=.
// Idiomas do jogo: pt, en, es, hi, ja, ar, id (zh cai em inglês, como no Ourcraft).
// Este adaptador só garante o idioma do navegador igual ao da página.
(function () {
  var q = {};
  try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) {}
  if (q.lang) {
    try { Object.defineProperty(navigator, 'language', { get: function () { return q.lang; }, configurable: true }); } catch (e) {}
    try { Object.defineProperty(navigator, 'languages', { get: function () { return [q.lang]; }, configurable: true }); } catch (e) {}
  }
})();
