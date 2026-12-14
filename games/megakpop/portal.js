'use strict';
// ADAPTADOR "LIPY" DO MEGAKPOP (fan game de BTS/ARMY, feito por fãs, não oficial): versão que roda no próprio site (Jogos grátis do Lipy Hub).
// Build do Hub = node tools/build-hub.cjs no repo megakpop (sem tests/tools/node_modules; música recomprimida, só baixa ao dar play).
// O jogo JÁ fala com o Hub (js/core.js: Hub.send -> parent.postMessage({lipy:'carregou'|'fase'|'venceu'|'perdeu'|'compartilhou'|'evento', jogo:'megakpop'}))
// e já lê ?lang= (en, pt, es, ar, hi, id, ja, zh; "pt-BR" e "zh-Hans" valem pelas 2 primeiras letras; outro idioma cai em inglês).
// Aqui só o que é do Hub: sem anúncio (o jogo não tem), sem pointer lock, sem tela cheia obrigatória, e a marca de que está dentro do Hub.
(function () {
  var inFrame = false;
  try { inFrame = window.parent !== window; } catch (e) {}
  if (inFrame) { try { window.__LIPY_HUB = 1; document.documentElement.classList.add('in-hub'); } catch (e) {} }
  // pointer lock / tela cheia automática: o iframe do Hub não depende deles (o botão de tela cheia é do Hub)
  try { Element.prototype.requestPointerLock = function () {}; } catch (e) {}
})();
