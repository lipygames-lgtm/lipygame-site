'use strict';
// ADAPTADOR "LIPY" DO CUPIDORA (calculadora do amor por nome, 15/12/2026): versao que roda no proprio site (Jogos gratis do Lipy Hub).
// O build (repo lipy-fabrica-jogos/jogos/cupidora -> dist/, ~0,9 MB em 37 arquivos) ja fala com o Hub
// (parent.postMessage({lipy:'carregou'|'fase'|'venceu'})) e le o ?lang= (pt, en, es, hi, ja, ar, id; zh cai em ingles).
// Aqui: a marca de que esta dentro do Hub e o som. O jogo tenta baixar sons/<nome>.mp3 e, sem o arquivo, usa sinos
// sinteticos de reserva; o build de 15/12 nao traz a pasta sons/ preenchida, entao cada fetch dava 404 no console.
// Enquanto a pasta vier vazia, o pedido e respondido aqui mesmo como "nao existe" (sem ir a rede): o jogo cai na reserva.
(function () {
  var inFrame = false;
  try { inFrame = window.parent !== window; } catch (e) {}
  if (inFrame) { try { window.__LIPY_HUB = 1; document.documentElement.classList.add('in-hub'); } catch (e) {} }
  var SEM_SONS = true; // trocar para false quando o build trouxer os .mp3 em sons/
  if (SEM_SONS && window.fetch && window.Response) {
    var f = window.fetch;
    window.fetch = function (u) {
      if (typeof u === 'string' && /^sons\/[\w-]+\.mp3$/.test(u)) return Promise.resolve(new Response(null, { status: 404 }));
      return f.apply(this, arguments);
    };
  }
})();
