'use strict';
// ADAPTADOR "LIPY" DO OURCRAFT — a versão que roda no próprio site (lipygame.com/hub/jogar/ourcraft/).
// O build do jogo (npx vite build no repo ~/ourcraft → dist/) já fala com o Hub sozinho (src/plataforma.js):
// avisa carregou, fase, venceu, perdeu e placar (Cerco da Semana) e lê o idioma do ?lang=.
// Idiomas do jogo: pt, en, es, hi, ja, ar, id (zh cai em inglês, decisão do dono em 30/11).
// Este adaptador só garante o idioma do navegador igual ao da página.
(function () {
  var q = {};
  try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) {}
  if (q.lang) {
    try { Object.defineProperty(navigator, 'language', { get: function () { return q.lang; }, configurable: true }); } catch (e) {}
    try { Object.defineProperty(navigator, 'languages', { get: function () { return [q.lang]; }, configurable: true }); } catch (e) {}
  }
})();
