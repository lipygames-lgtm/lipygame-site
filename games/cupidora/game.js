// CUPIDORA - Lipy Games. Vanilla JS, sem dependencias.
(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const post=m=>{try{parent!==window&&parent.postMessage({lipy:m},'*')}catch(e){}};

/* ---------- ARTE: tudo vem de arte/*.png, ja recortado em arquivos soltos (arte/s/<folha>-<n>.png) pelo
   tools/otimizar_arte.py. Sem canvas e sem fetch: funciona igual em file:// e em http. ---------- */
const ART='arte/';
const SHEETS={mascote:6,molduras:4,minijogo:5}; // mascote 0 acena,1 festa,2 susto,3 apaixonada,4 triste,5 mirando | molduras bronze,prata,ouro,diamante | minijogo balao,flecha,explosao,confete,brilho
const UI=['btn','btn2','inp','panel','home','som','share','album','trofeu','config','estrela','moeda'];
const IMG={};  // caminho relativo a arte/ -> {w,h,url,el}
function loadImg(file){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[file]={w:i.naturalWidth,h:i.naturalHeight,url:ART+file,el:i};r(true)};i.onerror=()=>r(false);i.src=ART+file})}
const spr=(sheet,idx)=>'s/'+sheet+'-'+idx+'.png';
const sheetFiles=sheet=>sheet==='ui'?UI.map(n=>spr('ui',n)):[...Array(SHEETS[sheet]).keys()].map(n=>spr(sheet,n));
const has=sheet=>!!IMG[spr(sheet,sheet==='ui'?'btn':0)];
function spriteIm(sheet,idx){return IMG[spr(sheet,idx)]||null}
function paint(el,sheet,idx){const im=spriteIm(sheet,idx);if(!im){el.style.backgroundImage='';return false}
  el.style.backgroundImage=`url(${im.url})`;el.style.backgroundSize='contain';el.style.backgroundPosition='center';el.style.backgroundRepeat='no-repeat';el.textContent='';return true}
function uiVar(name,key){const im=spriteIm('ui',key);if(im)document.documentElement.style.setProperty(name,`url(${im.url})`)}
async function loadArt(){
  const R=document.documentElement.style;const land=innerWidth>innerHeight;
  const fundo=f=>{const im=new Image();im.onload=()=>R.setProperty(f==='fundo-pe'?'--fundo-pe':'--fundo-deitado',`url(${ART}${f}.webp)`);im.src=ART+f+'.webp'};
  // etapa 1: so o que a 1a tela usa
  fundo(land?'fundo-deitado':'fundo-pe');
  await Promise.all(['logo.png',spr('mascote',0),spr('mascote',5),...sheetFiles('ui')].map(loadImg));
  if(IMG['logo.png']){const l=$('.logo');l.src=ART+'logo.png';l.classList.add('ok');$('.hero').classList.add('haslogo')}
  uiVar('--btn','btn');uiVar('--btn2','btn2');uiVar('--inp','inp');uiVar('--panel','panel');
  refreshArt();fitAll();watchFit();window.__cup.ready=performance.now();
  // etapa 2: resto em segundo plano
  fundo(land?'fundo-pe':'fundo-deitado');
  await Promise.all(['coracao-vazio.png','coracao-cheio.png','fundo-pe.webp',...sheetFiles('mascote'),...sheetFiles('molduras'),...sheetFiles('minijogo')].map(loadImg));
  $$('[data-artbg]').forEach(e=>{if(IMG[e.dataset.artbg])e.style.backgroundImage=`url(${ART}${e.dataset.artbg})`});
  refreshArt();startFloaters();
}
function refreshArt(){
  $$('.masc').forEach(m=>paint(m,'mascote',+m.dataset.pose||0));
  $$('[data-ico]').forEach(e=>paint(e,'ui',e.dataset.ico));
}
function pose(el,p){el.dataset.pose=p;paint(el,'mascote',p);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');setTimeout(()=>el.classList.remove('pop'),650)}

/* ---------- SAVE ---------- */
const KEY='cupidora.v1';
const DEF={hearts:0,tests:0,cards:[],ach:{},daily:null,streak:0,lastDay:'',owned:{t:[0],f:[0]},theme:0,frame:0,recent:[],snd:1,shared:0,whoMax:0,bestArrow:0};
let S; try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

/* ---------- IDIOMA ---------- */
const qs=new URLSearchParams(location.search);
let LANG=(qs.get('lang')||navigator.language||'en').slice(0,2).toLowerCase(); if(!CUP_I18N[LANG])LANG='en';
let T=CUP_I18N[LANG];
const fmt=(s,n)=>String(s).replace('{n}',n);
function applyLang(){
  T=CUP_I18N[LANG];document.documentElement.lang=LANG;document.documentElement.dir=LANG==='ar'?'rtl':'ltr';
  $$('[data-t]').forEach(e=>{e.textContent=T[e.dataset.t]});$('#langSel').value=LANG;
  $('#b-snd').style.opacity=S.snd?1:.45;buildBonds();
}

/* ---------- SOM: arquivos em sons/ (CC0) se existirem; senao sinos suaves de reserva ---------- */
let AC=null; const SND={}; const SFILES=['clique','carga','revelacao','festa','acerto','conquista'];
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return}
  if(location.protocol!=='file:')SFILES.forEach(n=>fetch('sons/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&AC.decodeAudioData(b)).then(d=>{if(d)SND[n]=d}).catch(()=>{}))}
function chime(freqs,dur=.5,vol=.12){const t=AC.currentTime;freqs.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;
  g.gain.setValueAtTime(0,t+i*.07);g.gain.linearRampToValueAtTime(vol,t+i*.07+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.07+dur);o.connect(g).connect(AC.destination);o.start(t+i*.07);o.stop(t+i*.07+dur+.05)})}
const SYN={clique:()=>chime([880],.15,.06),carga:()=>chime([523],.25,.05),revelacao:()=>chime([523,659,784,1047],.9),festa:()=>chime([784,988,1175,1568],1.1,.1),acerto:()=>chime([1047,1319],.25,.08),conquista:()=>chime([659,880,1109,1319],1,.1)};
function sfx(n){if(!S.snd||!AC||AC.state!=='running')return;try{if(SND[n]){const s=AC.createBufferSource();s.buffer=SND[n];s.connect(AC.destination);s.start()}else SYN[n]()}catch(e){}}
document.addEventListener('pointerdown',()=>{initAudio();if(AC&&AC.state==='suspended'&&!document.hidden)AC.resume()},{capture:true});
document.addEventListener('visibilitychange',()=>{if(!AC)return;document.hidden?AC.suspend():AC.resume();if(document.hidden)pauseArrow()});

/* ---------- TOAST ---------- */
let tt;function toast(m){document.body.classList.toggle('res-on',$('#s-res').classList.contains('on'));const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200)}

/* ---------- CALCULO DETERMINISTICO ---------- */
const norm=s=>s.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function h32(str,seed=0){let h=0x811c9dc5^seed;for(const ch of str){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return h>>>0}
function calc(a,b){
  const [x,y]=[norm(a),norm(b)].sort(); const key=x+'|'+y; const h=h32(key);
  let p=15+h%86; if((h>>>9)%28===0)p=100;            // ~3,5% de 100%
  const sub=i=>{const v=h32(key,i+1)%41-20;return Math.max(5,Math.min(100,p+v))};
  return {p,n:[sub(1),sub(2),sub(3),sub(4)],h,ship:shipName(a,b)};
}
function shipName(a,b){
  const [A,B]=[a.trim(),b.trim()].sort((u,v)=>norm(u)<norm(v)?-1:1);
  const fa=Array.from(A.split(/\s+/)[0]),fb=Array.from(B.split(/\s+/)[0]);
  const s=fa.slice(0,Math.ceil(fa.length/2)).join('')+fb.slice(Math.floor(fb.length/2)).join('');
  return s.charAt(0).toUpperCase()+s.slice(1).toLowerCase();
}
const rarity=p=>p>=100?3:p>=80?2:p>=50?1:0;
const RN=()=>[T.bronze,T.silver,T.gold,T.diamond];

/* ---------- NAVEGACAO ---------- */
let mode='couple',bond=-1,cur=null;
function fitAll(root=document){root.querySelectorAll('.btn').forEach(b=>{b.style.fontSize='';let f=parseFloat(getComputedStyle(b).fontSize);let n=0;while(b.scrollWidth>b.clientWidth+1&&f>14&&n++<16){f-=1;b.style.fontSize=f+'px'}})}
addEventListener('resize',()=>fitAll());
// refaz o ajuste quando o botao muda de largura (layout deitado, fonte chegando, troca de idioma)
const fitRO=window.ResizeObserver?new ResizeObserver(es=>es.forEach(e=>fitAll(e.target.parentNode||document))):null;
function watchFit(){if(fitRO)$$('.btn').forEach(b=>{if(!b._fw){b._fw=1;fitRO.observe(b)}})}
if(document.fonts)document.fonts.ready.then(()=>fitAll());
let goN=0;function go(id){if(id!=='arrow'){pauseArrow();document.body.classList.remove('playing')}const tr=['tr-slide','tr-zoom','tr-rise'][goN++%3];
  $$('.scr').forEach(s=>{const on=s.id==='s-'+id;s.classList.toggle('on',on);s.classList.remove('tr-slide','tr-zoom','tr-rise');if(on){void s.offsetWidth;s.classList.add(tr);
    s.querySelectorAll('.btn,.list li,.inp').forEach((b,i)=>{b.classList.remove('bin');void b.offsetWidth;b.style.setProperty('--d',(i*0.05)+'s');b.classList.add('bin')});requestAnimationFrame(()=>{fitAll(s);watchFit()})}});
  if(id==='album')renderAlbum();if(id==='ach')renderAch();if(id==='daily')renderDaily();if(id==='shop')renderShop();if(id==='arrow')arrowIntro();
  $$('.hearts-n').forEach(e=>e.textContent=S.hearts)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;sfx('clique');
  if(b.dataset.mode){mode=b.dataset.mode;$('#s-test').classList.toggle('crush',mode==='crush');$('#test-title').textContent=mode==='crush'?T.crush:T.play;
    $('#n2').type=mode==='crush'?'password':'text';$('#lbl2').textContent=mode==='crush'?T.secret:T.name2;fillRecent()}
  go(b.dataset.go)});
function buildBonds(){const c=$('#bonds');c.innerHTML='';T.bonds.forEach((n,i)=>{const b=document.createElement('button');b.className='btn sm'+(bond===i?' sel':'');b.textContent=n;
  b.onclick=()=>{bond=bond===i?-1:i;buildBonds();sfx('clique')};c.appendChild(b)})}
function fillRecent(){$('#recent').innerHTML=S.recent.map(n=>`<option value="${n.replace(/"/g,'&quot;')}">`).join('')}
const remember=n=>{n=n.trim();S.recent=[n,...S.recent.filter(x=>x!==n)].slice(0,8)};

/* ---------- TESTE + RITUAL ---------- */
$('#b-calc').onclick=()=>{const a=$('#n1').value.trim(),b=$('#n2').value.trim();
  if(!norm(a)||!norm(b)){toast(T.needNames);return}
  remember(a);if(mode!=='crush')remember(b);save();cur={a,b,...calc(a,b),bond,mode};post('fase');startRitual()};
let chg=0,holding=false,raf=0,done=false;
function startRitual(){go('ritual');chg=0;done=false;$('#r-names').textContent=cur.a+' ♥ '+(cur.mode==='crush'?'???':cur.b);
  $('#r-msg').textContent=T.hold;$('#r-pct').textContent='';setFill(0);pose($('#m-rit'),5)}
let wph=0;function setFill(v){wph+=.25;const top=(1-v)*100,amp=v>0&&v<1?2.5:0,pts=[];
  for(let x=0;x<=100;x+=10)pts.push(`${x}% ${Math.max(0,top+Math.sin(wph+x/12)*amp)}%`);$('#fill').style.clipPath=`polygon(${pts.join(',')},100% 100%,0% 100%)`}
const meter=$('#meter');let lastT=0,lastTick=0;
meter.addEventListener('pointerdown',e=>{if(done)return;holding=true;meter.setPointerCapture(e.pointerId);meter.classList.add('go');$('#r-msg').textContent=T.release;lastT=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)});
const up=()=>{if(!holding)return;holding=false;meter.classList.remove('go');if(!done)$('#r-msg').textContent=T.hold};
meter.addEventListener('pointerup',up);meter.addEventListener('pointercancel',up);
function tick(t){const dt=Math.min(.05,(t-lastT)/1000);lastT=t;
  chg=Math.max(0,Math.min(1,chg+(holding?dt/1.8:-dt/1.2)));
  const shown=Math.round(chg*cur.p);meter.classList.toggle('near',chg>.82);const pe=$('#r-pct');pe.style.transform=`scale(${1+chg*.35})`;setFill(chg*cur.p/100);$('#r-pct').textContent=chg>0?shown+'%':'';
  if(holding&&t-lastTick>180){lastTick=t;sfx('carga')}
  if(chg>=1){done=true;holding=false;meter.classList.remove('go','near');meter.classList.add('boom');setTimeout(()=>meter.classList.remove('boom'),600);sfx('revelacao');setTimeout(reveal,450);return}
  if(holding||chg>0)raf=requestAnimationFrame(tick)}

function reveal(){const c=cur,friend=c.bond>=2;
  go('res');$('#x-names').textContent=c.a+' ♥ '+c.b;
  const band=c.p>=100?4:c.p>=80?3:c.p>=60?2:c.p>=40?1:0;
  $('#x-type').textContent=(friend?T.typesFriend:T.typesLove)[band];
  const labels=[T.chem,T.friend,T.future,T.fun];
  $('#x-bars').innerHTML=labels.map((l,i)=>`<p><span>${l}</span><b>${c.n[i]}</b><i class="bar"><i class="bfill" style="--v:${c.n[i]}"></i></i></p>`).join('');
  $('#x-ship').textContent=c.ship;$('#x-proph').textContent=T.prophecy[c.h%T.prophecy.length];
  let k=0;const el=$('#x-pct');const iv=setInterval(()=>{k=Math.min(c.p,k+Math.max(1,Math.round(c.p/25)));el.textContent=k+'%';el.style.transform=`scale(${1+.5*k/100})`;if(k>=c.p){clearInterval(iv);el.style.transform='';el.classList.remove('tada');void el.offsetWidth;el.classList.add('tada')}},40);
  $$('#x-bars p').forEach((p,i)=>p.style.animationDelay=(.6+i*.15)+'s');
  pose($('#m-res'),c.p>=100?3:c.p>=80?1:c.p>=50?0:c.p>=35?2:4);
  sfx(c.p>=80?'festa':'acerto');confetti(c.p>=100?60:c.p>=80?36:16);
  // carta + progresso
  const r=rarity(c.p);S.tests++;
  const id=[norm(c.a),norm(c.b)].sort().join('|');
  if(!S.cards.some(x=>x.id===id))S.cards.unshift({id,a:c.a,b:c.b,p:c.p,r,d:Date.now()});S.cards=S.cards.slice(0,300);
  dprog('tests',1);dprog('high',c.p);if(friend)dprog('friend',1);
  checkAch();save();post('venceu');
}
function confetti(n){const box=$('#burst');box.innerHTML='';if(!has('minijogo'))return;
  for(let i=0;i<n;i++){const d=document.createElement('i');const kind=i%4===0?0:i%4===1?4:3;d.className='pt k'+kind;paint(d,'minijogo',kind);
    const a=Math.random()*Math.PI*2,r=30+Math.random()*55;d.style.left='50%';d.style.top='38%';
    d.style.setProperty('--dx',Math.cos(a)*r+'vw');d.style.setProperty('--dy',(Math.sin(a)*r+25)+'vh');d.style.setProperty('--rot',(Math.random()*720-360)+'deg');
    d.style.animationDelay=Math.random()*.25+'s';box.appendChild(d)}setTimeout(()=>box.innerHTML='',2600)}
let floatOn=false;function startFloaters(){if(floatOn||!has('minijogo'))return;floatOn=true;const L=$('#floaters');
  for(let i=0;i<9;i++){const d=document.createElement('i');const st=i%3===0;d.className='fl'+(st?' st':'');paint(d,'minijogo',st?4:0);const s=18+Math.random()*34;
    Object.assign(d.style,{left:Math.random()*100+'%',width:s+'px',height:s+'px',animationDuration:(14+Math.random()*14)+'s',animationDelay:(-Math.random()*20)+'s',opacity:.35+Math.random()*.35});L.appendChild(d)}}
function parallax(x,y){$('#bg').style.translate=`${x*-14}px ${y*-10}px`;$('#floaters').style.translate=`${x*-26}px ${y*-18}px`}
addEventListener('pointermove',e=>parallax(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5),{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma!=null)parallax(Math.max(-1,Math.min(1,e.gamma/30))/2,Math.max(-1,Math.min(1,(e.beta-45)/30))/2)},{passive:true});
$('#b-again').onclick=()=>{$('#n2').value='';go('test');$('#n2').focus()};

/* ---------- CARTAO-IMAGEM ---------- */
function drawImgCover(g,im,W,H){const s=Math.max(W/im.w,H/im.h);g.drawImage(im.el,(W-im.w*s)/2,(H-im.h*s)/2,im.w*s,im.h*s)}
function drawSheet(g,sheet,idx,x,y,w,h){const im=spriteIm(sheet,idx);if(im)drawSheet2(g,im,x,y,w,h)}
function makeCard(){const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const bg=IMG['fundo-pe.webp'];if(bg)drawImgCover(g,bg,W,H);else{g.fillStyle='#f7a6bd';g.fillRect(0,0,W,H)}
  const fr=S.frame||rarity(cur.p);drawSheet(g,'molduras',fr,40,40,W-80,H-80);
  if(IMG['logo.png'])drawSheet2(g,IMG['logo.png'],W/2-260,90,520,170);
  drawSheet(g,'mascote',cur.p>=80?3:1,W/2-170,880,340,340);
  if(IMG['coracao-cheio.png'])drawSheet2(g,IMG['coracao-cheio.png'],W/2-230,300,460,460);
  g.textAlign='center';g.fillStyle='#fff';g.shadowColor='rgba(120,20,60,.7)';g.shadowBlur=14;
  const F=document.body.style.fontFamily||getComputedStyle(document.body).fontFamily;
  g.font=`900 150px ${F}`;g.fillText(cur.p+'%',W/2,590);
  g.font=`800 64px ${F}`;g.fillText(cur.a+' ♥ '+cur.b,W/2,830,W-160);
  g.font=`800 48px ${F}`;g.fillText($('#x-type').textContent+' · '+cur.ship,W/2,300,W-160);
  g.font=`700 34px ${F}`;g.fillText('Cupidora · Lipy Games',W/2,H-90);
  return c}
function drawSheet2(g,im,x,y,w,h){const s=Math.min(w/im.w,h/im.h);g.drawImage(im.el,x+(w-im.w*s)/2,y+(h-im.h*s)/2,im.w*s,im.h*s)}
$('#b-save').onclick=()=>{try{const a=document.createElement('a');a.download='cupidora-'+cur.p+'.png';a.href=makeCard().toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();toast(T.saved)}catch(e){toast('⚠')}};
$('#b-share').onclick=async()=>{try{const blob=await new Promise(r=>makeCard().toBlob(r,'image/png'));const f=new File([blob],'cupidora.png',{type:'image/png'});
  const txt=cur.a+' ♥ '+cur.b+': '+cur.p+'% · Cupidora';
  if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:txt});
  else if(navigator.share)await navigator.share({text:txt});else{$('#b-save').click()}
  S.shared++;checkAch();save()}catch(e){}};

/* ---------- QUEM COMBINA MAIS ---------- */
$('#b-who').onclick=()=>{const m=$('#w0').value.trim();const os=[1,2,3,4].map(i=>$('#w'+i).value.trim()).filter(x=>norm(x));
  if(!norm(m)||!os.length){toast(T.needNames);return}post('fase');remember(m);os.forEach(remember);
  const r=os.map(o=>({o,p:calc(m,o).p})).sort((a,b)=>b.p-a.p);
  $('#w-rank').innerHTML=r.map((x,i)=>`<li style="animation-delay:${i*.35}s">${x.o} · ${x.p}%</li>`).join('');
  sfx('revelacao');S.whoMax=Math.max(S.whoMax,os.length);S.tests+=os.length;dprog('who',1);dprog('high',r[0].p);dprog('tests',os.length);
  os.forEach((o,i)=>{const id=[norm(m),norm(o)].sort().join('|');const p=calc(m,o).p;if(!S.cards.some(x=>x.id===id))S.cards.unshift({id,a:m,b:o,p,r:rarity(p),d:Date.now()})});
  checkAch();save();post('venceu')};

/* ---------- ALBUM ---------- */
function renderAlbum(){const cnt=[0,0,0,0];S.cards.forEach(c=>cnt[c.r]++);
  $('#a-tally').textContent=S.cards.length?RN().map((n,i)=>n+' '+cnt[i]).join(' · '):T.empty;
  const g=$('#a-grid');g.innerHTML='';S.cards.forEach((c,i)=>{const d=document.createElement('div');d.className='card';
    d.innerHTML=`<i class="fr"></i><b>${c.p}%</b><small></small><small>${RN()[c.r]}</small>`;d.querySelectorAll('small')[0].textContent=c.a+' ♥ '+c.b;
    paint(d.querySelector('.fr'),'molduras',c.r);d.style.animationDelay=Math.min(i,12)*.07+'s';d.onclick=()=>{d.classList.remove('spin');void d.offsetWidth;d.classList.add('spin');sfx('clique')};g.appendChild(d)})}

/* ---------- CONQUISTAS ---------- */
const ACH={first:()=>S.tests>=1,ten:()=>S.tests>=10,fifty:()=>S.tests>=50,p100:()=>S.cards.some(c=>c.p>=100),gold:()=>S.cards.some(c=>c.r>=2),
  all4:()=>[0,1,2,3].every(r=>S.cards.some(c=>c.r===r)),arrow:()=>S.bestArrow>=30,week:()=>S.streak>=7,share:()=>S.shared>=1,who:()=>S.whoMax>=4};
function checkAch(){for(const k in ACH)if(!S.ach[k]&&ACH[k]()){S.ach[k]=Date.now();S.hearts+=10;const late=$('#s-res').classList.contains('on');setTimeout(()=>{toast(fmt(T.unlocked,T.achs[k][0])+' +10');sfx('conquista')},late?2800:900)}}
function renderAch(){$('#ach-list').innerHTML=Object.keys(ACH).map(k=>`<li class="${S.ach[k]?'':'off'}"><i class="ico" data-ico="${S.ach[k]?'trofeu':'estrela'}"></i><span class="txt">${T.achs[k][0]}<small>${T.achs[k][1]}</small></span></li>`).join('');refreshArt()}

/* ---------- DESAFIO DO DIA (sementes pela data, igual para todos) ---------- */
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const POOL=[['tests',3],['tests',5],['high',85],['high',90],['high',75],['arrow',15],['arrow',25],['friend',1],['who',1]];
function ensureDaily(){const t=today();if(S.daily&&S.daily.date===t)return;
  const h=h32(t);const pick=[];for(let i=0;pick.length<3&&i<40;i++){const g=POOL[h32(t,i)%POOL.length];if(!pick.some(p=>p[0]===g[0]))pick.push(g)}
  S.daily={date:t,goals:pick.map(([k,n])=>({k,n,v:0})),done:false,paid:false};save()}
function dprog(k,v){ensureDaily();S.daily.goals.forEach(g=>{if(g.k!==k)return;if(k==='high'||k==='arrow')g.v=Math.max(g.v,v);else g.v+=v});
  if(!S.daily.paid&&S.daily.goals.every(g=>g.v>=g.n)){S.daily.paid=true;
    const y=new Date(Date.now()-864e5);const yk=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();
    S.streak=S.lastDay===yk?S.streak+1:1;S.lastDay=S.daily.date;const prize=20+Math.min(S.streak,7)*5;S.hearts+=prize;
    setTimeout(()=>{toast(fmt(T.dailyDone,prize));sfx('festa')},1500);checkAch()}save()}
function renderDaily(){ensureDaily();$('#d-streak').textContent=fmt(T.streak,S.streak);
  $('#d-list').innerHTML=S.daily.goals.map(g=>{const ok=g.v>=g.n;const pr=g.k==='high'||g.k==='arrow'?Math.min(g.v,g.n)+'/'+g.n:Math.min(g.v,g.n)+'/'+g.n;
    return `<li class="${ok?'':'off'}"><i class="ico" data-ico="${ok?'estrela':'moeda'}"></i><span class="txt">${fmt(T.goals[g.k],g.n)}</span><b>${g.k==='friend'||g.k==='who'?(ok?'✓':''):pr}</b></li>`}).join('');
  refreshArt()}

/* ---------- LOJA (so coracoes ganhos jogando; nunca muda a %) ---------- */
const THEMES=[{c:0,f:''},{c:30,f:'hue-rotate(35deg)'},{c:50,f:'hue-rotate(-28deg) saturate(1.2)'},{c:80,f:'hue-rotate(150deg)'},{c:120,f:'hue-rotate(200deg) brightness(.6)'}];
const FRAMES=[0,40,80,150];
function applyTheme(){$('#bg').style.filter=THEMES[S.theme].f}
function buy(kind,i,cost){const o=S.owned[kind];if(o.includes(i)){kind==='t'?S.theme=i:S.frame=i}
  else if(S.hearts>=cost){S.hearts-=cost;o.push(i);kind==='t'?S.theme=i:S.frame=i;sfx('festa')}else{toast(T.noHearts);return}
  save();applyTheme();renderShop()}
function renderShop(){$$('.hearts-n').forEach(e=>e.textContent=S.hearts);
  const tl=$('#sh-themes');tl.innerHTML='';THEMES.forEach((th,i)=>{const own=S.owned.t.includes(i);const li=document.createElement('li');
    li.innerHTML=`<span class="txt">${T.themeNames[i]}</span>`;const b=document.createElement('button');b.className='btn xs';
    b.textContent=S.theme===i?T.using:own?T.use:T.buy+' '+th.c;b.onclick=()=>buy('t',i,th.c);li.appendChild(b);tl.appendChild(li)});
  const fg=$('#sh-frames');fg.innerHTML='';FRAMES.forEach((c,i)=>{const own=S.owned.f.includes(i);const d=document.createElement('div');d.className='card';
    d.innerHTML=`<i class="fr"></i><small>${RN()[i]}</small>`;paint(d.querySelector('.fr'),'molduras',i);const b=document.createElement('button');b.className='btn xs';
    b.textContent=S.frame===i&&own?T.using:own?T.use:T.buy+' '+c;b.onclick=()=>buy('f',i,c);d.appendChild(b);fg.appendChild(d)})}

/* ---------- FLECHADA DO CUPIDO (30 s) ---------- */
let G=null;
function arrowIntro(){document.body.classList.remove('playing');pauseArrow();G=null;$('#field').innerHTML='';$('#g-over').classList.remove('hide');$('#g-msg').textContent=T.tapShoot;
  $('#g-score').textContent=T.score+': 0';$('#g-time').textContent=T.time+': 30';$('#b-start').textContent=T.start;pose($('#m-arrow'),5)}
$('#b-start').onclick=()=>{document.body.classList.add('playing');pose($('#m-shoot'),5);post('fase');$('#g-over').classList.add('hide');$('#field').innerHTML='';G={t:30,score:0,spawn:0,last:performance.now(),list:[],run:true};G.raf=requestAnimationFrame(gloop)};
function shoot(o,pts){const F=$('#field'),W=F.clientWidth,H=F.clientHeight;const tx=parseFloat(o.e.style.left),ty=parseFloat(o.e.style.top);
  const m=$('#m-shoot');m.classList.remove('fire');void m.offsetWidth;m.classList.add('fire');
  const sx=W/2,sy=H-20,ang=Math.atan2(ty-sy,tx-sx)*180/Math.PI;const a=document.createElement('i');a.className='arrowfx';paint(a,'minijogo',1);
  a.style.left=sx+'px';a.style.top=sy+'px';a.style.transform=`translate(-50%,-50%) rotate(${ang+90}deg)`;F.appendChild(a);
  requestAnimationFrame(()=>{a.style.left=tx+'px';a.style.top=ty+'px'});
  setTimeout(()=>{a.remove();sfx('acerto');o.e.classList.add('hit');paint(o.e,'minijogo',2);setTimeout(()=>o.e.remove(),320);
    for(let i=0;i<5;i++){const b=document.createElement('i');b.className='hb';paint(b,'minijogo',i%2?0:4);const an=i/5*Math.PI*2;
      b.style.left=tx+'px';b.style.top=ty+'px';b.style.setProperty('--dx',Math.cos(an)*60+'px');b.style.setProperty('--dy',Math.sin(an)*60+'px');F.appendChild(b);setTimeout(()=>b.remove(),700)}
    const p=document.createElement('b');p.className='plus';p.textContent='+'+pts;p.style.left=tx+'px';p.style.top=ty+'px';F.appendChild(p);setTimeout(()=>p.remove(),900)},170)}
function pauseArrow(){if(G&&G.run){G.run=false;cancelAnimationFrame(G.raf)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&G&&!G.run&&G.t>0&&$('#s-arrow').classList.contains('on')){G.run=true;G.last=performance.now();G.raf=requestAnimationFrame(gloop)}});
function gloop(t){if(!G||!G.run)return;const dt=Math.min(.05,(t-G.last)/1000);G.last=t;G.t-=dt;const F=$('#field'),W=F.clientWidth,H=F.clientHeight;
  G.spawn-=dt;if(G.spawn<=0){G.spawn=Math.max(.35,.9-(30-G.t)*.018);const gold=Math.random()<.12;const e=document.createElement('i');e.className='tg';
    if(!paint(e,'minijogo',0))e.textContent='♥';if(gold)e.style.filter='hue-rotate(-40deg) brightness(1.3) saturate(1.5)';
    const o={e,x:50+Math.random()*(W-100),y:H+40,vy:-H*(.16+Math.random()*.08+(30-G.t)*.004),ph:Math.random()*6,gold};
    e.addEventListener('pointerdown',ev=>{ev.stopPropagation();if(o.hit)return;o.hit=true;const pts=o.gold?3:1;G.score+=pts;shoot(o,pts)});
    F.appendChild(e);G.list.push(o)}
  G.list=G.list.filter(o=>{if(o.hit)return false;o.y+=o.vy*dt;o.ph+=dt*2;o.e.style.left=(o.x+Math.sin(o.ph)*24)+'px';o.e.style.top=o.y+'px';if(o.y<-60){o.e.remove();return false}return true});
  $('#g-score').textContent=T.score+': '+G.score;$('#g-time').textContent=T.time+': '+Math.max(0,Math.ceil(G.t));
  if(G.t<=0)return arrowEnd();G.raf=requestAnimationFrame(gloop)}
function arrowEnd(){document.body.classList.remove('playing');G.run=false;G.list.forEach(o=>o.e.remove());const won=G.score;S.hearts+=won;S.bestArrow=Math.max(S.bestArrow,won);dprog('arrow',won);checkAch();save();
  $('#g-msg').textContent=fmt(T.end,won);$('#b-start').textContent=T.again;$('#g-over').classList.remove('hide');pose($('#m-arrow'),won>=20?1:0);sfx('festa');post('venceu');
  $$('.hearts-n').forEach(e=>e.textContent=S.hearts)}

/* ---------- INICIO ---------- */
$('#b-snd').onclick=()=>{S.snd=S.snd?0:1;save();applyLang()};
$('#langSel').onchange=e=>{LANG=e.target.value;applyLang();go('home');fitAll()};
applyLang();applyTheme();ensureDaily();fillRecent();$$('.hearts-n').forEach(e=>e.textContent=S.hearts);
post('carregou');loadArt();
window.__cup={calc,norm,S,IMG};
})();
