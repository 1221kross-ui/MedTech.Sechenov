'use strict';
const phrases=[['УСИЛИВАЕМ','ИДЕИ.'],['МЫСЛИМ','СМЕЛО.'],['СОБИРАЕМ','БУДУЩЕЕ.'],['СОЕДИНЯЕМ','СМЫСЛЫ.'],['ЗАПУСКАЕМ','ПЕРЕМЕНЫ.']];
const site=document.getElementById('site'),stage=document.getElementById('sphere-stage'),canvas=document.getElementById('sphere-canvas'),ctx=canvas.getContext('2d'),coreLogo=document.querySelector('.core-logo'),hero=document.querySelector('.hero');
const first=document.getElementById('phrase-first'),second=document.getElementById('phrase-second'),phraseFrame=document.getElementById('phrase-frame'),title=document.getElementById('hero-title'),staticTagline=document.getElementById('static-tagline'),dots=document.getElementById('phrase-dots'),number=document.getElementById('phrase-number');
const dialog=document.getElementById('dialog'),dialogContent=document.getElementById('dialog-content');
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
let phraseIndex=0,phraseElapsed=0,fade=null,paused=reduced.matches,clock=0,last=0,raf=0,inFrame=false,ready=false,lastFocus=null,heroVisible=true,savedScroll=0;
let w=600,h=600,dpr=1,x=0,y=0,tx=0,ty=0,speed=0,holding=0,holdTo=0,pulse=0,rotation=0,keyboardHolding=false,energy=0,charge=0;
let pointer={inside:false,x:0,y:0},ripples=[],dragging=false;
const measure=document.createElement('canvas').getContext('2d');
const medicalIcons=[...stage.querySelectorAll('.medical-icon')];

function layoutMedicalIcons(){
 const sr=stage.getBoundingClientRect(),compact=innerWidth<=1100,cw=coreLogo.offsetWidth,ch=coreLogo.offsetHeight;
 const cx=sr.width*.5,cy=sr.height*.5;
 const positions=compact?[
  [cx-cw*.95-54,cy-ch*.12],[cx-cw*.55-48,cy+ch*.35],[cx-cw*1.9-42,cy+ch*.35]
 ]:[
  [cx+cw*.85,cy-ch*.40],[cx+cw*1.15,cy+ch*.03],[cx+cw*.90,cy+ch*.52]
 ];
 medicalIcons.forEach((icon,i)=>{
  const half=icon.offsetWidth/2;
  const left=clamp(positions[i][0],18-sr.left+half,innerWidth-24-sr.left-half);
  icon.style.left=left+'px';icon.style.top=positions[i][1]+'px';
 });
}
function floatMedicalIcons(boost){
 medicalIcons.forEach((icon,i)=>{
  const t=clock*(.65+i*.09)+i*2.1,motion=reduced.matches?0:1;
  const dx=(Math.sin(t)*4+x*(8+i*2))*motion,dy=(Math.cos(t*.88)*7+y*(8+i))*motion;
  const roll=(Math.sin(t*.7)*5+x*5)*motion;
  icon.style.transform=`translate(calc(-50% + ${dx.toFixed(2)}px),calc(-50% + ${dy.toFixed(2)}px)) rotate(${roll.toFixed(2)}deg) scale(${1+boost*.035})`;
 });
}

const cursorRing=document.getElementById('cursor-ring'),trailCanvas=document.getElementById('cursor-trail'),trailCtx=trailCanvas.getContext('2d');
const globalCursorGlow=document.getElementById('site-cursor-glow');
let cursorTrail=[],trailWidth=0,trailHeight=0,trailDpr=1;
function resizeTrail(){
 trailWidth=innerWidth;trailHeight=innerHeight;trailDpr=Math.min(devicePixelRatio||1,1.5);
 trailCanvas.width=Math.round(trailWidth*trailDpr);trailCanvas.height=Math.round(trailHeight*trailDpr);
 trailCtx.setTransform(trailDpr,0,0,trailDpr,0,0);cursorTrail=[];
}
function clearTrail(){cursorTrail=[];trailCtx.clearRect(0,0,trailWidth,trailHeight)}
function drawCursorTrail(dt){
 cursorTrail.forEach(p=>p.age+=dt);cursorTrail=cursorTrail.filter(p=>p.age<.56);
 if(cursor.active&&fine.matches&&!cursorBlocked()){
  const previous=cursorTrail[cursorTrail.length-1];
  if(!previous||Math.hypot(cursor.x-previous.x,cursor.y-previous.y)>.55){
   cursorTrail.push({x:cursor.x,y:cursor.y,age:0});if(cursorTrail.length>72)cursorTrail.shift();
  }
 }
 trailCtx.clearRect(0,0,trailWidth,trailHeight);
 trailCtx.strokeStyle=window.SECHENOV_THEME.color("#21108e","#dbff73");trailCtx.lineWidth=1.35;trailCtx.lineCap='round';trailCtx.lineJoin='round';
 trailCtx.shadowColor=window.SECHENOV_THEME.color("#21108e","#dbff73");trailCtx.shadowBlur=9;
 for(let i=1;i<cursorTrail.length;i++){
  const a=cursorTrail[i-1],b=cursorTrail[i];
  trailCtx.globalAlpha=Math.pow(1-b.age/.56,1.5)*.48;
  trailCtx.beginPath();trailCtx.moveTo(a.x,a.y);trailCtx.lineTo(b.x,b.y);trailCtx.stroke();
 }
 trailCtx.globalAlpha=1;trailCtx.shadowBlur=0;
}
let cursorRaf=0,cursorLast=0;
function cursorBlocked(){return paused||reduced.matches||document.hidden||dialog.open||document.getElementById("service-dialog")?.open||!ready}
function cursorFrame(now){cursorRaf=0;if(cursorBlocked()||!cursor.active)return;const dt=Math.min((now-(cursorLast||now-16.67))/1000,.04);cursorLast=now;updateCursor(dt);drawCursorTrail(dt);cursorRaf=requestAnimationFrame(cursorFrame)}
function wakeCursor(){if(!cursorRaf&&cursor.active&&!cursorBlocked()){cursorLast=0;cursorRaf=requestAnimationFrame(cursorFrame)}}
const cursor={active:false,x:0,y:0,tx:0,ty:0,hover:false,pressed:false};
function hideCursor(){cursor.active=false;cursor.pressed=false;cursorRing.style.opacity='0';globalCursorGlow.style.opacity='0';document.querySelectorAll('#site,#audience-stage,#services,#projects,#stats,#process,#contact-scene').forEach(el=>el.style.setProperty('--cursor-active','0'));cancelAnimationFrame(cursorRaf);cursorRaf=0;clearTrail()}
function updateCursor(dt){
 if(!cursor.active||!fine.matches)return;
 const k=1-Math.exp(-dt*24),ox=cursor.x,oy=cursor.y;
 cursor.x=lerp(cursor.x,cursor.tx,k);cursor.y=lerp(cursor.y,cursor.ty,k);
 const motion=clamp(Math.hypot(cursor.x-ox,cursor.y-oy)/Math.max(dt,.001)*.002,0,1.5);
 const scale=1+Number(cursor.hover)*.35+Number(cursor.pressed)*.32+motion*.13;
 cursorRing.style.transform=`translate3d(${cursor.x.toFixed(2)}px,${cursor.y.toFixed(2)}px,0) translate(-50%,-50%) scale(${scale.toFixed(3)})`;
 cursorRing.style.opacity='1';
 globalCursorGlow.style.transform=`translate3d(${cursor.x.toFixed(2)}px,${cursor.y.toFixed(2)}px,0) translate(-50%,-50%)`;
 globalCursorGlow.style.opacity='.65';
 document.querySelectorAll('#site,#audience-stage,#services,#projects,#stats,#process,#contact-scene').forEach(el=>{
  const r=el.getBoundingClientRect();
  el.style.setProperty('--cursor-x',(cursor.x-r.left).toFixed(2)+'px');
  el.style.setProperty('--cursor-y',(cursor.y-r.top).toFixed(2)+'px');
  el.style.setProperty('--cursor-active','.65');
 });
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!fine.matches||cursorBlocked()||!e.target.closest?.('#site,#audiences,#services,#projects,#stats,#process,#contact-scene')){hideCursor();return}
 if(!cursor.active){cursor.x=e.clientX;cursor.y=e.clientY}
 cursor.active=true;cursor.tx=e.clientX;cursor.ty=e.clientY;cursor.hover=!!e.target.closest('a,button');
 wakeCursor();
 if(!dragging&&e.target.closest('#site')){const r=hero.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/Math.min(r.height,innerHeight)*2-1,-1,1)}
 wake();
},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&cursor.active)cursor.pressed=true},{passive:true});
window.addEventListener('pointerup',()=>{cursor.pressed=false},{passive:true});
document.addEventListener('mouseleave',()=>{hideCursor();tx=ty=0},{passive:true});

dots.innerHTML=phrases.map((p,i)=>`<button class="phrase-dot" aria-label="${p.join(' ')}" aria-pressed="${i===0}" data-phrase="${i}"></button>`).join('');
document.getElementById('grid-overlay').innerHTML=Array.from({length:12},()=>'<i></i>').join('');
function setGrid(){const count=Number(getComputedStyle(site).getPropertyValue('--cols'));document.getElementById('grid-overlay').innerHTML=Array.from({length:count},()=>'<i></i>').join('')}
function fitWord(el,width,max){const style=getComputedStyle(el),weight=style.fontWeight,text=el.textContent,spacing=(parseFloat(style.letterSpacing)||0)/parseFloat(style.fontSize);let lo=20,hi=max;for(let i=0;i<14;i++){const size=(lo+hi)/2;measure.font=`${weight} ${size}px ${style.fontFamily}`;const length=measure.measureText(text).width+(text.length-1)*size*spacing;if(length>width)hi=size;else lo=size}el.style.fontSize=Math.min(max,lo)+'px'}
function fitTitles(){const max=parseFloat(getComputedStyle(title).fontSize);[first,second].forEach(el=>{const p=el.parentElement,s=getComputedStyle(p);fitWord(el,p.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-2,max)});const ss=getComputedStyle(staticTagline);fitWord(staticTagline,staticTagline.clientWidth-2,max);staticTagline.style.fontWeight='700'}
function applyPhrase(i){phraseIndex=(i+phrases.length)%phrases.length;first.textContent=phrases[phraseIndex][0];second.textContent=phrases[phraseIndex][1];title.setAttribute('aria-label',phrases[phraseIndex].join(' ')+' Создаём digital.');number.textContent=String(phraseIndex+1).padStart(2,'0')+' / '+String(phrases.length).padStart(2,'0');dots.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===phraseIndex)));fitTitles()}
function changePhrase(i){phraseElapsed=0;if(paused||reduced.matches){fade=null;phraseFrame.style.opacity='1';applyPhrase(i)}else{fade={index:i,t:0,swapped:false};wake()}}
dots.addEventListener('click',e=>{const b=e.target.closest('[data-phrase]');if(b)changePhrase(Number(b.dataset.phrase))});document.getElementById('phrase-next').addEventListener('click',()=>changePhrase((phraseIndex+1)%phrases.length));
function applyMotionPreference(){if(paused||reduced.matches)hideCursor();site.classList.toggle('paused',paused)}
function blocked(){return paused||reduced.matches||document.hidden||dialog.open||document.getElementById("service-dialog")?.open||!ready||!heroVisible}
function wake(){if(!raf&&!inFrame&&!blocked()){last=0;raf=requestAnimationFrame(frame)}}
function sample(e){const r=stage.getBoundingClientRect();tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1);pointer={inside:true,x:(e.clientX-r.left)/r.width*w,y:(e.clientY-r.top)/r.height*h};}
stage.addEventListener('pointermove',e=>{if(blocked())return;sample(e);wake()},{passive:true});
stage.addEventListener('pointerleave',()=>{if(!dragging){pointer.inside=false;tx=ty=0;holdTo=0}},{passive:true});
function burst(){pulse=1.4;energy=1;ripples.push({x:pointer.x||w*.5,y:pointer.y||h*.5,t:0});if(ripples.length>3)ripples.shift();wake()}
stage.addEventListener('pointerdown',e=>{if(blocked())return;sample(e);dragging=true;holdTo=1;burst();if(e.pointerType==='mouse')stage.setPointerCapture(e.pointerId)},{passive:true});
window.addEventListener('pointerup',e=>{dragging=false;if(!keyboardHolding)holdTo=0;if(e.pointerType!=='mouse'){tx=ty=0;pointer.inside=false}},{passive:true});window.addEventListener('pointercancel',()=>{dragging=false;holdTo=0;pointer.inside=false;tx=ty=0},{passive:true});
stage.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();if(blocked())return;keyboardHolding=true;holdTo=1;pointer.x=w/2;pointer.y=h/2;burst()}});stage.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keyboardHolding=false;holdTo=0}});stage.addEventListener('blur',()=>{keyboardHolding=false;holdTo=0});
function fitHeroViewport(){
 const headerHeight=document.querySelector('.site-header').offsetHeight;
 const available=Math.max(320,innerHeight-headerHeight-document.querySelector('.competencies').offsetHeight);
 site.style.setProperty('--hero-height',available+'px');
 site.style.setProperty('--header-height',headerHeight+'px');
 document.documentElement.style.removeProperty('--viewport-headline');
 if(innerWidth>900){
  // Header, hero and the expertise strip make one full-height opening screen.
  fitTitles();
  const hs=getComputedStyle(hero),space=available-parseFloat(hs.paddingTop)-parseFloat(hs.paddingBottom),copy=document.querySelector('.hero-copy');
  let size=parseFloat(getComputedStyle(title).fontSize);
  for(let i=0;i<5&&copy.offsetHeight>space+1;i++){
   size=Math.max(64,size-(copy.offsetHeight-space)/2.5-1);
   document.documentElement.style.setProperty('--viewport-headline',size+'px');fitTitles();
  }
 }else{fitTitles()}
}
function placeArtwork(){
 const core=coreLogo,art=document.querySelector('.art-pane'),desc=document.querySelector('.hero-description');
 core.style.width='';
 if(innerWidth<=600){
  stage.style.top='';
  const end=desc.getBoundingClientRect().bottom,begin=hero.querySelector('.hero-actions').getBoundingClientRect().top;
  // Reserve space for the logo's floating motion and its expansion on touch.
  const ratio=core.naturalWidth/core.naturalHeight||596/1106;
  core.style.width=Math.min(core.offsetWidth,Math.max(96,begin-end-52)*ratio)+'px';
  stage.style.top=((end+begin)/2-art.getBoundingClientRect().top)+'px';core.style.top='50%';
 }else if(innerWidth<=1100){
  const end=staticTagline.getBoundingClientRect().bottom;
  let limit=hero.getBoundingClientRect().bottom-28;
  if(innerWidth<=900){
   const actions=hero.querySelector('.hero-actions a');
   if(actions)limit=Math.min(limit,actions.getBoundingClientRect().top+4);
  }
  const ratio=core.naturalWidth/core.naturalHeight||596/1106;
  core.style.width=Math.min(core.offsetWidth,Math.max(100,limit-end-48)*ratio)+'px';
  core.style.top='50%';stage.style.top=(end-art.getBoundingClientRect().top+core.offsetHeight/2+20)+'px';
 }else{stage.style.top='';core.style.top='50%'}
}
function resize(){resizeTrail();fitHeroViewport();placeArtwork();layoutMedicalIcons();const r=stage.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);fitTitles();setGrid();draw(.016);wake()}
window.addEventListener('resize',resize);new ResizeObserver(()=>{if(ready)resize()}).observe(stage);

// Suspend animation outside the first screen; resume at the same moment.
new IntersectionObserver(entries=>{
 heroVisible=entries[0].isIntersecting;
 if(!heroVisible){cancelAnimationFrame(raf);raf=0;holdTo=0;dragging=false;tx=ty=0;pointer.inside=false}
 else wake();
},{rootMargin:'0px 0px'}).observe(hero);

document.addEventListener('visibilitychange',()=>{if(document.hidden){hideCursor();cancelAnimationFrame(raf);raf=0;holdTo=0}else wake()});
reduced.addEventListener('change',()=>{paused=reduced.matches;applyMotionPreference();cancelAnimationFrame(raf);raf=0;fade=null;phraseFrame.style.opacity='1';draw(.016);wake()});
// Deterministic distribution preserves the composition when the viewport changes.
let particleSeed=74219;
function particleRandom(){particleSeed=(Math.imul(particleSeed,1664525)+1013904223)>>>0;return particleSeed/4294967296}
const particles=Array.from({length:54},(_,i)=>({
 angle:particleRandom()*Math.PI*2,radius:.14+Math.sqrt(particleRandom())*.34,
 phaseX:particleRandom()*Math.PI*2,phaseY:particleRandom()*Math.PI*2,
 rateX:.10+particleRandom()*.21,rateY:.08+particleRandom()*.23,
 orbitRate:(particleRandom()-.5)*.033,drift:.007+particleRandom()*.022,
 depth:.25+particleRandom()*.75,size:.65+particleRandom()*1.05,
 alpha:.18+particleRandom()*.30,twinkle:.22+particleRandom()*.35,
 color:i%4===0?window.SECHENOV_THEME.color("#21108e","#dbff73"):window.SECHENOV_THEME.color("#7c85b5","#a58af5")
}));
function particlePosition(p,time,mx=0,my=0){
 const angle=p.angle+time*p.orbitRate;
 return {
  x:w*(.5+Math.cos(angle)*p.radius+Math.sin(time*p.rateX+p.phaseX)*p.drift+mx*.0018*p.depth),
  y:h*(.5+Math.sin(angle)*p.radius+Math.cos(time*p.rateY+p.phaseY)*p.drift+my*.0018*p.depth),
  alpha:p.alpha*(.72+.28*Math.sin(time*p.twinkle+p.phaseX))
 };
}
function drawParticles(){
 particles.forEach(p=>{
  const q=particlePosition(p,clock,x,y);ctx.globalAlpha=q.alpha;ctx.fillStyle=p.color;
  ctx.beginPath();ctx.arc(q.x,q.y,p.size,0,Math.PI*2);ctx.fill();
 });ctx.globalAlpha=1;
}

function draw(dt){
 ctx.clearRect(0,0,w,h);
 const cx=w*.5+x*w*.006,cy=h*.5+y*w*.004,boost=charge+pulse*.18;
 const bloom=ctx.createRadialGradient(cx,cy,w*.055,cx,cy,w*.49);
 bloom.addColorStop(0,window.SECHENOV_THEME.color("#778cff09","#6840fa12"));bloom.addColorStop(.48,window.SECHENOV_THEME.color("#b5c7ff12","#4424d01b"));bloom.addColorStop(1,window.SECHENOV_THEME.color("#21108e00","#21108e00"));
 ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h);
 drawParticles();
 const spin=rotation*.75-Math.PI/6+x*.045;
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/12+spin+Math.sin(clock*(.10+i*.011)+i*1.71)*.05+boost*(i-5.5)*.04;
  const rx=w*.458*(1+boost*.065);
  const ry=w*(.1125+i*.0075+Math.sin(clock*1.3+i*.25)*(.018+boost*.042));
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  const orbitInk=ctx.createLinearGradient(-rx,0,rx,0);orbitInk.addColorStop(0,window.SECHENOV_THEME.color("#21108e","#dbff73"));orbitInk.addColorStop(.45,window.SECHENOV_THEME.color("#7f91c5","#a294e6"));orbitInk.addColorStop(1,window.SECHENOV_THEME.color("#21108e","#21108e"));ctx.strokeStyle=orbitInk;ctx.globalAlpha=.33+boost*.12;ctx.lineWidth=i%3===0?1.15:.9;
  ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.stroke();
  if(i%3===0){
   const t=clock*(.25+i*.013)+i*.9;
   ctx.globalAlpha=.75;ctx.fillStyle=i%2?window.SECHENOV_THEME.color("#5e7fae","#b0a2ef"):window.SECHENOV_THEME.color("#21108e","#dbff73");
   ctx.beginPath();ctx.arc(Math.cos(t)*rx,Math.sin(t)*ry,2.2+boost,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 // Three fine radial ticks retain the original orbital composition.
 for(let i=0;i<3;i++){
  const a=spin+i*Math.PI*2/3+.18,r=w*.43;
  ctx.globalAlpha=.52;ctx.strokeStyle=window.SECHENOV_THEME.color("#21108e","#dbff73");ctx.lineWidth=.9;ctx.beginPath();
  ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
  ctx.lineTo(cx+Math.cos(a)*(r+w*.055),cy+Math.sin(a)*(r+w*.055));ctx.stroke();
 }
 ripples.forEach(r=>{
  r.t+=dt;ctx.globalAlpha=Math.max(0,1-r.t)*.4;ctx.strokeStyle=window.SECHENOV_THEME.color("#21108e","#dbff73");
  ctx.beginPath();ctx.ellipse(r.x,r.y,12+r.t*w*.27,12+r.t*w*.17,.16,0,Math.PI*2);ctx.stroke();
 });
 ripples=ripples.filter(r=>r.t<1);ctx.globalAlpha=1;
 floatMedicalIcons(boost);
 // Animate the supplied mark as one object; its path geometry stays intact.
 const compact=innerWidth<=600,amp=compact?.4:(fine.matches?1:.65),lx=(x*24+Math.sin(clock*.85)*5)*amp,ly=(y*17+Math.sin(clock*1.1)*9)*amp;
 coreLogo.style.transform=`translate(calc(-50% + ${lx.toFixed(2)}px),calc(-50% + ${ly.toFixed(2)}px)) perspective(900px) rotateX(${(-y*18+Math.sin(clock*.7)*3)*amp}deg) rotateY(${(x*24+Math.sin(clock*.8)*7)*amp}deg) rotateZ(${(Math.sin(clock*.65)*3+x*4)*amp}deg) scale(${1+boost*.095})`;
}

function frame(now){raf=0;if(blocked())return;inFrame=true;let dt=Math.min((now-(last||now-16.67))/1000,.04);last=now;clock+=dt;const s=1-Math.exp(-dt*6),oldX=x,oldY=y;x=lerp(x,tx,s);y=lerp(y,ty,s);speed=lerp(speed,Math.min(3,Math.hypot(x-oldX,y-oldY)/Math.max(dt,.001)),s);holding=lerp(holding,holdTo,1-Math.exp(-dt*8));pulse*=Math.exp(-dt*3.6);energy*=Math.exp(-dt*.9);charge=lerp(charge,Math.max(holding,energy),1-Math.exp(-dt*5));rotation+=dt*(.12+speed*.04+charge*.35);
 if(fade){fade.t+=dt;if(fade.t<.15)phraseFrame.style.opacity=String(1-fade.t/.15);else{if(!fade.swapped){applyPhrase(fade.index);fade.swapped=true}phraseFrame.style.opacity=String(Math.min(1,(fade.t-.15)/.20));if(fade.t>=.35){fade=null;phraseFrame.style.opacity='1'}}}else{phraseElapsed+=dt;if(phraseElapsed>=4.4)changePhrase((phraseIndex+1)%phrases.length)}
 draw(dt);inFrame=false;raf=requestAnimationFrame(frame);
}
const skills=()=>window.SECHENOV_WAVE_SERVICES.map(({title,summary})=>[title,summary]);
function panel(kind){if(kind==='audience')return window.sechenovAudienceDetail();if(kind==='contact')return `<p class="eyebrow">Начнём с вашей задачи</p><h2>Написать нам</h2><p>Расскажите, для кого нужен сайт, что на нём должен сделать посетитель и когда планируете запуск. Если сайт уже есть, добавьте ссылку.</p><a class="contact-email" href="mailto:design@staff.sechenov.ru" target="_blank" rel="noopener">design@staff.sechenov.ru ↗</a><div class="copy-line"><button type="button" class="copy-email">Скопировать адрес</button><span role="status"></span></div><p class="dialog-note">Ответим в течение трёх рабочих дней.</p><p class="dialog-privacy">Отправляя нам сообщение, вы соглашаетесь с <a class="privacy-link" href="https://www.sechenov.ru/univers/structure/administration/upravlenie-pravovogo-obespecheniya-i-kadrovoy-politiki/otdel-kadrov/acts/polozhenie-ob-obrabotke-i-zashchite-personalnykh-dannykh/" target="_blank" rel="noopener">политикой конфиденциальности</a>.</p>`;if(kind==='menu')return `<p class="eyebrow">Сеченовский Университет</p><h2>Центр цифрового дизайна и коммуникаций в здравоохранении</h2><nav class="menu-list"><a href="#audiences" data-site-scene="audiences">КОМУ ПОМОГАЕМ</a><a href="#projects" data-site-scene="projects">ПРОЕКТЫ</a><a href="#services" data-site-scene="services">УСЛУГИ</a><button type="button" class="cut-button menu-contact-button" data-panel="contact" aria-haspopup="dialog">${window.SECHENOV_BUTTON_SHAPE}<span class="button-label">НАПИСАТЬ НАМ</span>${window.SECHENOV_BUTTON_ARROW}</button></nav>`;if(kind==='skills')return `<p class="eyebrow">Дизайн × технологии</p><h2>Компетенции</h2>${skills().map(([t,d])=>`<div class="dialog-item"><h3>${t}</h3><p>${d}</p></div>`).join('')}`;if(kind==='projects')return `<p class="eyebrow">Портфолио центра</p><h2>Проекты</h2><p>В этом разделе будут представлены реальные работы центра: цифровые платформы, интерфейсы, брендинг и коммуникационные проекты.</p><p class="dialog-note">Для наполнения раздела нужны согласованные кейсы и результаты. В прототипе вымышленные клиенты и показатели не используются.</p>`;if(kind==='about')return `<p class="eyebrow">Сеченовский Университет</p><h2>Центр цифрового дизайна и коммуникаций в здравоохранении</h2><p>Дизайн, разработка и цифровые коммуникации для Университета, науки и бизнеса.</p><div class="dialog-item"><h3>Единая команда. Полный цикл.</h3><p>От стратегии и визуального языка до интерфейсов и цифровых сервисов.</p></div>`;return ''}
function openDialog(kind){dialog.dataset.kind=kind;hideCursor();if(!dialog.open){lastFocus=document.activeElement;savedScroll=scrollY;window.sechenovSavedScrollX=scrollX;document.body.style.left=(-scrollX)+'px';document.body.style.width=document.documentElement.clientWidth+'px';document.body.style.top=(-savedScroll)+'px';document.body.classList.add('modal-open');dialog.showModal()}dialogContent.innerHTML=panel(kind);setupPanel(dialog);dialog.scrollTop=0;cancelAnimationFrame(raf);raf=0;holdTo=0;document.getElementById('dialog-close').focus()}
function closeDialog(){dialog.close();document.body.classList.remove('modal-open');document.body.style.top='';document.body.style.left='';document.body.style.width='';scrollTo({top:savedScroll,left:window.sechenovSavedScrollX||0,behavior:'instant'});if(lastFocus)lastFocus.focus({preventScroll:true});wake()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-panel]');if(a&&!(a.href&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))){e.preventDefault();openDialog(a.dataset.panel)}});document.getElementById('menu-button').addEventListener('click',()=>openDialog('menu'));document.getElementById('dialog-close').addEventListener('click',closeDialog);dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog()});
document.fonts.ready.then(()=>{ready=true;applyMotionPreference();resize();wake()});




window.addEventListener('sechenov-theme-change',resize);
