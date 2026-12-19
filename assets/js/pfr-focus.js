// Keep keyboard control inside the player when the browser changes fullscreen focus.
(() => {
 const stage=document.querySelector('.jg__tela[data-slug="pokemon-firered"]');
 if(!stage)return;
 const player=()=>stage.querySelector('iframe');
 const full=()=>document.fullscreenElement===stage||document.webkitFullscreenElement===stage||stage.classList.contains('is-cheia');
 function focusPlayer(){
  const frame=player();
  if(!frame)return;
  frame.focus({preventScroll:true});
  frame.contentWindow.postMessage({pfr:'focus'},location.origin);
 }
 function restore(){requestAnimationFrame(focusPlayer);setTimeout(focusPlayer,180)}
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,restore);
 document.querySelector('[data-tela-cheia]')?.addEventListener('click',restore);
 new MutationObserver(restore).observe(stage,{attributes:true,attributeFilter:['class']});
 window.addEventListener('focus',()=>{if(full())restore()});
 for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
  const frame=player();
  if(!frame||!full()||e.altKey||e.metaKey||e.ctrlKey||! /^(Arrow(Up|Down|Left|Right)|Key[AZXSC]|Space|Enter|NumpadEnter|Backspace|Shift(Left|Right))$/.test(e.code))return;
  e.preventDefault();
  if(!e.repeat)frame.contentWindow.postMessage({pfr:type,code:e.code},location.origin);
  focusPlayer()
 },true);
})();
