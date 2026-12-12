(()=>{
 'use strict';
 const data=window.SECHENOV_AUDIENCES,root=document.documentElement;
 const wrapper=document.getElementById('audiences'),scene=document.getElementById('audience-stage');
 const reduce=reduced,localDialog=document.getElementById('dialog');
 const sceneIds=['site','audiences','services','projects','stats','process','contact-scene'],sceneNames=['Первый экран','Кому мы помогаем','Услуги Центра','Избранные проекты','Центр в цифрах','Как мы работаем','Контакт'];
 const returnState=window.SECHENOV_NAVIGATION?.returnState;
 const initialScene=Math.max(0,sceneIds.indexOf(returnState?.scene||location.hash.slice(1)));
 const cut=(v,a,b)=>Math.max(a,Math.min(b,v));
 let active=0,mode=innerWidth>=901?'pages':'standard',lastSceneIndex=initialScene;
 let wheelAmount=0,lastWheelAt=0,pageLockUntil=0;
 let audienceManualY=null;
 const shapePath=new DOMParser().parseFromString(window.SECHENOV_BUTTON_SHAPE,'image/svg+xml').querySelector('path').getAttribute('d');
 // Resize only the straight middle. Both corner diagonals and their radii keep the hero geometry.
 function sizeButton(button){window.SECHENOV_BUTTONS.size(button)}
 const buttonObserver=new ResizeObserver(entries=>entries.forEach(entry=>sizeButton(entry.target)));
 function prepareButtons(container=document){container.querySelectorAll('.detail-button').forEach(button=>{sizeButton(button);buttonObserver.observe(button)})}
 prepareButtons();new MutationObserver(()=>prepareButtons(localDialog)).observe(document.getElementById('dialog-content'),{childList:true});
 function selectAudience(index,source='manual'){
  if(index<0||index>=data.length)return;
  if(source==='manual')audienceManualY=scrollY;
  const changed=active!==index;active=index;window.sechenovAudienceIndex=index;
  document.querySelectorAll('.topic').forEach(t=>{const yes=Number(t.dataset.audience)===index;t.classList.toggle('selected',yes);if(yes&&innerWidth<=900)t.classList.add('scroll-revealed');t.querySelector('.topic-trigger').setAttribute('aria-pressed',String(yes));t.querySelector('.detail-button').tabIndex=yes||(innerWidth<=900&&t.classList.contains('scroll-revealed'))?0:-1});
  if(changed&&source==='manual')document.getElementById('audience-live').textContent=data[index].title+'. '+data[index].summary;
 }
 function navigate(index,instant=false){
  const el=document.getElementById(sceneIds[index]),behavior=instant||reduce.matches?'instant':'smooth';
  scrollTo({top:el.getBoundingClientRect().top+scrollY,left:0,behavior});
 }
 function resizeExtra(){
  const desired=innerWidth>=901?'pages':'standard';
  root.classList.toggle('fixed-pages',innerWidth>=901);
  if(mode!==desired)setMode();
 }
 function setMode(preservePosition=false){
  const oldIndex=lastSceneIndex;
  mode=innerWidth>=901?'pages':'standard';root.dataset.scroll=mode;
  root.classList.toggle('fixed-pages',innerWidth>=901);wheelAmount=0;pageLockUntil=0;
  if(!preservePosition)navigate(oldIndex,true);updateScroll();
 }
 function updateScroll(){
  let nearest=0,distance=Infinity;
  sceneIds.forEach((id,i)=>{const r=document.getElementById(id).getBoundingClientRect();let d=Math.abs(r.top+Math.min(r.height,innerHeight)/2-innerHeight/2);if(r.top<=0&&r.bottom>=innerHeight*.5)d=0;if(d<distance){nearest=i;distance=d}});
  lastSceneIndex=nearest;
 }
 const topicTriggers=[...scene.querySelectorAll('.topic-trigger')];
 document.querySelectorAll('.topic').forEach(t=>{
  const index=Number(t.dataset.audience),trigger=t.querySelector('.topic-trigger');
  t.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')selectAudience(index,'hover')});
  trigger.addEventListener('focus',()=>selectAudience(index,'manual'));
  trigger.addEventListener('click',()=>selectAudience(index,'manual'));
  trigger.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const next=(topicTriggers.indexOf(trigger)+(['ArrowLeft','ArrowUp'].includes(e.key)?(data.length-1):1))%data.length;topicTriggers[next].focus()}});
 });
 document.querySelectorAll('[data-audience-detail]').forEach(b=>b.addEventListener('click',()=>{window.sechenovAudienceIndex=Number(b.dataset.audienceDetail);openDialog('audience')}));
 window.addEventListener('scroll',updateScroll,{passive:true});window.addEventListener('resize',()=>{resizeExtra();updateScroll()},{passive:true});

 // Tall project compositions scroll naturally before moving to the next scene.
 function scrollWithinTallScene(direction,keyboard=false){
  const el=document.querySelectorAll('[data-natural-scroll]');
  const activeScene=[...el].find(node=>{const r=node.getBoundingClientRect();return r.top<=innerHeight*.25&&r.bottom>=innerHeight*.65});if(!activeScene)return false;
  const r=activeScene.getBoundingClientRect();
  if(r.height<=innerHeight+3||r.top>innerHeight*.25||r.bottom<innerHeight*.65)return false;
  const room=direction>0?r.bottom-innerHeight:-r.top;
  if(room<=3)return false;
  wheelAmount=0;pageLockUntil=0;
  if(keyboard)scrollBy({top:direction*Math.min(innerHeight*.78,room),behavior:reduce.matches?'instant':'smooth'});
  return true;
 }
 window.addEventListener('wheel',e=>{
  if(mode==='pages'&&innerWidth>=901){
   if((localDialog.open||document.getElementById("service-dialog")?.open)||e.ctrlKey||e.target.closest('input,select,textarea'))return;
   if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
   if(scrollWithinTallScene(Math.sign(e.deltaY)))return;
   e.preventDefault();
   const now=performance.now(),delta=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?innerHeight:1);
   if(now-lastWheelAt>220||Math.sign(delta)!==Math.sign(wheelAmount))wheelAmount=0;
   lastWheelAt=now;
   if(now<pageLockUntil){pageLockUntil=Math.max(pageLockUntil,now+220);return}
   wheelAmount+=delta;
   if(Math.abs(wheelAmount)>=35){
    const next=cut(lastSceneIndex+Math.sign(wheelAmount),0,sceneIds.length-1);wheelAmount=0;
    pageLockUntil=now+(reduce.matches?220:800);navigate(next);
   }
   return;
  }
 },{passive:false});
 window.addEventListener('keydown',e=>{
  if((localDialog.open||document.getElementById("service-dialog")?.open)||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('button,a,input,select,textarea'))return;
  if(mode==='pages'&&innerWidth>=901){
   if(!['ArrowDown','PageDown','ArrowUp','PageUp',' ','Home','End'].includes(e.key))return;
   e.preventDefault();const now=performance.now();if(now<pageLockUntil)return;
   const direction=['ArrowDown','PageDown'].includes(e.key)||e.key===' '&&!e.shiftKey?1:-1;
   if(!['Home','End'].includes(e.key)&&scrollWithinTallScene(direction,true))return;
   const next=e.key==='Home'?0:e.key==='End'?sceneIds.length-1:cut(lastSceneIndex+direction,0,sceneIds.length-1);
   pageLockUntil=now+(reduce.matches?220:800);navigate(next);return;
  }
 });
 reduce.addEventListener('change',()=>{resizeExtra();updateScroll()});
 window.sechenovAudienceDetail=()=>{const d=data[window.sechenovAudienceIndex??active];return `<p class="eyebrow">Кому мы помогаем</p><h2>${d.title}</h2><p>${d.summary}</p><ul class="audience-detail-list">${d.tasks.map(x=>`<li>${x}</li>`).join('')}</ul><a href="#contact" data-panel="contact" class="cut-button detail-button">${window.SECHENOV_BUTTON_SHAPE}<span class="button-label">ОБСУДИТЬ ЗАДАЧУ</span>${window.SECHENOV_BUTTON_ARROW}</a>`};

 selectAudience(returnState?.audience??0);setMode(Boolean(returnState));
 Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,2000))]).then(()=>{requestAnimationFrame(()=>{resizeExtra();if(!window.SECHENOV_NAVIGATION?.restore())navigate(initialScene,true);requestAnimationFrame(()=>{resizeExtra();updateScroll();window.sechenovReady=true;window.SECHENOV_NAVIGATION?.reveal()})})});
 let audienceLastY=scrollY,audienceFrame=0;
 function followAudienceScroll(){
  audienceFrame=0;
  const y=scrollY,down=y>audienceLastY+1;audienceLastY=y;
  if(innerWidth>900||!down||localDialog.open||document.getElementById('service-dialog')?.open)return;
  if(audienceManualY!==null&&Math.abs(y-audienceManualY)<40)return;
  const box=wrapper.getBoundingClientRect(),line=innerHeight*.42;
  if(box.top>line||box.bottom<line)return;
  let candidate=active;
  const next=topicTriggers.findIndex((trigger,index)=>index>active&&trigger.getBoundingClientRect().top<=line);if(next>=0)candidate=next;
  if(candidate!==active){audienceManualY=null;selectAudience(candidate,'scroll');}
 }
 window.addEventListener('scroll',()=>{if(!audienceFrame)audienceFrame=requestAnimationFrame(followAudienceScroll);},{passive:true});
 window.SECHENOV_SITE={selectAudience,setMode,navigate,get state(){return {active,mode,scene:lastSceneIndex,paused:reduce.matches}}};
})();
