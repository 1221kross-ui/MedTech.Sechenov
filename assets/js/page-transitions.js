/* Shared 180 ms transition for internal document navigation. */
(()=>{
 'use strict';
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const isHome=/\/$|\/index\.html$/.test(location.pathname);
 const canonicalPath=url=>url.pathname.replace(/\/index\.html$/,'/');
 let pending=true,destination=null,leaveTimer=0,enterTimer=0;
 if(!reduced.matches)root.classList.add('page-enter-pending');
 // A missing feature script must never leave the document concealed.
 const safetyTimer=setTimeout(reveal,4500);
 function reveal(){
  if(!pending)return;
  pending=false;clearTimeout(safetyTimer);clearTimeout(enterTimer);
  root.classList.remove('page-enter-pending','page-leaving');
  if(!reduced.matches){root.classList.add('page-entering');enterTimer=setTimeout(()=>root.classList.remove('page-entering'),220);}
 }
 function leave(url){
  destination=url;
  if(reduced.matches){location.assign(destination);return;}
  root.classList.remove('page-entering');root.classList.add('page-leaving');
  leaveTimer=setTimeout(()=>{leaveTimer=0;location.assign(destination);},180);
 }
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('a[href]');
  if(!link||link.hasAttribute('download')||link.hasAttribute('data-panel')||link.target&&link.target!=='_self')return;
  let url;try{url=new URL(link.href,location.href);}catch{return;}
  // Anchors, popup actions, external links and new tabs retain their native behaviour.
  if(url.origin!==location.origin||!['http:','https:','file:'].includes(url.protocol))return;
  if(canonicalPath(url)===canonicalPath(location)&&url.search===location.search)return;
  if(!/\/$|\.html$/.test(url.pathname))return;
  event.preventDefault();
  if(!destination)leave(url.href);
 });
 function ready(){
  if(isHome)return; // The home scene controller reveals only after positioning the scene.
  const fonts=document.fonts?.ready||Promise.resolve();
  const images=window.SECHENOV_THEME?.ready?.()||Promise.resolve();
  let timeout;
  Promise.race([Promise.all([fonts,images]),new Promise(resolve=>{timeout=setTimeout(resolve,1000);})]).then(()=>{
   clearTimeout(timeout);requestAnimationFrame(()=>requestAnimationFrame(reveal));
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
 window.addEventListener('pagehide',()=>{
  clearTimeout(leaveTimer);clearTimeout(enterTimer);destination=null;
  root.classList.remove('page-entering','page-leaving');pending=true;
  if(!reduced.matches)root.classList.add('page-enter-pending');
 });
 window.addEventListener('pageshow',event=>{
  if(!event.persisted||isHome)return;
  if(window.SECHENOV_THEME?.ready)ready();
  else requestAnimationFrame(()=>requestAnimationFrame(reveal));
 });
 reduced.addEventListener('change',()=>{
  if(!reduced.matches)return;
  clearTimeout(enterTimer);root.classList.remove('page-enter-pending','page-entering','page-leaving');
  if(destination&&leaveTimer){clearTimeout(leaveTimer);leaveTimer=0;location.assign(destination);}
 });
 window.SECHENOV_TRANSITIONS={reveal};
})();
