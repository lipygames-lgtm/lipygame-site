'use strict';
// ADAPTADOR "LIPY" DO ONE LAST CLOWN: a versão que roda no próprio site (Jogos grátis do Lipy Hub).
// Build do Hub = build de produção do repo one-last-clown SEM portal (node tools/build.cjs → dist/): sem SDK, sem
// anúncio; a "segunda chance" fica no próprio jogo. Este arquivo só faz duas coisas:
//   - idioma: o jogo lê ?lang= (2 primeiras letras: en, pt, es, ar, hi, ja); id e zh caem em inglês.
//     Aqui o navigator também passa a dizer o idioma da página (o jogo consulta o navigator se o ?lang= não servir);
//   - avisos para a página (mesma origem), lidos do estado REAL do jogo (window.__oc.modo):
//       carregou = o menu apareceu (fim da carga inicial);
//       fase     = começou uma noite (prólogo ou jogo, vindo do menu/fim); a "segunda chance" NÃO conta (o jogo
//                  desconta a partida: perfil.partidas volta 1);
//       perdeu   = foi pego (modo "derrota"); venceu = saiu da escola com o Davi (modo "final").
// Carregado ANTES do módulo do jogo (tools/arcade/montar.mjs injeta; o index do jogo usa <base href>, por isso o
// montar copia este arquivo também para a pasta v-<hash>/).
(function () {
  var q = {};
  try { q = Object.fromEntries(new URLSearchParams(location.search)); } catch (e) {}
  if (q.lang) {
    try { Object.defineProperty(navigator, 'language', { get: function () { return q.lang; }, configurable: true }); } catch (e) {}
    try { Object.defineProperty(navigator, 'languages', { get: function () { return [q.lang]; }, configurable: true }); } catch (e) {}
  }
  function avisa(o) { try { parent.postMessage(o, location.origin); } catch (e) {} }
  var NA_NOITE = { prologo: 1, jogo: 1, pausa: 1, leitura: 1, pegando: 1, caderno: 1 };
  var carregou = false, ultimo = '', partidas = 0, noFim = -1, t0 = Date.now();
  function olha() {
    var O = window.__oc, m = null, p = null;
    try { m = O && O.modo; p = O && O.perfil ? O.perfil.partidas : null; } catch (e) {}
    if (m) {
      if (!carregou && m === 'menu') { carregou = true; avisa({ lipy: 'carregou' }); }
      if (carregou && m !== ultimo) {
        var entrou = NA_NOITE[m] && !NA_NOITE[ultimo];
        // derrota -> jogo com a partida descontada = segunda chance (mesma noite)
        var chance = ultimo === 'derrota' && m === 'jogo' && p != null && noFim >= 0 && p < noFim;
        if (entrou && !chance) { partidas++; avisa({ lipy: 'fase', n: partidas }); }
        if (m === 'derrota') { noFim = p == null ? -1 : p; avisa({ lipy: 'perdeu', n: partidas }); }
        if (m === 'final') avisa({ lipy: 'venceu', n: partidas });
        ultimo = m;
      }
    }
    if (carregou || Date.now() - t0 < 180000) setTimeout(olha, 250);
  }
  setTimeout(olha, 250);
})();
