'use strict';
// ADAPTADOR "LIPY" DO OTTERSTALL — a versão que roda no próprio site (lipygame.com/hub/jogos-gratis/otterstall/).
// O build do jogo (npm run build no repo ~/lipy-fabrica-jogos/jogos/otterstall → dist/) já fala com o Hub sozinho:
// avisa carregou, fase, venceu e perdeu e lê o idioma do ?lang=.
// Idiomas do jogo: pt, en, es, hi, ja, ar, id (zh cai em inglês, como no Ourcraft).
// Este adaptador só garante o idioma do navegador igual ao da página.
(function () {
  var q = {};
  try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) {}
  // O Otterstall compara o ?lang= inteiro ("pt-BR" não casa e caía em inglês): reescreve para as 2 letras antes do jogo ler.
  if (q.lang && q.lang.length > 2) {
    try { var u = new URL(location.href); u.searchParams.set('lang', q.lang.slice(0, 2).toLowerCase()); history.replaceState(history.state, '', u); q.lang = q.lang.slice(0, 2).toLowerCase(); } catch (e) {}
  }
  if (q.lang) {
    try { Object.defineProperty(navigator, 'language', { get: function () { return q.lang; }, configurable: true }); } catch (e) {}
    try { Object.defineProperty(navigator, 'languages', { get: function () { return [q.lang]; }, configurable: true }); } catch (e) {}
  }
})();
