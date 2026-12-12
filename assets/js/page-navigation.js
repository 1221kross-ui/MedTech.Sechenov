/* Preserve home position without painting the Hero before the saved scene. */
(()=>{
 'use strict';
 const key='sechenov.home-position.v1',pendingKey='sechenov.home-return.v1',heroKey='sechenov.home-hero.v1';
 const serviceKey='sechenov.home-service.v1';
 const root=document.documentElement;
 const isHome=/\/$|\/index\.html$/.test(location.pathname);
 const homePath=new URL('index.html',location.href).pathname;
 const ids=['site','audiences','services','projects','stats','process','contact-scene'];
 const valid=v=>v?.path===homePath&&Number.isFinite(v.y)&&v.y>=0&&ids.includes(v.scene);
 const read=()=>{try{const v=JSON.parse(sessionStorage.getItem(key));return valid(v)?v:null;}catch{return null;}};
 // Several home entries can coexist: Back must restore this entry, not the most recent tab-wide snapshot.
 const readEntry=()=>{try{const v=history.state?.[key];if(valid(v))return v;}catch{}return read();};
 const homeLink=url=>url.pathname===homePath||url.pathname===homePath.replace(/index\.html$/,'');
 const returnHash=hash=>!hash||hash==='#site';
 let initialService=null;try{if(isHome){const value=sessionStorage.getItem(serviceKey);if(location.hash==='#services'&&value!==null&&/^[0-7]$/.test(value))initialService=Number(value);sessionStorage.removeItem(serviceKey);}}catch{}
 let pending=false,heroEntry=false;try{if(isHome){pending=sessionStorage.getItem(pendingKey)==='1';heroEntry=sessionStorage.getItem(heroKey)==='1';sessionStorage.removeItem(pendingKey);sessionStorage.removeItem(heroKey);}}catch{}
 let fromDetail=false;try{const u=new URL(document.referrer);fromDetail=u.origin===location.origin&&!homeLink(u);}catch{}
 const back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
 const stored=back?readEntry():read();
 // A requested section takes precedence over any previous scroll position.
 // Only browser history and ordinary return links resume an earlier visit.
 const crumb=location.hash==='#services'&&initialService!==null;
 const resume=back||((pending||fromDetail)&&returnHash(location.hash))||(crumb&&stored?.scene==='services');
 const returnState=isHome&&!heroEntry&&stored&&resume
  ? {...stored,service:crumb?initialService:stored.service} : null;
 // One owner of scroll restoration prevents the browser and scene code competing.
 try{history.scrollRestoration=isHome&&(returnState||heroEntry)?'manual':'auto';}catch{}
 let restoring=false,releaseTimer=0,revealTimer=0;
 function conceal(){
  clearTimeout(releaseTimer);clearTimeout(revealTimer);
  restoring=true;root.classList.remove('home-return-reveal');root.classList.add('home-restoring');
  // Fail open if another script fails: a visitor must never be left on a blank page.
  releaseTimer=setTimeout(()=>{restore();reveal();},4500);
 }
 function reveal(){
  if(restoring){
   clearTimeout(releaseTimer);restoring=false;
   root.classList.add('home-return-reveal');root.classList.remove('home-restoring');
   revealTimer=setTimeout(()=>root.classList.remove('home-return-reveal'),220);
  }
  window.SECHENOV_TRANSITIONS?.reveal();
 }
 if(returnState)conceal();
 function save(){
  if(!isHome||!window.SECHENOV_SITE||restoring)return;
  const state=window.SECHENOV_SITE.state;
  const scene=ids[state.scene]||'site';
  const bodyFixed=document.body.classList.contains('modal-open');
  const y=bodyFixed?Math.abs(parseFloat(document.body.style.top)||0):scrollY;
  const element=document.getElementById(scene);
  const record={path:homePath,y,x:scrollX,width:innerWidth,height:innerHeight,scene,offset:y-(element.getBoundingClientRect().top+(bodyFixed?y:scrollY)),audience:state.active,service:window.SECHENOV_LIVE_WAVE?.state.service??0};
  try{history.replaceState({...history.state,[key]:record},'');}catch{}
  try{sessionStorage.setItem(key,JSON.stringify(record));}catch{}
 }
 function restore(record=returnState){
  if(!isHome||!record)return false;
  const element=document.getElementById(record.scene);if(!element)return false;
  const sameSize=record.width===innerWidth&&record.height===innerHeight;
  const top=sameSize?record.y:element.getBoundingClientRect().top+scrollY+record.offset;
  window.SECHENOV_SITE?.selectAudience(record.audience,'restore');
  if(Number.isInteger(record.service)&&record.service>=0&&record.service<8)window.SECHENOV_LIVE_WAVE?.selectService(record.service,{animate:false,announce:false});
  scrollTo({top:Math.max(0,top),left:record.x||0,behavior:'instant'});
  return true;
 }
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]');if(!a)return;
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button>0||a.target==='_blank'||a.hasAttribute?.('download'))return;
  const url=new URL(a.href,location.href);if(url.origin!==location.origin)return;
  // Logos start a new visit at Hero; ordinary return links and Back keep their position.
  if(homeLink(url)&&a.matches?.('[data-home-hero],.brand-link,.footer-brand')){
   try{sessionStorage.removeItem(pendingKey);if(!isHome)sessionStorage.setItem(heroKey,'1');}catch{}
   if(isHome){
    event.preventDefault();
    if(window.SECHENOV_SITE)window.SECHENOV_SITE.navigate(0);
    else scrollTo({top:0,left:0,behavior:'instant'});
   }
   return;
  }
  if(isHome&&!homeLink(url)&&url.pathname.endsWith('.html'))save();
  if(!isHome&&homeLink(url)&&a.hasAttribute?.('data-site-scene')){
   try{sessionStorage.removeItem(pendingKey);sessionStorage.removeItem(serviceKey);sessionStorage.removeItem(heroKey);}catch{}
   return;
  }
  if(!isHome&&homeLink(url)&&url.hash==='#services'&&a.hasAttribute?.('data-home-service')){
   const service=Number(a.dataset.homeService);if(Number.isInteger(service)&&service>=0&&service<8){try{sessionStorage.setItem(serviceKey,String(service));}catch{}}
  }
  if(!isHome&&homeLink(url)&&returnHash(url.hash)&&read()){
   try{sessionStorage.setItem(pendingKey,'1');}catch{}
  }
 },{capture:true});
 window.addEventListener('pagehide',event=>{
  save();
  // Prepare the cached snapshot before it can flash at an obsolete position.
  if(isHome&&event.persisted){try{history.scrollRestoration='manual';}catch{}clearTimeout(releaseTimer);clearTimeout(revealTimer);restoring=true;root.classList.remove('home-return-reveal');root.classList.add('home-restoring');}
 });
 window.addEventListener('pageshow',event=>{
  if(!isHome||!event.persisted)return;
  try{history.scrollRestoration='manual';}catch{}
  conceal();
  requestAnimationFrame(()=>{restore(readEntry());requestAnimationFrame(reveal);});
 });
 window.SECHENOV_NAVIGATION={returnState,initialService,restore,reveal};
})();
